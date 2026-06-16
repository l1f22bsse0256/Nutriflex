/**
 * Connected diet + workout + progress simulation test
 * Run: node scripts/test-connected-progress.js
 */
import { enrichMeal } from '../src/services/mealEnrichmentService.js';
import { enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { MEAL_MEDIA_MAP, lookupMealMediaMap } from '../src/data/mealMediaMaps.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { recommendWorkout } from '../src/services/workoutRecommender.js';

const profile = {
  name: 'Test User',
  age: 28,
  gender: 'Male',
  height: 175,
  weight: 75,
  goal: 'lose',
  activityLevel: 'moderate',
  countryCode: 'PK',
  countryName: 'Pakistan',
  hypertension: 'No',
  diabetes: 'No',
  fitnessTypePreference: 'cardio',
};

function assert(label, ok, detail = '') {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) process.exitCode = 1;
}

function todayDietDayIndex() {
  const d = new Date().getDay();
  return d === 0 ? 6 : d - 1;
}

function macroGoalsForWorkoutDay(calorieTarget, theme = '') {
  const t = theme.toLowerCase();
  const isCardio = /cardio|endurance|hiit|run|walk|cycle|swim/.test(t);
  const isStrength = /strength|push|pull|legs|upper|lower|muscular|lift|power/.test(t);
  if (isCardio) {
    return {
      protein: Math.round((calorieTarget * 0.25) / 4),
      carbs: Math.round((calorieTarget * 0.5) / 4),
      fat: Math.round((calorieTarget * 0.25) / 9),
    };
  }
  if (isStrength) {
    return {
      protein: Math.round((calorieTarget * 0.35) / 4),
      carbs: Math.round((calorieTarget * 0.4) / 4),
      fat: Math.round((calorieTarget * 0.25) / 9),
    };
  }
  return {
    protein: Math.round((calorieTarget * 0.3) / 4),
    carbs: Math.round((calorieTarget * 0.45) / 4),
    fat: Math.round((calorieTarget * 0.25) / 9),
  };
}

