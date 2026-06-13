import type { RecommendResponse } from '../services/api';

const SHORT: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export type DayProgress = {
  dayIndex: number;
  dayName: string;
  shortLabel: string;
  theme: string;
  completed: number;
  total: number;
  percent: number;
  fullyDone: boolean;
  exercises: { name: string; done: boolean; sets: string; reps: string }[];
};

export function getWorkoutWeekProgress(plan: RecommendResponse | null): DayProgress[] {
  const days = plan?.workoutWeek?.days;
  if (!days?.length) return [];

  return days.map((day, dayIndex) => {
    const exercises = day.exercises || [];
    const completed = exercises.filter((e) => e.done).length;
    const total = exercises.length;
    const percent = total ? Math.round((completed / total) * 100) : 0;

    return {
      dayIndex,
      dayName: day.dayName,
      shortLabel: SHORT[day.dayName] || day.dayName.slice(0, 3),
      theme: day.theme,
      completed,
      total,
      percent,
      fullyDone: total > 0 && completed === total,
      exercises: exercises.map((e) => ({
        name: e.name,
        done: !!e.done,
        sets: e.sets,
        reps: e.reps,
      })),
    };
  });
}

export function getWeekCompletionSummary(days: DayProgress[]) {
  const daysFullyDone = days.filter((d) => d.fullyDone).length;
  const totalExercises = days.reduce((s, d) => s + d.total, 0);
  const completedExercises = days.reduce((s, d) => s + d.completed, 0);
  const weekPercent = totalExercises ? Math.round((completedExercises / totalExercises) * 100) : 0;
  return { daysFullyDone, totalDays: days.length, totalExercises, completedExercises, weekPercent };
}
