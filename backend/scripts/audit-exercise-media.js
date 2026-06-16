import { enrichExercise, enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { resolveExerciseMedia } from '../src/utils/exerciseMediaLookup.js';

const names = [
  'Deadlift',
  'Deadlifts',
  'Overhead Press',
  'Overhead presses',
  'and overhead presses',
  'Squat',
  'Squats',
  'Push-Up',
  'Push Up',
  'Bench presses',
  'or dancing.',
];

console.log('=== resolveExerciseMedia ===');
for (const n of names) {
  const m = resolveExerciseMedia(n);
  console.log(JSON.stringify({ name: n, ...m }));
}

console.log('\n=== enrichExercise ===');
for (const n of ['Deadlift', 'Overhead Press', 'Squat', 'Push-Up']) {
  const ex = await enrichExercise({ name: n, sets: '3x10', reps: '10', id: n });
  console.log(
    JSON.stringify(
      {
        name: ex.name,
        imageUrl: ex.imageUrl,
        thumbnailUrl: ex.thumbnailUrl,
        videoUrl: ex.videoUrl,
        youtubeUrl: ex.youtubeUrl,
        youtubeVideoId: ex.youtubeVideoId,
      },
      null,
      2,
    ),
  );
}

console.log('\n=== enrichWorkoutPlan same-day uniqueness ===');
const plan = await enrichWorkoutPlan({
  workout: {
    dayIndex: 0,
    exercises: [
      { name: 'Deadlift', id: '1' },
      { name: 'Overhead Press', id: '2' },
      { name: 'Squat', id: '3' },
      { name: 'Push-Up', id: '4' },
    ],
  },
  workoutWeek: {
    days: [
      {
        day: 1,
        dayName: 'Mon',
        theme: 'Strength',
        exercises: [
          { name: 'Deadlift', id: '1' },
          { name: 'Overhead Press', id: '2' },
          { name: 'Squat', id: '3' },
          { name: 'Push-Up', id: '4' },
        ],
      },
    ],
  },
});
const exs = plan.workout.exercises;
console.log(
  'exercises:',
  exs.map((e) => ({
    name: e.name,
    yt: e.youtubeVideoId,
    img: e.imageUrl,
    videoUrl: e.videoUrl,
  })),
);
console.log('unique images:', new Set(exs.map((e) => e.imageUrl)).size, '/', exs.length);
console.log('unique videos:', new Set(exs.map((e) => e.youtubeVideoId)).size, '/', exs.length);
const nulls = exs.filter((e) => !e.imageUrl || !e.youtubeVideoId || !e.youtubeUrl || !e.videoUrl);
console.log('null media:', nulls.map((e) => e.name));