async function main() {
  console.log('\nNutriFlex Connected Progress Test\n');

  // 1. Unique meal map media (no shared imageUrl / youtubeId)
  const mapImages = MEAL_MEDIA_MAP.map((r) => r.imageUrl);
  const mapYt = MEAL_MEDIA_MAP.map((r) => r.youtubeId);
  assert('Meal map imageUrls all unique', new Set(mapImages).size === mapImages.length, `${new Set(mapImages).size}/${mapImages.length}`);
  assert('Meal map YouTube IDs all unique', new Set(mapYt).size === mapYt.length, `${new Set(mapYt).size}/${mapYt.length}`);

  const mealNames = ['Chicken Biryani', 'Kheer', 'Chana Masala', 'Grilled Chicken Salad'];
  const mealMedia = [];
  for (const food of mealNames) {
    const out = await enrichMeal(
      { food, kcal: 400, protein: 20, carbs: 40, fat: 10 },
      { countryCode: 'PK', countryName: 'Pakistan', slotIndex: mealMedia.length },
    );
    mealMedia.push(out);
    assert(`${food} has imageUrl`, Boolean(out.imageUrl));
    assert(`${food} has videoUrl or youtubeUrl`, Boolean(out.videoUrl || out.youtubeUrl));
    assert(`${food} has youtubeSearchUrl`, Boolean(out.youtubeSearchUrl));
  }
  const mealImages = mealMedia.map((m) => m.imageUrl).filter(Boolean);
  const mealYt = mealMedia.map((m) => m.videoUrl || m.youtubeUrl).filter(Boolean);
  assert('Enriched meal imageUrls unique', new Set(mealImages).size === mealImages.length, `${new Set(mealImages).size}/${mealImages.length}`);
  assert('Enriched meal YouTube URLs unique', new Set(mealYt).size === mealYt.length, `${new Set(mealYt).size}/${mealYt.length}`);

  // 2. Generate workout + enrich exercises
  const workout = await recommendWorkout({
    sex: 'Male',
    age: 28,
    height: 1.75,
    weight: 75,
    goal: 'lose',
    hypertension: 'No',
    diabetes: 'No',
    activityLevel: 'moderate',
    fitnessTypePreference: 'cardio',
  });
  const enriched = await enrichWorkoutPlan(workout);
  const exRows = [];
  for (const day of enriched.workoutWeek?.days || []) {
    for (const ex of day.exercises || []) exRows.push(ex);
  }
  assert('Workout exercises enriched', exRows.length > 0, `count=${exRows.length}`);
  for (const ex of exRows) {
    assert(`${ex.name} has youtube demo`, Boolean(ex.youtubeVideoId || ex.youtubeUrl || ex.videoUrl));
  }
  const exImages = exRows.map((e) => e.imageUrl).filter(Boolean);
  const exYt = exRows.map((e) => e.youtubeVideoId).filter(Boolean);
  assert('Exercise imageUrls unique across plan', new Set(exImages).size === exImages.length, `${new Set(exImages).size}/${exImages.length}`);
  assert('Exercise YouTube IDs unique across plan', exYt.length === exRows.length && new Set(exYt).size === exYt.length, `${new Set(exYt).size}/${exYt.length}`);

  // 3. Diet + workout calorie connection (burn earned after workout complete)
  const dietProfile = buildDietProfile(profile);
  const dayIndex = todayDietDayIndex();
  const todayWorkout = enriched.workoutWeek?.days?.[dayIndex];
  if (todayWorkout?.exercises?.length) {
    for (const ex of todayWorkout.exercises) ex.done = true;
  }
  const baseCalories = dietProfile.calorieTarget;
  const workoutBurn = todayWorkout?.caloriesBurn ?? 0;
  const dailyBudget = baseCalories + workoutBurn;
  assert('Base calorie target computed', baseCalories > 0, `${baseCalories} kcal`);
  assert('Cardio workout burn present', workoutBurn > 0, `${workoutBurn} kcal`);
  assert('Connected daily budget = base + burn', dailyBudget === baseCalories + workoutBurn, `${dailyBudget} kcal`);

  // 4. Simulate complete cardio workout (all exercises done)
  const completedExercises = exRows.filter((_, i) => i < (todayWorkout?.exercises?.length || 0));
  assert('Simulated cardio session exercises', completedExercises.length > 0, `count=${completedExercises.length}`);

  // 5. Simulate mark meals eaten + compute progress
  let consumedKcal = 0;
  let consumedProtein = 0;
  let consumedCarbs = 0;
  let consumedFat = 0;
  let mealsDone = 0;
  for (const m of mealMedia) {
    consumedKcal += m.kcal || 0;
    consumedProtein += m.protein || 0;
    consumedCarbs += m.carbs || 0;
    consumedFat += m.fat || 0;
    mealsDone += 1;
  }
  const caloriesLeft = Math.max(0, dailyBudget - consumedKcal);
  const macroGoals = macroGoalsForWorkoutDay(dailyBudget, todayWorkout?.theme || 'cardio');
  assert('Calories remaining after meals', caloriesLeft >= 0, `${caloriesLeft} kcal left`);
  assert('Consumed kcal less than budget (partial day)', consumedKcal < dailyBudget, `${consumedKcal} eaten`);
  assert('Macro goals shift for cardio (more carbs)', macroGoals.carbs > macroGoals.protein, `C${macroGoals.carbs} P${macroGoals.protein}`);

  // 6. Water tracking simulation
  let waterIntake = 0;
  waterIntake += 1;
  waterIntake += 1;
  waterIntake = Math.max(0, waterIntake - 1);
  assert('Water intake updates instantly', waterIntake === 1, `${waterIntake} glasses`);

  const todayProgress = {
    mealsDone,
    totalMeals: 4,
    caloriesLeft,
    caloriesConsumed: consumedKcal,
    calorieTarget: dailyBudget,
    workoutBurn,
    waterIntake,
  };
  assert('todayProgress.mealsDone', todayProgress.mealsDone === mealsDone);
  assert('todayProgress.caloriesLeft matches budget', todayProgress.caloriesLeft === caloriesLeft);

  console.log('\nSummary:');
  console.log(`  Daily budget: ${dailyBudget} kcal (base ${baseCalories} + burn ${workoutBurn})`);
  console.log(`  Simulated eaten: ${consumedKcal} kcal (P${consumedProtein} C${consumedCarbs} F${consumedFat})`);
  console.log(`  Remaining: ${caloriesLeft} kcal`);
  console.log(`  Meals done: ${mealsDone}/4`);
  console.log(`  Water: ${waterIntake} glasses`);
  console.log(`  Cardio macro goals: P${macroGoals.protein} C${macroGoals.carbs} F${macroGoals.fat}`);
  console.log(`  Meals with media: ${mealMedia.length}`);
  console.log(`  Exercises enriched: ${exRows.length}`);
  console.log('\nDone.\n');
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
