import type { UserProfile } from '../context/UserContext';
import type { GeneratedDiet, RecommendResponse } from '../services/api';
import { todayDietDayIndex, todayDateKey } from './dateUtils';
import { macroGoalsFromCalories, resolveHealthFromProfile } from './healthMetrics';
import {
  countCompletedMealSlotsFromIds,
  getDietDayAtIndex,
  sumConsumedMacrosForDayFromIds,
} from './mealTracking';

export interface DailyLog {
  date: string;
  waterIntake: number;
}

export interface TodayProgress {
  mealsDone: number;
  totalMeals: number;
  caloriesLeft: number;
  caloriesConsumed: number;
  calorieTarget: number;
  workoutBurn: number;
  waterIntake: number;
  macros: { protein: number; carbs: number; fat: number; kcal: number };
  macroGoals: { protein: number; carbs: number; fat: number };
}

/** Daily dashboard fields — Home must use these only (never weekly aggregates). */
export interface TodayState {
  todayCaloriesConsumed: number;
  todayCaloriesRemaining: number;
  todayProteinConsumed: number;
  todayCarbsConsumed: number;
  todayFatConsumed: number;
  todayMealsCompleted: number;
  todayTotalMeals: number;
  todayWorkoutBurn: number;
  todayWaterIntake: number;
  calorieTarget: number;
  macroGoals: { protein: number; carbs: number; fat: number };
}

export function emptyDailyLog(date = todayDateKey()): DailyLog {
  return { date, waterIntake: 0 };
}

/** True when every exercise in the given workout slot is marked done. */
export function isWorkoutCompleteForDay(
  plan: RecommendResponse | null | undefined,
  dayIndex: number,
): boolean {
  if (!plan) return false;
  const weekDay = plan.workoutWeek?.days?.[dayIndex];
  const exercises =
    weekDay?.exercises ??
    ((plan.workout?.dayIndex ?? 0) === dayIndex ? plan.workout.exercises : []);
  if (!exercises?.length) return false;
  return exercises.every((e) => e.done);
}

/** Earned burn — credited only after the given day's workout is fully complete. */
export function getWorkoutBurnForDay(
  plan: RecommendResponse | null | undefined,
  dayIndex: number,
): number {
  if (!plan || !isWorkoutCompleteForDay(plan, dayIndex)) return 0;
  const weekDay = plan.workoutWeek?.days?.[dayIndex];
  if (weekDay?.caloriesBurn) return weekDay.caloriesBurn;
  if ((plan.workout?.dayIndex ?? 0) === dayIndex) return plan.workout?.caloriesBurn ?? 0;
  return weekDay?.caloriesBurn ?? 0;
}

/** True when every exercise in today's workout slot is marked done. */
export function isTodayWorkoutComplete(plan: RecommendResponse | null | undefined): boolean {
  return isWorkoutCompleteForDay(plan, todayDietDayIndex());
}

/** Earned burn — credited only after today's workout is fully complete. */
export function getTodayWorkoutBurn(plan: RecommendResponse | null | undefined): number {
  return getWorkoutBurnForDay(plan, todayDietDayIndex());
}

/** Planned burn for today's workout (whether complete or not). */
export function getTodayPlannedWorkoutBurn(plan: RecommendResponse | null | undefined): number {
  if (!plan) return 0;
  const dayIndex = todayDietDayIndex();
  const weekDay = plan.workoutWeek?.days?.[dayIndex];
  if (weekDay?.caloriesBurn) return weekDay.caloriesBurn;
  if ((plan.workout?.dayIndex ?? 0) === dayIndex) return plan.workout?.caloriesBurn ?? 0;
  return weekDay?.caloriesBurn ?? 0;
}

export function getTodayWorkoutTheme(plan: RecommendResponse | null | undefined): string {
  const dayIndex = todayDietDayIndex();
  return plan?.workoutWeek?.days?.[dayIndex]?.theme ?? plan?.workout?.theme ?? '';
}

/** Macro split shifts with workout type + user weight/goal. */
export function macroGoalsForWorkoutDay(
  calorieTarget: number,
  plan: RecommendResponse | null | undefined,
  profile?: UserProfile,
  themeOverride?: string,
): { protein: number; carbs: number; fat: number } {
  const theme = (themeOverride ?? getTodayWorkoutTheme(plan)).toLowerCase();
  const isCardio = /cardio|endurance|hiit|run|walk|cycle|swim/.test(theme);
  const isStrength = /strength|push|pull|legs|upper|lower|muscular|lift|power/.test(theme);

  let protein: number;
  let carbs: number;
  let fat: number;

  if (isCardio) {
    protein = Math.round((calorieTarget * 0.25) / 4);
    carbs = Math.round((calorieTarget * 0.5) / 4);
    fat = Math.round((calorieTarget * 0.25) / 9);
  } else if (isStrength) {
    protein = Math.round((calorieTarget * 0.35) / 4);
    carbs = Math.round((calorieTarget * 0.4) / 4);
    fat = Math.round((calorieTarget * 0.25) / 9);
  } else {
    const base = macroGoalsFromCalories(calorieTarget);
    protein = base.protein;
    carbs = base.carbs;
    fat = base.fat;
  }

  if (profile) {
    const weightKg = parseFloat(profile.weight) || 0;
    if (weightKg > 0) {
      const gPerKg = profile.goal === 'gain' ? 2.0 : profile.goal === 'lose' ? 1.8 : 1.6;
      protein = Math.max(protein, Math.round(weightKg * gPerKg));
    }
  }

  return { protein, carbs, fat };
}

