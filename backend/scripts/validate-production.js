/**
 * Production validation — full user flow against live API.
 * Run: node backend/scripts/validate-production.js
 * Requires: backend on :3001, MongoDB, GROQ_API_KEY (for diet), trained ML model.
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const BASE = process.env.VALIDATE_API_BASE || 'http://localhost:3001';
const issues = [];
let passed = 0;

function ok(label) {
  console.log(`✅ ${label}`);
  passed += 1;
}

function fail(label, detail = '') {
  console.log(`❌ ${label}${detail ? ` — ${detail}` : ''}`);
  issues.push(`${label}${detail ? `: ${detail}` : ''}`);
}

async function req(method, urlPath, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function main() {
  console.log('\nNutriFlex Production Validation\n');
  console.log(`API: ${BASE}\n`);

  const modelPath = path.join(__dirname, '..', 'models', 'workout_mo.joblib');
  if (fs.existsSync(modelPath)) ok('ML model artifact present');
  else fail('ML model artifact present', modelPath);

  const health = await req('GET', '/api/health');
  if (health.status === 200 && health.data.version === '2.0.0') ok('Backend health v2.0.0');
  else fail('Backend health', JSON.stringify(health.data).slice(0, 120));

  if (health.data.mongoConnected) ok('MongoDB connected');
  else fail('MongoDB connected');

  const email = `prod-${Date.now()}@nutriflex.test`;
  const password = 'TestPass123!';

  const reg = await req('POST', '/api/v1/auth/send-otp', {
    action: 'signup',
    name: 'Prod Test',
    email,
    password,
  });
  if (reg.status !== 200) {
    fail('Register OTP', reg.data.error || reg.status);
    return summary();
  }
  ok('Register OTP sent');

  const devCode = reg.data.data?.devCode;
  if (!devCode) {
    fail('Register devCode for test env', reg.data.message || 'OTP not returned');
    return summary();
  }

  const verify = await req('POST', '/api/v1/auth/verify-otp', {
    action: 'signup',
    email,
    otp: devCode,
  });
  const token = verify.data.data?.token;
  if (!token) {
    fail('Register verify', verify.data.error);
    return summary();
  }
  ok('Register + verify');

  const profileBody = {
    profile: {
      name: 'Prod Test',
      age: 28,
      gender: 'Male',
      height: 175,
      weight: 78,
      targetWeight: 72,
      goal: 'lose',
      hypertension: 'No',
      diabetes: 'No',
      activityLevel: 'moderate',
      countryCode: 'PK',
      countryName: 'Pakistan',
      dietBudget: 'medium',
    },
  };
  const prof = await req('PUT', '/api/user/profile', profileBody, token);
  if (prof.status === 200 && prof.data.profile?.bmiLevel) ok('Profile saved with bmiLevel');
  else fail('Profile save', prof.data.error);

  const workout = await req(
    'POST',
    '/api/workout/recommend',
    {
      sex: 'Male',
      age: 28,
      height: 175,
      weight: 78,
      goal: 'lose',
      hypertension: 'No',
      diabetes: 'No',
      activityLevel: 'moderate',
    },
    token,
  );
  if (workout.status === 200 && workout.data.ml?.structure) {
    ok('ML workout recommend');
    const rows = workout.data.enrichment?.totalExercises ?? 0;
    const fb = workout.data.enrichment?.fallback ?? 0;
    if (rows > 0 && fb === 0) ok('Workout media — no fallbacks');
    else if (rows > 0) fail('Workout media — no fallbacks', `${fb} fallback exercises`);
  } else {
    fail('ML workout recommend', workout.data.error || workout.status);
  }

  let dietRes = null;
  if (process.env.GROQ_API_KEY?.startsWith('gsk_')) {
    dietRes = await req(
      'POST',
      '/api/diet/generate',
      { profile: profileBody.profile, workoutWeek: workout.data?.workoutWeek },
      token,
    );
    if (dietRes.status === 200 && dietRes.data.diet?.days?.length === 7) {
      ok('Groq diet generation (7 days)');
      const kcal = dietRes.data.calorieTarget;
      if (kcal > 1200 && kcal < 4000) ok(`Diet calorie target from metrics (${kcal})`);
      else fail('Diet calorie target', String(kcal));
      const fb = dietRes.data.enrichment?.themealdb ?? 0;
      const total = dietRes.data.enrichment?.totalMeals ?? 0;
      if (total > 0 && fb === total) ok('Meal media enriched');
      else if (total > 0) fail('Meal media enriched', `${fb}/${total} themealdb`);
      await req('PUT', '/api/user/profile', { aiDiet: dietRes.data.diet, aiDietMeta: { source: dietRes.data.source, goal: dietRes.data.goal, calorieTarget: kcal, cacheKey: dietRes.data.cacheKey } }, token);
    } else {
      fail('Groq diet generation', dietRes.data.error || dietRes.status);
    }
  } else {
    console.log('⚠️  Skipping diet test — GROQ_API_KEY not set');
  }

  const daily = await req('GET', '/api/user/daily-state', null, token);
  if (daily.status === 200 && daily.data.date) ok('Daily state GET');
  else fail('Daily state GET', daily.data.error);

  const water = await req('PUT', '/api/user/daily-state', { waterIntake: 3 }, token);
  if (water.status === 200 && water.data.waterIntake === 3) ok('Water sync via daily-state');
  else fail('Water sync', water.data.error);

  if (workout.data?.workoutWeek) {
    await req('PUT', '/api/user/profile', { plan: workout.data }, token);
  }

  const daily2 = await req('GET', '/api/user/daily-state', null, token);
  if (daily2.data.waterIntake === 3) ok('Daily state reflects water');
  else fail('Daily state water consistency', String(daily2.data.waterIntake));

  if (dietRes?.data?.diet?.days?.length) {
    const dayIdx = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
    const todayDay = dietRes.data.diet.days[dayIdx] ?? dietRes.data.diet.days[0];
    const firstItem = todayDay?.meals?.[0]?.items?.[0];
    if (firstItem?.itemId) {
      const mealPatch = await req(
        'PUT',
        '/api/user/daily-state',
        { mealDone: { itemId: firstItem.itemId, done: true } },
        token,
      );
      if (mealPatch.status === 200 && mealPatch.data.mealDoneIds?.includes(firstItem.itemId)) {
        ok('Meal completion sync via daily-state');
      } else {
        fail('Meal completion sync', mealPatch.data.error);
      }
    }
  }

  summary();
}

function summary() {
  console.log(`\nPassed: ${passed}`);
  if (issues.length) {
    console.log('Issues:');
    for (const i of issues) console.log(`  • ${i}`);
    console.log('\nPRODUCTION VALIDATION: FAIL\n');
    process.exit(1);
  }
  console.log('\nPRODUCTION VALIDATION: PASS\n');
}

main().catch((e) => {
  fail('Unhandled error', e.message);
  summary();
});
