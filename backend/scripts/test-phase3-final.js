/**
 * NutriFlex Phase 3 Final QA — run with backend on localhost:3001
 */
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { lookupYouTubeId, normalizeKey } from '../src/utils/exerciseMediaLookup.js';

const BASE = process.env.API_BASE || 'http://localhost:3001';
const issues = [];

function pass(msg) {
  console.log(`✅ ${msg}`);
}

function fail(msg, detail = '') {
  issues.push(detail ? `${msg}: ${detail}` : msg);
  console.log(`❌ ${msg}${detail ? ` — ${detail}` : ''}`);
}

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  console.log('\n═══════════════════════════════════════');
  console.log('  NutriFlex Phase 3 FINAL QA');
  console.log('═══════════════════════════════════════\n');

  // 1. Services / ports
  try {
    const health = await req('/api/health');
    if (health.status === 200) pass('Backend on localhost:3001');
    else fail('Backend health', String(health.status));
  } catch (e) {
    fail('Backend health', e.message);
  }

  // 2. Country meal library
  for (const [code, name] of [
    ['PK', 'Pakistan'],
    ['IN', 'India'],
    ['AF', 'Afghanistan'],
    ['DE', 'Germany'],
    ['US', 'United States'],
  ]) {
    const profile = buildDietProfile({
      age: 28,
      gender: 'Male',
      height: 175,
      weight: 75,
      goal: 'lose',
      countryCode: code,
      countryName: name,
      dietBudget: 'medium',
      activityLevel: 'moderate',
    });
    const diet = buildCountryLibraryWeekDiet(profile);
    if (diet?.days?.length === 7) pass(`${name} country library — 7 days`);
    else fail(`${name} country library`, 'missing 7 days');

    const foods = diet?.days?.flatMap((d) => d.meals.flatMap((m) => m.items.map((i) => i.food))) || [];
    const withImage = diet?.days?.flatMap((d) =>
      d.meals.flatMap((m) => m.items.filter((i) => i.imageUrl)),
    );
    if (foods.length >= 20) pass(`${name} library — ${foods.length} meals`);
    else fail(`${name} library meal count`, String(foods.length));
  }

  // 3. Budget differentiation
  const base = {
    age: 30,
    gender: 'Female',
    height: 165,
    weight: 68,
    goal: 'maintain',
    countryCode: 'PK',
    countryName: 'Pakistan',
    activityLevel: 'moderate',
  };
  const low = buildCountryLibraryWeekDiet(buildDietProfile({ ...base, goal: 'maintain', dietBudget: 'low' }));
  const high = buildCountryLibraryWeekDiet(buildDietProfile({ ...base, goal: 'maintain', dietBudget: 'high' }));
  const lowFood = low?.days?.[0]?.meals?.[0]?.items?.[0]?.food || '';
  const highFood = high?.days?.[0]?.meals?.[0]?.items?.[0]?.food || '';
  if (lowFood && highFood && lowFood !== highFood) pass('Budget affects meal selection');
  else fail('Budget differentiation', `${lowFood} vs ${highFood}`);

  // 4. Exercise media — deadlift & overhead press
  for (const name of ['Deadlifts', 'Overhead presses']) {
    const yt = lookupYouTubeId(normalizeKey(name));
    if (yt) pass(`${name} YouTube ID — ${yt}`);
    else fail(`${name} YouTube ID`, 'missing');
  }

  // 5. Workout enrichment unique media
  const mockPlan = {
    workout: {
      title: 'Test',
      exercises: [{ name: 'Deadlifts' }, { name: 'Overhead presses' }],
      equipment: 'Barbell',
      dayIndex: 0,
    },
    workoutWeek: {
      days: [
        {
          day: 1,
          dayName: 'Monday',
          theme: 'Strength',
          exercises: [{ name: 'Deadlifts' }, { name: 'Overhead presses' }],
          caloriesBurn: 350,
        },
      ],
    },
  };
  const enriched = await enrichWorkoutPlan(mockPlan);
  const exs = enriched.workoutWeek?.days?.[0]?.exercises || [];
  for (const ex of exs) {
    if (ex.imageUrl && ex.youtubeVideoId && ex.youtubeUrl && ex.videoUrl) {
      pass(`${ex.name} has imageUrl + videoUrl + youtubeVideoId`);
    } else {
      fail(`${ex.name} media`, JSON.stringify({ imageUrl: !!ex.imageUrl, yt: ex.youtubeVideoId }));
    }
  }
  const imgs = new Set(exs.map((e) => e.imageUrl));
  const yts = new Set(exs.map((e) => e.youtubeVideoId));
  if (imgs.size === exs.length) pass('Exercise imageUrls unique');
  else fail('Duplicate exercise images');
  if (yts.size === exs.length) pass('Exercise YouTube IDs unique');
  else fail('Duplicate exercise YouTube IDs');

  // 6. Diet generation with budget + workoutWeek
  try {
    const profile = {
      age: 25,
      gender: 'Male',
      height: 180,
      weight: 80,
      targetWeight: 75,
      goal: 'lose',
      countryCode: 'PK',
      countryName: 'Pakistan',
      dietBudget: 'low',
      activityLevel: 'moderate',
      hypertension: 'No',
      diabetes: 'No',
      fitnessTypePreference: 'muscular',
    };
    const workoutRes = await req('/api/workout/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sex: 'Male',
        age: 25,
        height: 180,
        weight: 80,
        goal: 'lose',
        activityLevel: 'moderate',
        fitnessTypePreference: 'muscular',
      }),
    });
    if (workoutRes.status === 200) pass('Workout + diet alignment — workout generated');
    else fail('Workout recommend', String(workoutRes.status));

    const dietRes = await req('/api/diet/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile,
        workoutWeek: workoutRes.body?.workoutWeek,
      }),
    });
    if (dietRes.status === 200 && dietRes.body?.diet?.days?.length >= 7) {
      pass('Diet generate with budget + workoutWeek — 7 days');
      const meals = dietRes.body.diet.days.flatMap((d) => d.meals.flatMap((m) => m.items));
      const withImg = meals.filter((i) => i.imageUrl);
      if (withImg.length === meals.length) pass('All meals have imageUrl');
      else fail('Meal images', `${withImg.length}/${meals.length}`);
    } else fail('Diet generate', String(dietRes.status));
  } catch (e) {
    fail('Diet/workout API', e.message);
  }

  // 7. Frontend port script exists
  try {
    const fs = await import('fs');
    const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    if (pkg.scripts?.start?.includes('start-expo.cjs')) pass('Frontend start uses port 8081 helper');
    else fail('Frontend start script', pkg.scripts?.start);
  } catch (e) {
    fail('Frontend package check', e.message);
  }

  console.log('\n═══════════════════════════════════════');
  if (issues.length === 0) {
    console.log('PHASE 3 FINAL STATUS: PASS');
    console.log('ISSUES FOUND: NONE');
  } else {
    console.log('PHASE 3 FINAL STATUS: FAIL');
    console.log('ISSUES FOUND:');
    for (const i of issues) console.log(`  - ${i}`);
  }
  console.log('═══════════════════════════════════════\n');
  process.exit(issues.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