/**
 * Base daily calories from user metrics only (BMR × activity ± goal).
 * Never use cached aiDietMeta — avoids stale static values like 2986 kcal.
 */
export function computeBaseCalorieTarget(
  profile: UserProfile,
  plan: RecommendResponse | null | undefined,
): number {
  const health = resolveHealthFromProfile(profile, plan?.health);
  return health.calorieTarget;
}

/**
 * Connected diet + workout budget:
 * dailyCalories = baseCalories (BMR+activity+goal) + workoutBurn
 */
export function computeDailyCalorieBudget(
  profile: UserProfile,
  plan: RecommendResponse | null | undefined,
  dayIndex = todayDietDayIndex(),
): number {
  const base = computeBaseCalorieTarget(profile, plan);
  const burn = getWorkoutBurnForDay(plan, dayIndex);
  return Math.round(base + burn);
}

/**
 * Day-aware progress engine — derives Home stats from today's diet day, meal log,
 * workout slot, and water only. Never aggregates Mon+Tue+Wed…
 */
export function deriveTodayState(
  profile: UserProfile,
  plan: RecommendResponse | null | undefined,
  aiDiet: GeneratedDiet | null | undefined,
  dailyLog: DailyLog,
  todayMealDoneIds: Set<string>,
  dayIndex = todayDietDayIndex(),
): TodayState {
  const calorieTarget = computeDailyCalorieBudget(profile, plan, dayIndex);
  const day = getDietDayAtIndex(aiDiet, dayIndex);
  const macros = day
    ? sumConsumedMacrosForDayFromIds(day, todayMealDoneIds)
    : { protein: 0, carbs: 0, fat: 0, kcal: 0 };
  const mealSlots = day
    ? countCompletedMealSlotsFromIds(day, todayMealDoneIds)
    : { completed: 0, total: 0 };
  const todayCaloriesConsumed = macros.kcal;
  const todayCaloriesRemaining = Math.max(0, calorieTarget - todayCaloriesConsumed);
  const waterIntake =
    dailyLog.date === todayDateKey() ? Math.max(0, dailyLog.waterIntake || 0) : 0;
  const theme = plan?.workoutWeek?.days?.[dayIndex]?.theme ?? plan?.workout?.theme ?? '';

  return {
    todayCaloriesConsumed,
    todayCaloriesRemaining,
    todayProteinConsumed: macros.protein,
    todayCarbsConsumed: macros.carbs,
    todayFatConsumed: macros.fat,
    todayMealsCompleted: mealSlots.completed,
    todayTotalMeals: mealSlots.total,
    todayWorkoutBurn: getWorkoutBurnForDay(plan, dayIndex),
    todayWaterIntake: waterIntake,
    calorieTarget,
    macroGoals: macroGoalsForWorkoutDay(calorieTarget, plan, profile, theme),
  };
}

function todayStateToProgress(state: TodayState): TodayProgress {
  return {
    mealsDone: state.todayMealsCompleted,
    totalMeals: state.todayTotalMeals,
    caloriesLeft: state.todayCaloriesRemaining,
    caloriesConsumed: state.todayCaloriesConsumed,
    calorieTarget: state.calorieTarget,
    workoutBurn: state.todayWorkoutBurn,
    waterIntake: state.todayWaterIntake,
    macros: {
      protein: state.todayProteinConsumed,
      carbs: state.todayCarbsConsumed,
      fat: state.todayFatConsumed,
      kcal: state.todayCaloriesConsumed,
    },
    macroGoals: state.macroGoals,
  };
}

function emptyTodayProgress(waterIntake = 0): TodayProgress {
  return {
    mealsDone: 0,
    totalMeals: 0,
    caloriesLeft: 0,
    caloriesConsumed: 0,
    calorieTarget: 0,
    workoutBurn: 0,
    waterIntake,
    macros: { protein: 0, carbs: 0, fat: 0, kcal: 0 },
    macroGoals: { protein: 0, carbs: 0, fat: 0 },
  };
}

export function computeTodayProgress(
  profile: UserProfile,
  plan: RecommendResponse | null | undefined,
  aiDiet: GeneratedDiet | null | undefined,
  dailyLog: DailyLog = emptyDailyLog(),
  todayMealDoneIds: Set<string> = new Set(),
): TodayProgress {
  if (!plan && !aiDiet) return emptyTodayProgress(dailyLog.waterIntake || 0);
  const state = deriveTodayState(profile, plan, aiDiet, dailyLog, todayMealDoneIds);
  return todayStateToProgress(state);
}
