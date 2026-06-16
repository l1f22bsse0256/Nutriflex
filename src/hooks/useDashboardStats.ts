import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { RecommendResponse } from '../services/api';
import { useUser } from '../context/UserContext';
import { useTodayProgress } from './useTodayProgress';
import { todayDietDayIndex } from '../utils/dateUtils';
import { getWorkoutWeekProgress } from '../utils/workoutWeekProgress';

export const WATER_GOAL_GLASSES = 8;

export function useDashboardStats(plan: RecommendResponse | null) {
  const { syncFromBackend, addWaterGlass, removeWaterGlass } = useUser();
  const progress = useTodayProgress();

  const [loading, setLoading] = useState(true);

  const mealProgress = useMemo(
    () => ({ completed: progress.mealsCompletedToday, total: progress.totalMealsToday }),
    [progress.mealsCompletedToday, progress.totalMealsToday],
  );

  const todayWorkoutProgress = useMemo(() => {
    const days = getWorkoutWeekProgress(plan);
    return days[todayDietDayIndex()] ?? null;
  }, [plan]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      await syncFromBackend();
    } finally {
      setLoading(false);
    }
  }, [syncFromBackend]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return {
    loading,
    workoutsToday: todayWorkoutProgress?.completed ?? 0,
    waterGlasses: progress.waterIntake,
    waterGoal: WATER_GOAL_GLASSES,
    mealProgress,
    todayWorkoutProgress,
    ...progress,
    addWaterGlass,
    removeWaterGlass,
    refresh: load,
  };
}
