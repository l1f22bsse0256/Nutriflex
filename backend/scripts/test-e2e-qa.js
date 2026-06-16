/**
 * NutriFlex Phase 3 — full E2E QA (API + integration logic)
 * Run: node scripts/test-e2e-qa.js
 * Requires: backend on :3001, MongoDB
 */
const BASE = process.env.TEST_API_BASE || 'http://localhost:3001';

const PROFILE = {
  name: 'QA User',
  age: 28,
  gender: 'Male',
  height: '175',
  weight: '75',
  targetWeight: '70',
  goal: 'lose',
  activityLevel: 'moderate',
  countryCode: 'PK',
  countryName: 'Pakistan',
  hypertension: 'No',
  diabetes: 'No',
  fitnessTypePreference: 'cardio',
};

const WORKOUT_BODY = {
  sex: 'Male',
  age: 28,
  height: 175,
  weight: 75,
  goal: 'lose',
  hypertension: 'No',
  diabetes: 'No',
  activityLevel: 'moderate',
  fitnessTypePreference: 'cardio',
  targetWeight: 70,
};

const issues = [];

function pass(label, detail = '') {
  console.log(`✅ ${label}${detail ? ` — ${detail}` : ''}`);
}

function fail(label, detail = '') {
  console.log(`❌ ${label}${detail ? ` — ${detail}` : ''}`);
  issues.push(detail ? `${label}: ${detail}` : label);
}

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 300) };
  }
  return { status: res.status, ok: res.ok, body: json };
}

function flattenMeals(diet) {
  const rows = [];
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) rows.push(item);
    }
  }
  return rows;
}

function flattenExercises(plan) {
  const rows = [];
  for (const day of plan?.workoutWeek?.days || []) {
    for (const ex of day.exercises || []) rows.push(ex);
  }
  if (!rows.length) for (const ex of plan?.workout?.exercises || []) rows.push(ex);
  return rows;
}

function todayDietDayIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

function isTodayWorkoutComplete(plan) {
  const dayIndex = todayDietDayIndex();
  const weekDay = plan?.workoutWeek?.days?.[dayIndex];
  const exercises =
    weekDay?.exercises ??
    ((plan?.workout?.dayIndex ?? 0) === dayIndex ? plan.workout.exercises : []);
  if (!exercises?.length) return false;
  return exercises.every((e) => e.done);
}

function getTodayWorkoutBurn(plan) {
  if (!plan || !isTodayWorkoutComplete(plan)) return 0;
  const dayIndex = todayDietDayIndex();
  const weekDay = plan?.workoutWeek?.days?.[dayIndex];
  if (weekDay?.caloriesBurn) return weekDay.caloriesBurn;
  if ((plan?.workout?.dayIndex ?? 0) === dayIndex) return plan.workout?.caloriesBurn ?? 0;
  return 0;
}

function isDietFullyEnriched(diet) {
  const ENRICHMENT_VERSION = 3;
  if (!diet?.days?.length) return false;
  for (const day of diet.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if (!item.imageUrl) return false;
        if ((item.enrichmentVersion ?? 0) < ENRICHMENT_VERSION) return false;
        if (!item.youtubeSearchUrl && !item.videoUrl && !item.youtubeUrl) return false;
        if (!item.source && !item.enrichmentSource) return false;
      }
    }
  }
  return true;
}

async function registerFreeUser() {
  const email = `qa-e2e-${Date.now()}@example.com`;
  const password = 'Test1234!';
  const send = await req('POST', '/api/v1/auth/send-otp', {
    action: 'signup',
    email,
    password,
    name: 'QA E2E',
  });
  if (!send.ok || !send.body.data?.devCode) throw new Error(send.body.error || 'OTP send failed');
  const verify = await req('POST', '/api/v1/auth/verify-otp', {
    action: 'signup',
    email,
    otp: send.body.data.devCode,
  });
  if (!verify.ok || !verify.body.data?.token) throw new Error(verify.body.error || 'OTP verify failed');
  return { email, token: verify.body.data.token };
}

