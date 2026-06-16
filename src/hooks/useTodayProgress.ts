import { useUser } from '../context/UserContext';

/** Single source of truth — reads live todayProgress from UserContext only. */
export function useTodayProgress() {
  const { dailyLog, todayProgress } = useUser();

  return {
    dailyLog,
    todayProgress,
    caloriesConsumed: todayProgress.caloriesConsumed,
    caloriesRemaining: todayProgress.caloriesLeft,
    calorieTarget: todayProgress.calorieTarget,
    workoutBurn: todayProgress.workoutBurn,
    macros: todayProgress.macros,
    macroGoals: todayProgress.macroGoals,
    mealsCompletedToday: todayProgress.mealsDone,
    totalMealsToday: todayProgress.totalMeals,
    waterIntake: todayProgress.waterIntake ?? dailyLog.waterIntake,
  };
}
