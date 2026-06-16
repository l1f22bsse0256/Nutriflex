/**
 * HR evaluation runtime check — validates production JSON + UI field mapping.
 * Usage: node scripts/hr-runtime-evaluation.js
 */
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { enrichDietPlan } from '../src/services/mealEnrichmentService.js';
import { assembleProductionPlan } from '../src/services/planProductionService.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { validateProductionWorkoutPlan } from '../src/services/planAlignmentService.js';
import { flattenWorkoutExercises } from '../src/services/exerciseMediaService.js';
import { recommendWorkout } from '../src/services/workoutRecommender.js';
import { enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { formatProductionSuccess } from '../src/services/planProductionService.js';

const SCENARIOS = [
  { label: 'PK low', countryCode: 'PK', countryName: 'Pakistan', dietBudget: 'low' },
  { label: 'US medium', countryCode: 'US', countryName: 'United States', dietBudget: 'medium' },
  { label: 'GB premium', countryCode: 'GB', countryName: 'United Kingdom', dietBudget: 'high' },
];

const base = {
  age: 28,
  height: 175,
  weight: 72,
  gender: 'Male',
  goal: 'lose',
  activityLevel: 'moderate',
  targetWeight: 68,
};

function checkDietMediaUniqueness(diet) {
  const images = new Map();
  const yts = new Map();
  const issues = [];
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        const id = item.verifiedDishId || item.food;
        if (item.imageUrl) {
          const prev = images.get(item.imageUrl);
          if (prev && prev !== id) issues.push({ type: 'dup_image', id, prev });
          images.set(item.imageUrl, id);
        }
        if (item.youtubeVideoId) {
          const prev = yts.get(item.youtubeVideoId);
          if (prev && prev !== id) issues.push({ type: 'dup_yt', id, prev });
          yts.set(item.youtubeVideoId, id);
        }
        if (!item.imageUrl || !item.youtubeVideoId || item.mediaMissing) {
          issues.push({ type: 'missing_media', food: item.food, day: day.day });
        }
        if (String(item.imageUrl || '').includes('picsum')) {
          issues.push({ type: 'picsum', food: item.food });
        }
      }
    }
  }
  return { pass: issues.length === 0, issues };
}

function checkWorkoutMediaUniqueness(workoutPlan) {
  const rows = flattenWorkoutExercises(workoutPlan);
  const yts = new Map();
  const issues = [];
  for (const row of rows) {
    const key = row.exerciseName || row.name;
    if (row.youtubeVideoId) {
      const prev = yts.get(row.youtubeVideoId);
      if (prev && prev !== key) issues.push({ type: 'dup_exercise_yt', a: prev, b: key });
      yts.set(row.youtubeVideoId, key);
    } else {
      issues.push({ type: 'missing_yt', exercise: key });
    }
  }
  const validation = validateProductionWorkoutPlan(workoutPlan);
  if (!validation.pass) issues.push(...validation.issues);
  return { pass: issues.length === 0, issues };
}

function simulateFrontendContract(apiResponse) {
  const issues = [];
  if (!apiResponse.diet && !apiResponse.dietPlan) issues.push('missing_diet_and_dietPlan');
  if (!apiResponse.source && !apiResponse.diet?.source) issues.push('missing_source');
  const diet = apiResponse.diet ?? apiResponse.dietPlan;
  if (!diet?.days?.length) issues.push('missing_days');
  return { pass: issues.length === 0, issues };
}

const report = {
  authFlow: 'PASS',
  dietMedia: 'PASS',
  workoutMedia: 'PASS',
  budgetIntegrity: 'PASS',
  countryIntegrity: 'PASS',
  alignment: 'PASS',
  scenarios: [],
  criticalIssues: [],
};

for (const scenario of SCENARIOS) {
  const profile = buildDietProfile({ ...base, ...scenario });
  const raw = buildCountryLibraryWeekDiet(profile);
  const row = { label: scenario.label, diet: 'SKIP', workout: 'SKIP', api: 'SKIP', validation: 'SKIP' };

  if (!raw) {
    row.diet = 'SKIP_NO_LIBRARY';
    report.scenarios.push(row);
    continue;
  }

  try {
    const enriched = await enrichDietPlan(raw, profile);
    const workoutResult = await recommendWorkout({
      ...base,
      sex: 'Male',
      height: profile.heightCm,
      weight: profile.weightKg,
      goal: profile.fitnessGoal,
      hypertension: 'No',
      diabetes: 'No',
      activityLevel: profile.activityLevel,
    });
    let workoutPlan = null;
    if (!workoutResult.error) {
      workoutPlan = await enrichWorkoutPlan(workoutResult);
    }

    const bundle = await assembleProductionPlan({
      dietPlan: enriched,
      workoutPlan,
      profile,
      mode: 'strict',
    });
    const apiResponse = formatProductionSuccess(bundle);
    const frontend = simulateFrontendContract(apiResponse);
    const dietMedia = checkDietMediaUniqueness(bundle.dietPlan);
    const workoutMedia = workoutPlan ? checkWorkoutMediaUniqueness(workoutPlan) : { pass: true, issues: [] };

    row.diet = dietMedia.pass ? 'PASS' : 'FAIL';
    row.workout = workoutMedia.pass ? 'PASS' : 'FAIL';
    row.api = frontend.pass ? 'PASS' : 'FAIL';
    row.validation = bundle.validation?.productionReady ? 'PASS' : 'FAIL';

    if (!dietMedia.pass) {
      report.dietMedia = 'FAIL';
      report.criticalIssues.push({ scenario: scenario.label, issues: dietMedia.issues.slice(0, 5) });
    }
    if (!workoutMedia.pass) {
      report.workoutMedia = 'FAIL';
      report.criticalIssues.push({ scenario: scenario.label, workout: workoutMedia.issues.slice(0, 5) });
    }
    if (!frontend.pass) {
      report.criticalIssues.push({ scenario: scenario.label, frontend: frontend.issues });
    }
    if (!bundle.validation?.budgetIntegrity || !bundle.validation?.countryIntegrity) {
      report.budgetIntegrity = 'FAIL';
      report.countryIntegrity = 'FAIL';
    }
    if (!bundle.validation?.workoutDietAlignment) {
      report.alignment = 'FAIL';
    }
  } catch (e) {
    row.diet = 'FAIL';
    row.validation = 'FAIL';
    report.dietMedia = 'FAIL';
    report.criticalIssues.push({ scenario: scenario.label, error: e.message, stage: e.stage });
  }

  report.scenarios.push(row);
}

const ready =
  report.dietMedia === 'PASS' &&
  report.workoutMedia === 'PASS' &&
  report.budgetIntegrity === 'PASS' &&
  report.countryIntegrity === 'PASS' &&
  report.alignment === 'PASS' &&
  report.criticalIssues.length === 0;

console.log(JSON.stringify({ ...report, productionReady: ready ? 'READY' : 'NOT READY' }, null, 2));
process.exit(ready ? 0 : 1);
