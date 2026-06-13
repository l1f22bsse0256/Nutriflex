import { getExerciseGuide } from '../data/exerciseGuides';

/** Specific motion id — each exercise maps to a unique pose + animation. */
export type DummyMotion =
  | 'squat'
  | 'deadlift'
  | 'bench'
  | 'overhead'
  | 'lunge'
  | 'pushup'
  | 'pullup'
  | 'row'
  | 'curl'
  | 'walking'
  | 'running'
  | 'jogging'
  | 'cycling'
  | 'swimming'
  | 'dancing'
  | 'yoga'
  | 'plank'
  | 'jack'
  | 'burpee'
  | 'climber'
  | 'default';

const EXACT_MOTION: Record<string, DummyMotion> = {
  squats: 'squat',
  squat: 'squat',
  deadlifts: 'deadlift',
  deadlift: 'deadlift',
  'bench presses': 'bench',
  'bench press': 'bench',
  'overhead presses': 'overhead',
  'overhead press': 'overhead',
  lunges: 'lunge',
  lunge: 'lunge',
  walking: 'walking',
  walk: 'walking',
  'brisk walking': 'walking',
  running: 'running',
  run: 'running',
  jogging: 'jogging',
  jog: 'jogging',
  cycling: 'cycling',
  cycle: 'cycling',
  bike: 'cycling',
  swimming: 'swimming',
  swim: 'swimming',
  dancing: 'dancing',
  dance: 'dancing',
  yoga: 'yoga',
  plank: 'plank',
  'push up': 'pushup',
  pushup: 'pushup',
  'pull up': 'pullup',
  pullup: 'pullup',
  row: 'row',
  rows: 'row',
  curl: 'curl',
  curls: 'curl',
  'bicep curl': 'curl',
  burpees: 'burpee',
  burpee: 'burpee',
  'jumping jacks': 'jack',
  'jumping jack': 'jack',
  'mountain climbers': 'climber',
  'mountain climber': 'climber',
};

export function normalizeExerciseKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function resolveDummyMotion(exerciseName: string): DummyMotion {
  const key = normalizeExerciseKey(exerciseName);
  if (EXACT_MOTION[key]) return EXACT_MOTION[key];

  const n = key;
  if (/jumping jack/.test(n)) return 'jack';
  if (/burpee/.test(n)) return 'burpee';
  if (/mountain climber/.test(n)) return 'climber';
  if (/deadlift|rdl|romanian/.test(n)) return 'deadlift';
  if (/bench/.test(n)) return 'bench';
  if (/overhead|military|shoulder press/.test(n)) return 'overhead';
  if (/push up|pushup|dip/.test(n)) return 'pushup';
  if (/pull up|chin up|pullup/.test(n)) return 'pullup';
  if (/row|lat pull/.test(n)) return 'row';
  if (/curl|bicep/.test(n)) return 'curl';
  if (/lunge|split squat/.test(n)) return 'lunge';
  if (/squat|leg press|glute/.test(n)) return 'squat';
  if (/swim/.test(n)) return 'swimming';
  if (/cycl|bike/.test(n)) return 'cycling';
  if (/danc/.test(n)) return 'dancing';
  if (/yoga|stretch|mobility/.test(n)) return 'yoga';
  if (/walk|brisk/.test(n)) return 'walking';
  if (/jog/.test(n)) return 'jogging';
  if (/run/.test(n)) return 'running';
  if (/plank|crunch|core|ab/.test(n)) return 'plank';
  if (/press|push|fly|chest/.test(n)) return 'bench';
  if (/cardio/.test(n)) return 'jogging';
  return 'default';
}

export function resolveCoachCues(exerciseName: string, instructions?: string[]): string[] {
  if (instructions?.length) return instructions;
  return getExerciseGuide(exerciseName).cues;
}

export const MOTION_LABELS: Record<DummyMotion, string> = {
  squat: 'Squat down · drive up',
  deadlift: 'Hinge · lift with back flat',
  bench: 'Lower bar · press up',
  overhead: 'Press overhead · lock soft',
  lunge: 'Step · drop knee · stand',
  pushup: 'Body straight · push floor away',
  pullup: 'Pull chest to bar',
  row: 'Pull elbows to hips',
  curl: 'Curl · squeeze biceps',
  walking: 'Heel to toe · tall posture',
  running: 'Light feet · pump arms',
  jogging: 'Steady pace · breathe',
  cycling: 'Circular legs · core tight',
  swimming: 'Long strokes · breathe side',
  dancing: 'Rhythm · soft landings',
  yoga: 'Slow breath · hold pose',
  plank: 'Straight line · squeeze core',
  jack: 'Jump feet wide · arms up',
  burpee: 'Drop · plank · jump up',
  climber: 'Drive knees · fast feet',
  default: 'Controlled reps · full range',
};

/** Unique accent per motion so cards look different at a glance. */
export const MOTION_COLORS: Record<DummyMotion, string> = {
  squat: '#43A047',
  deadlift: '#5D4037',
  bench: '#0288D1',
  overhead: '#7B1FA2',
  lunge: '#00897B',
  pushup: '#E65100',
  pullup: '#1565C0',
  row: '#4527A0',
  curl: '#AD1457',
  walking: '#2E7D32',
  running: '#D84315',
  jogging: '#F57C00',
  cycling: '#0277BD',
  swimming: '#00ACC1',
  dancing: '#C2185B',
  yoga: '#6A1B9A',
  plank: '#558B2F',
  jack: '#EF6C00',
  burpee: '#C62828',
  climber: '#00695C',
  default: '#546E7A',
};

export function motionColor(motion: DummyMotion, exerciseName: string) {
  const base = MOTION_COLORS[motion];
  const key = normalizeExerciseKey(exerciseName);
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h + key.charCodeAt(i) * (i + 3)) % 40;
  return base;
}
