import { getExerciseGuide } from '../data/exerciseGuides';
import { lookupYouTubeId } from '../utils/exerciseYouTubeLookup';
import type { VideoSource } from '../data/exerciseVideos';
import { lookupWgerExerciseId } from '../data/exerciseWgerMap';
import type { RecommendResponse, WorkoutExercise } from './api';

const WGER_API = 'https://wger.de/api/v2';

export type ExerciseMedia =
  | { kind: 'video'; uri: string; title: string; source: 'wger' | 'remote' }
  | { kind: 'youtube'; videoId: string; title: string; source: 'youtube' }
  | { kind: 'bundled'; videoSource: VideoSource; title: string; source: 'bundled' };

type WgerExerciseInfo = {
  translations: { language: number; name: string }[];
  videos: { video: string; is_main: boolean }[];
};

const infoCache = new Map<number, WgerExerciseInfo>();
const searchCache = new Map<string, ExerciseMedia>();

function normalizeKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

async function fetchWgerInfo(exerciseId: number): Promise<WgerExerciseInfo | null> {
  if (infoCache.has(exerciseId)) return infoCache.get(exerciseId)!;
  try {
    const res = await fetch(`${WGER_API}/exerciseinfo/${exerciseId}/`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as WgerExerciseInfo;
    infoCache.set(exerciseId, data);
    return data;
  } catch {
    return null;
  }
}

function pickVideo(info: WgerExerciseInfo): string | null {
  const list = info.videos ?? [];
  if (!list.length) return null;
  const main = list.find((v) => v.is_main) ?? list[0];
  return main.video ?? null;
}

/** Client-side media lookup with in-memory cache (reuses data for repeated exercises). */
export async function searchExercise(exerciseName: string): Promise<ExerciseMedia> {
  const key = normalizeKey(exerciseName);
  const cached = searchCache.get(key);
  if (cached) return cached;

  const guide = getExerciseGuide(exerciseName);
  const wgerId = lookupWgerExerciseId(exerciseName);

  if (wgerId) {
    const info = await fetchWgerInfo(wgerId);
    if (info) {
      const title = info.translations.find((t) => t.language === 2)?.name ?? exerciseName;
      const videoUri = pickVideo(info);
      if (videoUri) {
        const media: ExerciseMedia = { kind: 'video', uri: videoUri, title, source: 'wger' };
        searchCache.set(key, media);
        return media;
      }
    }
  }

  const yt = lookupYouTubeId(exerciseName);
  if (yt) {
    const media: ExerciseMedia = { kind: 'youtube', videoId: yt, title: exerciseName, source: 'youtube' };
    searchCache.set(key, media);
    return media;
  }

  const media: ExerciseMedia = {
    kind: 'bundled',
    videoSource: guide.videoSource,
    title: guide.title,
    source: 'bundled',
  };
  searchCache.set(key, media);
  return media;
}

/** Merge backend-enriched fields onto an exercise (client passthrough + cache warm). */
export function enrichExercise(exercise: WorkoutExercise): WorkoutExercise {
  const key = normalizeKey(exercise.name);
  if (exercise.youtubeUrl) {
    const id = exercise.youtubeUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1];
    if (id) {
      searchCache.set(key, { kind: 'youtube', videoId: id, title: exercise.name, source: 'youtube' });
    }
  } else if (exercise.videoUrl) {
    searchCache.set(key, {
      kind: 'video',
      uri: exercise.videoUrl,
      title: exercise.name,
      source: 'wger',
    });
  }
  return exercise;
}

/** Warm client cache from an already-enriched plan returned by the API. */
export function enrichWorkoutPlan(plan: RecommendResponse): RecommendResponse {
  for (const day of plan.workoutWeek?.days ?? []) {
    for (const ex of day.exercises ?? []) enrichExercise(ex);
  }
  for (const ex of plan.workout?.exercises ?? []) enrichExercise(ex);
  return plan;
}

/** @deprecated Use searchExercise — kept for ExerciseDemo compatibility */
export async function resolveExerciseMedia(exerciseName: string): Promise<ExerciseMedia> {
  return searchExercise(exerciseName);
}
