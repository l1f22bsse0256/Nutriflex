import type { RecommendResponse } from '../services/api';
import { isGenericExerciseImage } from './exerciseMediaHelpers';

/** Legacy wger direct MP4 links — not YouTube embeds. */
function isLegacyWgerVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /wger\.de|\/videos\/\d+\//i.test(url);
}

/** True when exercises lack real per-exercise media from the enrichment pipeline. */
export function isWorkoutPlanMediaStale(plan: RecommendResponse | null | undefined): boolean {
  if (!plan?.workout?.exercises?.length) return true;
  return plan.workout.exercises.some(
    (ex) =>
      isGenericExerciseImage(ex.imageUrl) ||
      isGenericExerciseImage(ex.thumbnailUrl) ||
      ex.imageUrl?.includes('picsum.photos') ||
      ex.thumbnailUrl?.includes('picsum.photos') ||
      isLegacyWgerVideoUrl(ex.videoUrl) ||
      !ex.youtubeVideoId ||
      !ex.youtubeUrl ||
      !ex.instructions?.length,
  );
}

/** Keep completion progress when refreshing enriched media. */
export function mergeWorkoutProgress(
  previous: RecommendResponse | null,
  fresh: RecommendResponse,
): RecommendResponse {
  if (!previous?.workoutWeek?.days?.length || !fresh.workoutWeek?.days?.length) {
    return fresh;
  }

  const doneMap = new Map<string, boolean>();
  for (const day of previous.workoutWeek.days) {
    for (const ex of day.exercises) {
      doneMap.set(`${day.day}::${ex.name.toLowerCase()}`, ex.done);
    }
  }

  const days = fresh.workoutWeek.days.map((day) => ({
    ...day,
    exercises: day.exercises.map((ex) => ({
      ...ex,
      done: doneMap.get(`${day.day}::${ex.name.toLowerCase()}`) ?? ex.done,
    })),
  }));

  const dayIndex = previous.workout.dayIndex ?? fresh.workout.dayIndex ?? 0;
  const active = days[Math.min(dayIndex, days.length - 1)];

  return {
    ...fresh,
    workoutWeek: { ...fresh.workoutWeek, days },
    workout: {
      ...fresh.workout,
      dayIndex,
      dayName: active.dayName,
      theme: active.theme,
      subtitle: active.subtitle,
      durationMin: active.durationMin,
      caloriesBurn: active.caloriesBurn,
      difficulty: active.difficulty,
      equipment: active.equipment,
      exercises: active.exercises,
      rawExercises: active.rawExercises || fresh.workout.rawExercises,
    },
  };
}
