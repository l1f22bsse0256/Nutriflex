/**
 * Maps NutriFlex / dataset exercise names → wger.de exercise IDs (English).
 * wger provides per-exercise images and some video demos (CC-BY-SA).
 * @see https://wger.de/api/v2/
 */
export const WGER_EXERCISE_ID: Record<string, number> = {
  squat: 1801,
  squats: 1801,
  'barbell squat': 1801,
  'barbell full squat': 1801,
  'goblet squat': 203,
  deadlift: 184,
  deadlifts: 184,
  'romanian deadlift': 1700,
  rdl: 1700,
  'bench press': 73,
  'bench presses': 73,
  benchpress: 73,
  'overhead press': 1893,
  'overhead presses': 1893,
  'military press': 1893,
  'shoulder press': 1893,
  yoga: 1244,
  walking: 1104,
  walk: 1104,
  swimming: 961,
  swim: 961,
  lunge: 46,
  lunges: 46,
  'barbell lunge': 46,
  plank: 1307,
  'front plank': 1307,
  'pull up': 152,
  'pull ups': 152,
  pullup: 152,
  chinup: 152,
  'chin up': 152,
  row: 1698,
  rows: 1698,
  'barbell row': 1698,
  curl: 91,
  curls: 91,
  'bicep curl': 91,
  burpee: 997,
  burpees: 997,
  crunch: 167,
  crunches: 167,
  'abdominal crunch': 1933,
  kettlebell: 9,
  'kettlebell swing': 9,
  'push up': 148,
  pushup: 148,
  'jumping jack': 819,
  'mountain climber': 1160,
  jogging: 1104,
  running: 1104,
  cycling: 932,
  dancing: 1104,
  dance: 1104,
  brisk: 1104,
  'brisk walking': 1104,
};

/** Normalize ML/diary exercise names for lookup */
export function normalizeExerciseKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\bpresses\b/g, 'press')
    .replace(/\bsquats\b/g, 'squat')
    .replace(/\bdeadlifts\b/g, 'deadlift')
    .replace(/\blunges\b/g, 'lunge')
    .replace(/\brows\b/g, 'row')
    .replace(/\bcurls\b/g, 'curl')
    .replace(/\bcrunches\b/g, 'crunch')
    .replace(/\bburpees\b/g, 'burpee');
}

export function lookupWgerExerciseId(exerciseName: string): number | null {
  const key = normalizeExerciseKey(exerciseName);
  if (WGER_EXERCISE_ID[key]) return WGER_EXERCISE_ID[key];
  return null;
}
