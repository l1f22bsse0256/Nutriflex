/**
 * Resolve the best YouTube video ID for an exercise name / stored URL.
 * Stored enriched URLs from the backend win — name lookup is fallback only.
 */
import { EXERCISE_YOUTUBE, EXERCISE_YOUTUBE_ALTS } from '../data/exerciseYouTube';
import { extractYouTubeId } from './youtube';

function normalizeKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function cleanExerciseName(name: string) {
  return String(name || '')
    .replace(/^\.+/g, '')
    .replace(/\.$/, '')
    .replace(/^(and|or)\s+/i, '')
    .trim();
}

const CANONICAL_ALIASES: Record<string, string> = {
  squats: 'squat',
  deadlifts: 'deadlift',
  'bench presses': 'bench press',
  'overhead presses': 'overhead press',
  'and overhead presses': 'overhead press',
  rows: 'barbell row',
  curls: 'bicep curl',
  burpees: 'burpee',
  crunches: 'crunch',
  'pull ups': 'pull up',
  pullups: 'pull up',
  pushups: 'push up',
  'push ups': 'push up',
  'jumping jacks': 'jumping jack',
  'mountain climbers': 'mountain climber',
  jogs: 'jogging',
  runs: 'running',
  walks: 'walking',
  swims: 'swimming',
  dances: 'dancing',
  'or dancing': 'dancing',
  'or dancing.': 'dancing',
  cycles: 'cycling',
  'brisk walks': 'brisk walking',
};

const CATEGORY_PATTERNS: { re: RegExp; key: string }[] = [
  { re: /walk|brisk|step/i, key: 'walking' },
  { re: /run|jog|sprint|cardio/i, key: 'running' },
  { re: /swim|pool/i, key: 'swimming' },
  { re: /cycl|bike|spin/i, key: 'cycling' },
  { re: /danc/i, key: 'dancing' },
  { re: /yoga|stretch|mobility|pilates/i, key: 'yoga' },
  { re: /jump|jack/i, key: 'jumping jack' },
  { re: /burpee/i, key: 'burpee' },
  { re: /mountain|climber/i, key: 'mountain climber' },
  { re: /deadlift|rdl|romanian/i, key: 'deadlift' },
  { re: /overhead|shoulder|military/i, key: 'overhead press' },
  { re: /squat|leg press|lunge/i, key: 'squat' },
  { re: /bench|press|push up|pushup|push-up/i, key: 'bench press' },
  { re: /pull up|pullup|chin/i, key: 'pull up' },
  { re: /row|lat pulldown/i, key: 'barbell row' },
  { re: /curl|bicep/i, key: 'bicep curl' },
  { re: /plank|core|abs|crunch/i, key: 'plank' },
  { re: /kettlebell|swing/i, key: 'kettlebell swing' },
];

function resolveCanonicalKey(name: string) {
  const key = normalizeKey(name);
  return CANONICAL_ALIASES[key] || key;
}

function tokenSet(s: string) {
  return new Set(normalizeKey(s).split(/\s+/).filter((t) => t.length > 2));
}

function overlapScore(a: string, b: string) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.max(ta.size, tb.size);
}

function lookupYouTubeIdFuzzy(name: string): string | null {
  const key = normalizeKey(cleanExerciseName(name));
  if (!key) return null;

  let bestKey: string | null = null;
  let bestScore = 0;
  for (const mapKey of Object.keys(EXERCISE_YOUTUBE)) {
    const ov = overlapScore(key, mapKey);
    if (ov >= 0.55 && ov > bestScore) {
      bestScore = ov;
      bestKey = mapKey;
    }
    if (key.includes(mapKey) && mapKey.length >= 4 && mapKey.length / key.length > bestScore) {
      bestScore = mapKey.length / key.length;
      bestKey = mapKey;
    }
  }
  return bestKey ? EXERCISE_YOUTUBE[bestKey] : null;
}

function lookupExerciseCategoryYouTube(name: string): string | null {
  const text = cleanExerciseName(name).toLowerCase();
  for (const { re, key } of CATEGORY_PATTERNS) {
    if (re.test(text) && EXERCISE_YOUTUBE[key]) return EXERCISE_YOUTUBE[key];
  }
  return EXERCISE_YOUTUBE.walking ?? null;
}

/** Exact map lookup only — no substring collisions. */
export function lookupYouTubeId(exerciseName: string): string | null {
  const cleaned = cleanExerciseName(exerciseName);
  const key = normalizeKey(cleaned);
  if (!key) return null;
  if (EXERCISE_YOUTUBE[key]) return EXERCISE_YOUTUBE[key];
  const canonical = resolveCanonicalKey(cleaned);
  if (EXERCISE_YOUTUBE[canonical]) return EXERCISE_YOUTUBE[canonical];

  const fuzzy = lookupYouTubeIdFuzzy(cleaned);
  if (fuzzy) return fuzzy;

  return lookupExerciseCategoryYouTube(cleaned);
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
  videoUrl?: string | null,
): string[] {
  const fromVideo = extractYouTubeId(videoUrl);
  const primary =
    resolveExerciseYouTubeId(exerciseName, youtubeUrl ?? videoUrl, youtubeVideoId ?? fromVideo) ??
    fromVideo;
  return lookupYouTubeFallbacks(exerciseName, primary);
}
