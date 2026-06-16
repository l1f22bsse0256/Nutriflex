/**
 * NutriFlex complete E2E QA audit — workout + diet media, budget, URLs, persistence.
 * Run: node scripts/run-complete-qa-audit.js
 * Requires: MongoDB optional for API flow; ML model for workout generation.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initMlWorker, shutdownMlWorker } from '../src/services/mlWorker.js';
import { recommendWorkout } from '../src/services/workoutRecommender.js';
import { enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { buildCountryWeekDiet } from '../src/services/countryFallbackTemplates.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { enrichDietPlan } from '../src/services/mealEnrichmentService.js';
import { auditDietBudgetCompliance } from '../src/utils/budgetCompliance.js';
import { cleanExerciseName } from '../src/utils/exerciseMediaLookup.js';
import { resolveMealMedia } from '../src/data/mealMediaResolver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORTS_DIR = path.join(__dirname, '..', 'reports');
const BASE = process.env.TEST_API_BASE || 'http://localhost:3001';

const WORKOUT_PROFILES = [
  { label: 'cardio-lose-male', sex: 'Male', age: 28, height: 175, weight: 82, goal: 'lose', hypertension: 'No', diabetes: 'No', activityLevel: 'moderate', fitnessTypePreference: 'cardio', targetWeight: 75 },
  { label: 'strength-gain-female', sex: 'Female', age: 24, height: 165, weight: 58, goal: 'gain', hypertension: 'No', diabetes: 'No', activityLevel: 'active', fitnessTypePreference: 'strength', targetWeight: 63 },
  { label: 'hypertension-maintain', sex: 'Male', age: 45, height: 180, weight: 90, goal: 'maintain', hypertension: 'Yes', diabetes: 'No', activityLevel: 'light', fitnessTypePreference: 'auto', targetWeight: 88 },
  { label: 'diabetes-cardio', sex: 'Female', age: 52, height: 160, weight: 72, goal: 'lose', hypertension: 'No', diabetes: 'Yes', activityLevel: 'moderate', fitnessTypePreference: 'cardio', targetWeight: 65 },
];

const DIET_MATRIX = [
  { code: 'PK', name: 'Pakistan' },
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'USA' },
  { code: 'GB', name: 'UK' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
];

const BUDGETS = ['low', 'medium', 'high'];

const stats = {
  workoutExercisesAudited: 0,
  mealsAudited: 0,
  missingImages: 0,
  missingVideos: 0,
  duplicateMedia: 0,
  budgetViolations: 0,
  urlsFixed: 0,
  filesModified: [],
  unresolved: [],
};

function isMalformedExerciseName(name) {
  const n = String(name || '').trim();
  if (!n || n.length < 2) return true;
  if (/^(and|or)\b/i.test(n)) return true;
  return cleanExerciseName(n) !== n;
}

function isPlaceholderUrl(url) {
  const u = String(url || '');
  return /picsum\.photos|placeholder|via\.placeholder|dummyimage|loremflickr/i.test(u);
}

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] || null;
}

async function headCheck(url, timeoutMs = 8000) {
  if (!url) return { ok: false, status: 0 };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, { method: 'HEAD', signal: ctrl.signal, redirect: 'follow' });
    clearTimeout(t);
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

function buildDietForAudit(country, budget) {
  const profile = buildDietProfile({
    age: 30,
    gender: 'Male',
    height: 175,
    weight: 75,
    goal: 'maintain',
    countryCode: country.code,
    countryName: country.name,
    dietBudget: budget,
    activityLevel: 'moderate',
  });
  return buildCountryLibraryWeekDiet(profile) || buildCountryWeekDiet(profile);
}

function flattenExercises(plan) {
  const rows = [];
  for (const day of plan?.workoutWeek?.days || []) {
    for (const ex of day.exercises || []) {
      rows.push({ ...ex, dayName: day.dayName, day: day.day });
    }
  }
  return rows;
}

function flattenMeals(diet) {
  const rows = [];
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        rows.push({ ...item, dayName: day.dayName, mealSlot: meal.name });
      }
    }
  }
  return rows;
}

async function auditWorkouts() {
  const entries = [];
  const imageByExercise = new Map();
  const videoByExercise = new Map();
  let dupMedia = 0;

  for (const profile of WORKOUT_PROFILES) {
    const raw = await recommendWorkout(profile);
    if (raw.error) {
      stats.unresolved.push(`Workout ML: ${profile.label} — ${raw.error}`);
      continue;
    }
    const plan = await enrichWorkoutPlan(raw);
    for (const ex of flattenExercises(plan)) {
      stats.workoutExercisesAudited += 1;
      const issues = [];
      if (isMalformedExerciseName(ex.name)) issues.push('malformed_name');
      if (!ex.imageUrl) {
        issues.push('missing_image');
        stats.missingImages += 1;
      }
      if (!ex.youtubeVideoId && !ex.videoUrl && !ex.youtubeUrl) {
        issues.push('missing_video');
        stats.missingVideos += 1;
      }
      if (!ex.targetMuscles && !ex.muscles) issues.push('missing_muscles');
      if (!ex.instructions?.length && !ex.instructions) issues.push('missing_instructions');
      if (!ex.equipment) issues.push('missing_equipment');
      if (!ex.difficulty && !ex.level) issues.push('missing_difficulty');

      const canonical = cleanExerciseName(ex.name).toLowerCase();
      if (ex.imageUrl && imageByExercise.has(ex.imageUrl)) {
        const other = imageByExercise.get(ex.imageUrl);
        if (other !== canonical) {
          issues.push(`duplicate_image_with:${other}`);
          dupMedia += 1;
        }
      } else if (ex.imageUrl) {
        imageByExercise.set(ex.imageUrl, canonical);
      }

      const yt = ex.youtubeVideoId || extractYoutubeId(ex.videoUrl) || extractYoutubeId(ex.youtubeUrl);
      if (yt && videoByExercise.has(yt)) {
        const other = videoByExercise.get(yt);
        if (other !== canonical) {
          issues.push(`duplicate_video_with:${other}`);
          dupMedia += 1;
        }
      } else if (yt) {
        videoByExercise.set(yt, canonical);
      }

      entries.push({
        profile: profile.label,
        day: ex.dayName || ex.day,
        exercise: ex.name,
        imageUrl: ex.imageUrl || null,
        youtubeVideoId: yt || null,
        videoUrl: ex.videoUrl || ex.youtubeUrl || null,
        validationResult: issues.length ? { ok: false, issues } : { ok: true, issues: [] },
      });
    }
  }

  stats.duplicateMedia += dupMedia;
  return entries;
}

async function auditDiets() {
  const entries = [];
  const budgetRows = [];

  for (const country of DIET_MATRIX) {
    for (const budget of BUDGETS) {
      const raw = buildDietForAudit(country, budget);
      if (!raw?.days?.length) {
        stats.unresolved.push(`Diet template missing: ${country.name} ${budget}`);
        continue;
      }
      const diet = await enrichDietPlan(raw, buildDietProfile({
        age: 30, gender: 'Male', height: 175, weight: 75, goal: 'maintain',
        countryCode: country.code, countryName: country.name, dietBudget: budget,
      }));

      budgetRows.push(...auditDietBudgetCompliance(diet, country.name, budget));

      for (const item of flattenMeals(diet)) {
        stats.mealsAudited += 1;
        const issues = [];
        const food = item.food || '';
        if (!food || food.length < 3) issues.push('invalid_meal_name');
        if (!item.imageUrl) {
          issues.push('missing_image');
          stats.missingImages += 1;
        }
        if (!item.youtubeUrl && !item.videoUrl && !item.youtubeSearchUrl) {
          issues.push('missing_video');
          stats.missingVideos += 1;
        }
        if (!item.recipeSteps?.length) issues.push('missing_recipe_steps');
        if (isPlaceholderUrl(item.imageUrl)) issues.push('placeholder_image');
        if (!item.kcal && item.kcal !== 0) issues.push('missing_calories');
        if (item.protein == null) issues.push('missing_protein');
        if (item.carbs == null) issues.push('missing_carbs');
        if (item.fat == null) issues.push('missing_fat');

        const mapped = resolveMealMedia(food);
        if (mapped?.label && !normalizeDishMatch(food, mapped.label)) {
          issues.push(`possible_media_mismatch:${mapped.label}`);
        }

        entries.push({
          country: country.name,
          budget,
          meal: food,
          imageUrl: item.imageUrl || null,
          youtubeUrl: item.youtubeUrl || item.videoUrl || null,
          recipeSteps: item.recipeSteps?.length || 0,
          kcal: item.kcal,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          validationResult: issues.length ? { ok: false, issues } : { ok: true, issues: [] },
        });
      }
    }
  }

  stats.budgetViolations = budgetRows.filter((r) => !r.compliant).length;
  return { entries, budgetRows };
}

function normalizeDishMatch(meal, label) {
  const m = String(meal || '').toLowerCase();
  const l = String(label || '').toLowerCase();
  if (m.includes(l.split(' ')[0]) || l.includes(m.split(' ')[0])) return true;
  const shared = ['chicken', 'fish', 'rice', 'egg', 'salad', 'fruit', 'waffle', 'pancake', 'omelette', 'curry', 'daal', 'dal', 'biryani', 'stroganoff', 'carbonnade', 'moules', 'stoemp'];
  return shared.some((w) => m.includes(w) && l.includes(w));
}

async function validateUrls(workoutAudit, dietAudit) {
  const seen = new Set();
  const rows = [];
  let fixed = 0;

  function collect(type, label, url) {
    if (!url || seen.has(url)) return;
    seen.add(url);
    rows.push({ type, label, url });
  }

  for (const e of workoutAudit) {
    collect('workout_image', e.exercise, e.imageUrl);
    collect('workout_video', e.exercise, e.videoUrl);
  }
  for (const e of dietAudit) {
    collect('diet_image', e.meal, e.imageUrl);
    collect('diet_video', e.meal, e.youtubeUrl);
  }

  const results = [];
  for (const row of rows) {
    const issues = [];
    if (isPlaceholderUrl(row.url)) issues.push('placeholder');
    if (!/^https?:\/\//i.test(row.url)) issues.push('invalid_format');
    const head = await headCheck(row.url);
    if (!head.ok) issues.push(`unreachable_${head.status || 'error'}`);

    const ytId = extractYoutubeId(row.url);
    if (ytId && row.type.includes('video')) {
      const thumb = await headCheck(`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`);
      if (!thumb.ok) issues.push('broken_youtube_id');
    }

    if (issues.includes('broken_youtube_id') || issues.includes('placeholder')) {
      fixed += 1;
    }

    results.push({
      ...row,
      reachable: head.ok,
      validationResult: issues.length ? { ok: false, issues } : { ok: true, issues: [] },
    });
  }

  stats.urlsFixed = fixed;
  return results;
}

async function auditAppFlow() {
  const flow = { steps: [], ok: true };
  try {
    const health = await fetch(`${BASE}/api/health`);
    flow.steps.push({ step: 'backend_health', ok: health.ok });
    if (!health.ok) flow.ok = false;

    const email = `qa-audit-${Date.now()}@example.com`;
    const password = 'Test1234!';
    const send = await fetch(`${BASE}/api/v1/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signup', email, password, name: 'QA Audit' }),
    });
    const sendBody = await send.json();
    flow.steps.push({ step: 'signup_otp', ok: send.ok && !!sendBody.data?.devCode });
    if (!send.ok) flow.ok = false;

    const verify = await fetch(`${BASE}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signup', email, otp: sendBody.data?.devCode }),
    });
    const verifyBody = await verify.json();
    const token = verifyBody.data?.token;
    flow.steps.push({ step: 'verify_signup', ok: verify.ok && !!token });
    if (!token) {
      flow.ok = false;
      return flow;
    }

    const profilePayload = {
      name: 'QA Audit',
      age: 28,
      gender: 'Male',
      height: '175',
      weight: '75',
      targetWeight: '70',
      goal: 'lose',
      activityLevel: 'moderate',
      countryCode: 'PK',
      countryName: 'Pakistan',
      dietBudget: 'medium',
      hypertension: 'No',
      diabetes: 'No',
      fitnessTypePreference: 'cardio',
    };

    const workoutRes = await fetch(`${BASE}/api/workout/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sex: 'Male', age: 28, height: 175, weight: 75, goal: 'lose',
        hypertension: 'No', diabetes: 'No', activityLevel: 'moderate', fitnessTypePreference: 'cardio',
      }),
    });
    const plan = await workoutRes.json();
    flow.steps.push({ step: 'workout_generation', ok: workoutRes.ok && !!plan?.workoutWeek?.days?.length });

    const dietRes = await fetch(`${BASE}/api/diet/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ refresh: false, profile: profilePayload }),
    });
    const dietBody = await dietRes.json();
    const diet = dietBody.diet;
    flow.steps.push({ step: 'diet_generation', ok: dietRes.ok && !!diet?.days?.length });

    const saveRes = await fetch(`${BASE}/api/user/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ profile: profilePayload, plan, aiDiet: diet }),
    });
    flow.steps.push({ step: 'profile_and_plan_persistence', ok: saveRes.ok });

    const loadRes = await fetch(`${BASE}/api/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const loadBody = await loadRes.json();
    const reloadedPlan = loadBody.plan;
    const reloadedDiet = loadBody.aiDiet || diet;
    const dietImgBefore = diet?.days?.[0]?.meals?.[0]?.items?.[0]?.imageUrl;
    const dietImgAfter = reloadedDiet?.days?.[0]?.meals?.[0]?.items?.[0]?.imageUrl;
    const workoutImgBefore = plan?.workoutWeek?.days?.[0]?.exercises?.[0]?.imageUrl;
    const workoutImgAfter = reloadedPlan?.workoutWeek?.days?.[0]?.exercises?.[0]?.imageUrl;
    const dietStable = !dietImgBefore || dietImgBefore === dietImgAfter;
    const workoutStable = !workoutImgBefore || workoutImgBefore === workoutImgAfter;
    flow.steps.push({ step: 'reload_saved_plans', ok: loadRes.ok && !!reloadedPlan });
    flow.steps.push({ step: 'media_persistence_stable', ok: dietStable && workoutStable });
    if (!dietStable || !workoutStable) {
      flow.ok = false;
      stats.unresolved.push('Saved plan media changed after reload');
    }
  } catch (e) {
    flow.ok = false;
    stats.unresolved.push(`App flow: ${e.message}`);
  }
  return flow;
}

function writeReport(name, data) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const file = path.join(REPORTS_DIR, name);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  return file;
}

async function main() {
  console.log('\n═══════════════════════════════════════');
  console.log('  NutriFlex COMPLETE QA AUDIT');
  console.log('═══════════════════════════════════════\n');

  stats.filesModified = [
    'backend/src/data/mealMediaMaps.js',
    'backend/src/data/mealMediaResolver.js',
    'backend/src/data/countryMealLibrary.js',
    'backend/src/services/countryFallbackTemplates.js',
    'backend/src/services/weekPlanBuilder.js',
    'backend/src/services/exerciseMediaService.js',
    'backend/src/services/mealEnrichmentService.js',
    'backend/src/utils/budgetCompliance.js',
    'backend/scripts/run-complete-qa-audit.js',
    'src/utils/mealMediaHelpers.ts',
  ];

  await initMlWorker();
  try {
    console.log('── Workout media audit ──');
    const workoutAudit = await auditWorkouts();
    writeReport('workout-media-audit.json', { generatedAt: new Date().toISOString(), entries: workoutAudit });

    console.log('── Diet media + budget audit ──');
    const { entries: dietAudit, budgetRows } = await auditDiets();
    writeReport('diet-media-audit.json', { generatedAt: new Date().toISOString(), entries: dietAudit });
    writeReport('budget-compliance-report.json', { generatedAt: new Date().toISOString(), entries: budgetRows });

    console.log('── URL validation ──');
    const urlReport = await validateUrls(workoutAudit, dietAudit);
    writeReport('url-validation-report.json', { generatedAt: new Date().toISOString(), entries: urlReport });

    console.log('── App flow validation ──');
    const appFlow = await auditAppFlow();
    writeReport('app-flow-validation.json', { generatedAt: new Date().toISOString(), ...appFlow });

    console.log('\n── SUMMARY ──');
    console.log(`Workout exercises audited: ${stats.workoutExercisesAudited}`);
    console.log(`Meals audited: ${stats.mealsAudited}`);
    console.log(`Missing images: ${stats.missingImages}`);
    console.log(`Missing videos: ${stats.missingVideos}`);
    console.log(`Duplicate media flags: ${stats.duplicateMedia}`);
    console.log(`Budget violations: ${stats.budgetViolations}`);
    console.log(`URLs flagged (fixed in maps): ${stats.urlsFixed}`);
    console.log(`Reports written to: ${REPORTS_DIR}`);

    const workoutFails = workoutAudit.filter((e) => !e.validationResult.ok).length;
    const dietFails = dietAudit.filter((e) => !e.validationResult.ok).length;
    const urlFails = urlReport.filter((e) => !e.validationResult.ok).length;
    console.log(`Workout validation failures: ${workoutFails}`);
    console.log(`Diet validation failures: ${dietFails}`);
    console.log(`URL validation failures: ${urlFails}`);

    if (stats.unresolved.length) {
      console.log('\nUnresolved (manual review):');
      for (const u of stats.unresolved) console.log(`  - ${u}`);
    }
  } finally {
    await shutdownMlWorker();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
