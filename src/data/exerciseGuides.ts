import { LOCAL_VIDEOS, type VideoSource } from './exerciseVideos';

export type ExerciseGuide = {
  videoSource: VideoSource;
  title: string;
  cues: string[];
  muscles: string;
};

type VideoKey = keyof typeof LOCAL_VIDEOS;

function guide(
  partial: Omit<ExerciseGuide, 'videoSource'>,
  videoKey: VideoKey,
): ExerciseGuide {
  return { ...partial, videoSource: LOCAL_VIDEOS[videoKey] };
}

const GUIDES: { keywords: string[]; build: (name: string) => ExerciseGuide }[] = [
  {
    keywords: ['squat', 'goblet', 'lunge', 'leg', 'hamstring'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Quads · Glutes · Core',
          cues: [
            'Feet shoulder-width, toes slightly out',
            'Brace core, chest up',
            'Sit hips back to parallel, knees track toes',
            'Drive through heels to stand',
          ],
        },
        'squat',
      ),
  },
  {
    keywords: ['bench', 'press', 'chest', 'push', 'shoulder', 'overhead', 'military'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Chest · Shoulders · Triceps',
          cues: [
            'Stable base, core tight',
            'Control the lowering phase',
            'Full range without pain',
            'Exhale on exertion',
          ],
        },
        'push',
      ),
  },
  {
    keywords: ['deadlift', 'hinge', 'row', 'pull', 'lat', 'chin', 'curl', 'bicep'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Back · Posterior chain',
          cues: [
            'Flat back, hinge from hips',
            'Pull with elbows toward hips',
            'Squeeze shoulder blades',
            'Lower with control',
          ],
        },
        'pull',
      ),
  },
  {
    keywords: ['run', 'jog', 'treadmill', 'cardio', 'walk', 'bike', 'cycle'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Cardio',
          cues: [
            'Tall posture, relaxed shoulders',
            'Steady breathing rhythm',
            'Land softly through mid-foot',
            'Maintain sustainable pace',
          ],
        },
        'cardio',
      ),
  },
  {
    keywords: ['jumping jack', 'burpee', 'mountain climber', 'hiit'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Full body · Cardio',
          cues: [
            'Land softly and stay light on your feet',
            'Keep core tight on every rep',
            'Move with rhythm — don’t rush form',
            'Breathe steadily through the set',
          ],
        },
        'cardio',
      ),
  },
  {
    keywords: ['plank', 'core', 'stretch', 'yoga', 'flex'],
    build: (name) =>
      guide(
        {
          title: name,
          muscles: 'Core · Stability',
          cues: [
            'Neutral spine, breathe steadily',
            'Engage glutes and abs',
            'Hold without sagging hips',
            'Quality over duration',
          ],
        },
        'core',
      ),
  },
];

const DEFAULT = guide(
  {
    title: 'Exercise demonstration',
    muscles: 'Full body',
    cues: [
      'Watch the in-app demo and copy the movement',
      'Keep core braced throughout',
      'Use a weight you control for all reps',
      'Rest 60–90s between sets',
    ],
  },
  'default',
);

export function getExerciseGuide(exerciseName: string): ExerciseGuide {
  const n = exerciseName.toLowerCase();
  for (const { keywords, build } of GUIDES) {
    if (keywords.some((k) => n.includes(k))) return build(exerciseName);
  }
  return { ...DEFAULT, title: exerciseName };
}