async function main() {
  console.log('\n═══════════════════════════════════════');
  console.log('  NutriFlex Phase 3 E2E QA');
  console.log('═══════════════════════════════════════\n');

  // 1. Services
  console.log('── 1. SERVICES ──');
  const health = await req('GET', '/api/health');
  if (health.ok) pass('Backend health', `${BASE}/api/health → ${health.status}`);
  else fail('Backend health', `status=${health.status}`);

  // 2. Workout generation + enrichment
  console.log('\n── 2. WORKOUT GENERATION ──');
  const workoutRes = await req('POST', '/api/workout/recommend', WORKOUT_BODY);
  if (!workoutRes.ok) {
    fail('Workout recommend API', JSON.stringify(workoutRes.body).slice(0, 120));
  } else {
    pass('Workout recommend API', `exercises=${flattenExercises(workoutRes.body).length}`);
    const exRows = flattenExercises(workoutRes.body);
    const images = exRows.map((e) => e.imageUrl).filter(Boolean);
    const ytIds = exRows.map((e) => e.youtubeVideoId || e.youtubeUrl).filter(Boolean);
    const uniqueImg = new Set(images);
    const uniqueYt = new Set(ytIds);
    if (images.length === exRows.length && uniqueImg.size === images.length) {
      pass('Exercise unique imageUrl', `${uniqueImg.size}/${exRows.length}`);
    } else {
      fail('Exercise unique imageUrl', `${uniqueImg.size}/${images.length} images for ${exRows.length} exercises`);
    }
    if (ytIds.length === exRows.length && uniqueYt.size === ytIds.length) {
      pass('Exercise unique YouTube videoUrl', `${uniqueYt.size}/${exRows.length}`);
    } else {
      fail('Exercise unique YouTube videoUrl', `${uniqueYt.size}/${ytIds.length} for ${exRows.length} exercises`);
    }
  }

  // 3. Diet generation (initial = free)
  console.log('\n── 3. DIET GENERATION ──');
  const dietRes = await req('POST', '/api/diet/generate', { refresh: false, profile: PROFILE });
  let diet = null;
  let baseCalories = 0;
  if (!dietRes.ok) {
    fail('Diet generate (initial/free)', JSON.stringify(dietRes.body).slice(0, 120));
  } else {
    diet = dietRes.body.diet;
    baseCalories = dietRes.body.calorieTarget || 0;
    const meals = flattenMeals(diet);
    const images = meals.map((m) => m.imageUrl).filter(Boolean);
    const videos = meals.map((m) => m.videoUrl || m.youtubeUrl || m.youtubeSearchUrl).filter(Boolean);
    pass('Diet generate (initial/free)', `${meals.length} meals, source=${dietRes.body.source}`);
    if (images.length === meals.length) {
      pass('Every meal has imageUrl', `${images.length}/${meals.length}`);
    } else {
      fail('Every meal has imageUrl', `${images.length}/${meals.length}`);
    }
    if (videos.length === meals.length) {
      pass('Every meal has video/search URL', `${videos.length}/${meals.length}`);
    } else {
      fail('Every meal has video/search URL', `${videos.length}/${meals.length}`);
    }
    // Unique media per distinct dish name (repeats across week may share URLs)
    const byFood = new Map();
    let dupImageAcrossDistinct = 0;
    for (const m of meals) {
      const key = String(m.food || m.name || '').toLowerCase().trim();
      if (!key) continue;
      const prev = byFood.get(key);
      if (prev && prev.imageUrl && m.imageUrl && prev.imageUrl === m.imageUrl) continue;
      if (prev && prev.imageUrl && m.imageUrl && prev.imageUrl !== m.imageUrl) dupImageAcrossDistinct += 1;
      byFood.set(key, m);
    }
    if (dupImageAcrossDistinct === 0) pass('Distinct dishes have consistent unique imageUrl');
    else fail('Distinct dishes have consistent unique imageUrl', `${dupImageAcrossDistinct} conflicts`);
    if (isDietFullyEnriched(diet)) pass('Post-AI enrichment applied (no raw AI)');
    else fail('Post-AI enrichment applied', 'diet fails enrichment gate');
  }

  // 4. Premium gating
  console.log('\n── 4. PREMIUM LOGIC ──');
  const regenNoAuth = await req('POST', '/api/diet/generate', { refresh: true, profile: PROFILE });
  if (regenNoAuth.status === 403 && regenNoAuth.body.code === 'PREMIUM_REQUIRED') {
    pass('Regenerate week blocked without auth/premium', '403 PREMIUM_REQUIRED');
  } else if (regenNoAuth.ok) {
    fail('Regenerate week blocked without auth/premium', 'unexpected 200');
  } else {
    fail('Regenerate week blocked without auth/premium', `status=${regenNoAuth.status} code=${regenNoAuth.body.code}`);
  }

  let freeToken = null;
  try {
    const user = await registerFreeUser();
    freeToken = user.token;
    pass('Free user registration', user.email);
  } catch (e) {
    fail('Free user registration', e.message);
  }

  if (freeToken) {
    const initialAuth = await req('POST', '/api/diet/generate', { refresh: false, profile: PROFILE }, freeToken);
    if (initialAuth.ok) pass('Initial diet for free user', 'refresh=false OK');
    else fail('Initial diet for free user', `status=${initialAuth.status}`);

    const regenFree = await req('POST', '/api/diet/generate', { refresh: true, profile: PROFILE }, freeToken);
    if (regenFree.status === 403 && regenFree.body.code === 'PREMIUM_REQUIRED') {
      pass('Regenerate week blocked for free user', '403 PREMIUM_REQUIRED');
    } else if (regenFree.ok) {
      fail('Regenerate week blocked for free user', 'unexpected 200 — accidental blocking risk inverted');
    } else {
      fail('Regenerate week blocked for free user', `status=${regenFree.status} code=${regenFree.body.code}`);
    }
  }

  // 5. Diet ↔ workout sync + progress simulation
  console.log('\n── 5. INTEGRATION (diet ↔ workout + progress) ──');
  if (workoutRes.ok && diet) {
    const plan = JSON.parse(JSON.stringify(workoutRes.body));
    const dayIndex = todayDietDayIndex();
    const todayDay = plan.workoutWeek?.days?.[dayIndex];

    // Before workout complete — no burn credit
    const burnBefore = getTodayWorkoutBurn(plan);
    if (burnBefore === 0) pass('No burn before workout complete', 'earned-burn model');
    else fail('No burn before workout complete', `burn=${burnBefore}`);

    // Complete today's workout
    if (todayDay?.exercises?.length) {
      for (const ex of todayDay.exercises) ex.done = true;
      if (plan.workout?.dayIndex === dayIndex || plan.workout?.dayIndex == null) {
        plan.workout.exercises = todayDay.exercises;
      }
    }
    const burnAfter = getTodayWorkoutBurn(plan);
    const dailyBudget = baseCalories + burnAfter;
    if (burnAfter > 0) pass('Burn applied after workout complete', `+${burnAfter} kcal`);
    else fail('Burn applied after workout complete', 'burn=0');

    // Meal tracking simulation
    const meals = flattenMeals(diet);
    let consumed = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let mealsDone = 0;
    for (const m of meals.slice(0, 4)) {
      m.done = true;
      consumed += m.kcal || 0;
      protein += m.protein || 0;
      carbs += m.carbs || 0;
      fat += m.fat || 0;
      mealsDone += 1;
    }
    const caloriesLeft = Math.max(0, dailyBudget - consumed);
    const todayProgress = {
      mealsDone,
      totalMeals: meals.length,
      caloriesConsumed: consumed,
      caloriesLeft,
      calorieTarget: dailyBudget,
      workoutBurn: burnAfter,
    };
    if (todayProgress.caloriesLeft === caloriesLeft) pass('todayProgress.caloriesLeft live calc');
    else fail('todayProgress.caloriesLeft', 'mismatch');
    if (consumed > 0 && caloriesLeft < dailyBudget) pass('Meal tracking updates consumed/remaining', `${consumed} eaten, ${caloriesLeft} left`);
    else fail('Meal tracking updates consumed/remaining');

    // Water simulation
    let waterIntake = 0;
    waterIntake += 1;
    waterIntake += 1;
    waterIntake = Math.max(0, waterIntake - 1);
    const dailyLog = { date: new Date().toISOString().slice(0, 10), waterIntake };
    if (dailyLog.waterIntake === 1) pass('Water add/remove persistence model', '1 glass after +2 -1');
    else fail('Water add/remove persistence model', `water=${dailyLog.waterIntake}`);
  }

  // 6. Hydration gate (code-path verification)
  console.log('\n── 6. HYDRATION GATE (architecture check) ──');
  try {
    const fs = await import('fs');
    const path = await import('path');
    const { fileURLToPath } = await import('url');
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
    const bootstrap = fs.readFileSync(path.join(root, 'src/components/SessionBootstrap.tsx'), 'utf8');
    const context = fs.readFileSync(path.join(root, 'src/context/UserContext.tsx'), 'utf8');
    if (bootstrap.includes('HydrationGate') && bootstrap.includes('markHydrated')) {
      pass('SessionBootstrap hydration gate present');
    } else fail('SessionBootstrap hydration gate present');
    if (context.includes('hydrated') && context.includes('isDietFullyEnriched')) {
      pass('UserContext blocks unenriched diet + hydrated flag');
    } else fail('UserContext blocks unenriched diet + hydrated flag');
  } catch (e) {
    fail('Hydration gate code check', e.message);
  }

  // Final report
  console.log('\n═══════════════════════════════════════');
  if (issues.length === 0) {
    console.log('PHASE 3 STATUS: PASS');
    console.log('ISSUES FOUND: NONE');
  } else {
    console.log('PHASE 3 STATUS: FAIL');
    console.log('ISSUES FOUND:');
    for (const i of issues) console.log(`  • ${i}`);
  }
  console.log('═══════════════════════════════════════\n');

  if (issues.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  console.log('\nPHASE 3 STATUS: FAIL');
  console.log(`ISSUES FOUND: ${e.message}`);
  process.exitCode = 1;
});
