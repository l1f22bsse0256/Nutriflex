/**
 * Resolve the best YouTube video ID for an exercise name / stored URL.
 * Stored enriched URLs from the backend win — name lookup is fallback only.
 */
import { EXERCISE_YOUTUBE, EXERCISE_YOUTUBE_ALTS } from '../data/exerciseYouTube';
import { extractYouTubeId } from './youtube';

function normalizeKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

const CANONICAL_ALIASES: Record<string, string> = {
  squats: 'squat',
  deadlifts: 'deadlift',
  'bench presses': 'bench press',
  'overhead presses': 'overhead press',
  lunges: 'lunge',
  pushups: 'push up',
  'push ups': 'push up',
  'jumping jacks': 'jumping jack',
  'mountain climbers': 'mountain climber',
  jogs: 'jogging',
  runs: 'running',
  walks: 'walking',
  swims: 'swimming',
  dances: 'dancing',
  cycles: 'cycling',
  'brisk walks': 'brisk walking',
};

function resolveCanonicalKey(name: string) {
  const key = normalizeKey(name);
  return CANONICAL_ALIASES[key] || key;
}

/** Exact map lookup only — no substring collisions. */
export function lookupYouTubeId(exerciseName: string): string | null {
  const key = normalizeKey(exerciseName);
  if (!key) return null;
  if (EXERCISE_YOUTUBE[key]) return EXERCISE_YOUTUBE[key];
  const canonical = resolveCanonicalKey(exerciseName);
  if (EXERCISE_YOUTUBE[canonical]) return EXERCISE_YOUTUBE[canonical];
  return null;
}

export function lookupYouTubeFallbacks(exerciseName: string, primaryId?: string | null): string[] {
  const ids: string[] = [];
  const add = (id?: string | null) => {
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id) && !ids.includes(id)) ids.push(id);
  };

  add(primaryId);
  add(lookupYouTubeId(exerciseName));

  const canonical = resolveCanonicalKey(exerciseName);
  if (EXERCISE_YOUTUBE_ALTS[canonical]) {
    for (const id of EXERCISE_YOUTUBE_ALTS[canonical]) add(id);
  }

  if (primaryId && EXERCISE_YOUTUBE_ALTS[primaryId]) {
    for (const id of EXERCISE_YOUTUBE_ALTS[primaryId]) add(id);
  }

  return ids;
}

export function resolveExerciseYouTubeId(
  exerciseName: string,
  youtubeUrl?: string | null,
  youtubeVideoId?: string | null,
): string | null {
  const fromStoredId =
    youtubeVideoId && /^[a-zA-Z0-9_-]{11}$/.test(youtubeVideoId) ? youtubeVideoId : null;
  if (fromStoredId) return fromStoredId;

  const fromUrl = extractYouTubeId(youtubeUrl);
  if (fromUrl) return fromUrl;

  return lookupYouTubeId(exerciseName);
}

export function resolveExerciseYouTubeIds(
  exerciseName: string,
  youtubeUrl?: string | null,
  youtubeVideoId?: string | null,
): string[] {
  const primary = resolveExerciseYouTubeId(exerciseName, youtubeUrl, youtubeVideoId);
  return lookupYouTubeFallbacks(exerciseName, primary);
}
