import { getCuisineForCountry } from '../data/countryCuisine.js';
import { getCountryDishCatalog } from './countryMealDb.js';
import { buildDietProfile, hasRequiredMetrics } from './dietProfile.js';

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function todayDayName() {
  return WEEK_DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
}

function summarizeWorkoutDay(day, detailed = false) {
  const exercises = day.exercises || [];
  const completed = exercises.filter((e) => e.done).length;
  return {
    dayName: day.dayName,
    theme: day.theme,
    completed,
    total: exercises.length,
    fullyDone: exercises.length > 0 && completed === exercises.length,
    exercises: exercises.map((e) => ({
      name: e.name,
      sets: e.sets,
      reps: e.reps,
      done: !!e.done,
      muscles: e.targetMuscles || e.muscles,
      instructions: detailed ? (e.instructions || []).slice(0, 3) : undefined,
    })),
  };
}

function summarizeDietDay(day, detailed = false) {
  return {
    dayName: day.dayName,
    theme: day.theme,
    totalKcal: day.totalKcal,
    meals: (day.meals || []).map((meal) => ({
      name: meal.name,
      items: (meal.items || []).map((item) => ({
        food: item.food,
        kcal: item.kcal,
        protein: item.protein,
        recipeSteps: detailed ? (item.recipeSteps || []).slice(0, 2) : undefined,
      })),
    })),
  };
}

/** Rich coach context: country cuisine, 7-day meals, 7-day workouts, progress */
export function buildChatContext(user) {
  const profile = user?.profile || {};
  const dietProfile = hasRequiredMetrics(profile) ? buildDietProfile(profile) : null;
  const countryCode = dietProfile?.countryCode || profile.countryCode || 'PK';
  const countryName = dietProfile?.countryName || profile.countryName || 'Pakistan';

  const workoutDays = user?.plan?.workoutWeek?.days || [];
  const dietDays = user?.aiDiet?.days || [];
  const today = todayDayName();

  const todayWorkoutDay = workoutDays.find((d) => d.dayName === today) || workoutDays[0];
  const todayMealsDay = dietDays.find((d) => d.dayName === today) || dietDays[0];

  const todayWorkout = todayWorkoutDay ? summarizeWorkoutDay(todayWorkoutDay, true) : null;
  const todayMeals = todayMealsDay ? summarizeDietDay(todayMealsDay, true) : null;

  const workoutWeek = workoutDays.map((d) => summarizeWorkoutDay(d, false));
  const dietWeek = dietDays.slice(0, 7).map((d) => summarizeDietDay(d, false));

  const dishCatalog = getCountryDishCatalog(countryCode, countryName)
    .slice(0, 12)
    .map((d) => d.name);

  const daysFullyDone = workoutWeek.filter((d) => d.fullyDone).length;

  return {
    name: user?.name,
    today,
    countryName,
    countryCode,
    cuisineGuide: dietProfile?.cuisineGuide || getCuisineForCountry(countryCode || countryName),
    dishCatalog,
    fitnessGoal: profile.goal || 'maintain',
    activityLevel: profile.activityLevel || 'moderate',
    hypertension: profile.hypertension || 'No',
    diabetes: profile.diabetes || 'No',
    calorieTarget: user?.plan?.health?.calorieTarget || dietProfile?.calorieTarget,
    bmr: user?.plan?.health?.bmr || dietProfile?.bmr,
    tdee: user?.plan?.health?.tdee || dietProfile?.tdee,
    weightKg: profile.weight,
    targetWeightKg: profile.targetWeight || profile.weight,
    workoutPlanTitle: user?.plan?.workoutWeek?.title || user?.plan?.workout?.title,
    dietAdvice: user?.aiDiet?.advice,
    weekProgress: {
      workoutDaysComplete: daysFullyDone,
      workoutDaysTotal: workoutWeek.length,
    },
    todayWorkout,
    todayMeals,
    workoutWeek,
    dietWeek,
  };
}

export function buildChatSystemPrompt(context) {
  const compact = {
    name: context.name,
    today: context.today,
    countryName: context.countryName,
    cuisineGuide: (context.cuisineGuide || '').slice(0, 280),
    dishCatalog: context.dishCatalog,
    fitnessGoal: context.fitnessGoal,
    calorieTarget: context.calorieTarget,
    hypertension: context.hypertension,
    diabetes: context.diabetes,
    weekProgress: context.weekProgress,
    todayWorkout: context.todayWorkout,
    todayMeals: context.todayMeals,
    workoutWeek: context.workoutWeek?.map((d) => ({
      day: d.dayName,
      theme: d.theme,
      done: `${d.completed}/${d.total}`,
      exercises: d.exercises?.map((e) => e.name).join(', '),
    })),
    dietWeek: context.dietWeek?.map((d) => ({
      day: d.dayName,
      meals: d.meals
        ?.map((m) => `${m.name}: ${m.items?.map((i) => i.food).join(', ')}`)
        .join(' | '),
    })),
  };

  return `You are NutriFlex AI coach. Use the user's REAL plan data below.

Rules:
- Meal dislikes → suggest ${context.countryName} swaps from dishCatalog/cuisineGuide with similar calories.
- Workout questions → use todayWorkout instructions and workoutWeek exercise names.
- Be specific, warm, practical (2–4 short paragraphs).

USER DATA:
${JSON.stringify(compact)}`;
}
