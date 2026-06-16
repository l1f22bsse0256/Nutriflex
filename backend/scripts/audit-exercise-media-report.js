import { enrichExercise, enrichWorkoutPlan } from '../src/services/exerciseMediaService.js';
import { resolveExerciseMedia } from '../src/utils/exerciseMediaLookup.js';
import { DATASET_EXERCISE_NAMES } from '../src/data/exerciseMediaMaps.js';

const CORE = ['Deadlift', 'Overhead Press', 'Squat', 'Push-Up'];

console.log('=== A. enrichExercise field audit ===\n');
const report = [];
for (const name of [...DATASET_EXERCISE_NAMES, ...CORE]) {
  const ex = await enrichExercise({ name, sets: '3x10', reps: '10', id: name });
  const missing = [];
  if (!ex.imageUrl) missing.push('imageUrl');
  if (!ex.thumbnailUrl) missing.push('thumbnailUrl');
  if (!ex.videoUrl) missing.push('videoUrl');
  if (!ex.youtubeUrl) missing.push('youtubeUrl');
  if (!ex.youtubeVideoId) missing.push('youtubeVideoId');
  report.push({ name, missing, youtubeVideoId: ex.youtubeVideoId, imageUrl: ex.imageUrl });
}

const nullMedia = report.filter((r) => r.missing.length);
console.log(`Total exercises audited: ${report.length}`);
console.log(`Exercises with null media: ${nullMedia.length}`);
if (nullMedia.length) {
  for (const row of nullMedia) console.log(`  - ${row.name}: ${row.missing.join(', ')}`);
} else {
  console.log('  (none — all fields populated)');
}

console.log('\n=== E. Example output ===\n');
for (const name of CORE) {
  const ex = await enrichExercise({ name, sets: '3x10', reps: '10', id: name });
  console.log(`${name}:`);
  console.log(`  imageUrl: ${ex.imageUrl}`);
  console.log(`  thumbnailUrl: ${ex.thumbnailUrl}`);
  console.log(`  videoUrl: ${ex.videoUrl}`);
  console.log(`  youtubeUrl: ${ex.youtubeUrl}`);
  console.log(`  youtubeVideoId: ${ex.youtubeVideoId}`);
  console.log('');
}

console.log('=== Same-day uniqueness ===');
const plan = await enrichWorkoutPlan({
  workout: {
    dayIndex: 0,
    exercises: CORE.map((name, i) => ({ name, id: String(i) })),
  },
  workoutWeek: {
    days: [
      {
        day: 1,
        dayName: 'Mon',
        theme: 'Strength',
        exercises: CORE.map((name, i) => ({ name, id: String(i) })),
      },
    ],
  },
});
const imgs = plan.workout.exercises.map((e) => e.imageUrl);
const vids = plan.workout.exercises.map((e) => e.youtubeVideoId);
console.log(`Unique images: ${new Set(imgs).size}/${imgs.length}`);
console.log(`Unique videos: ${new Set(vids).size}/${vids.length}`);

console.log('\n=== Determinism (2 runs) ===');
const run1 = await enrichExercise({ name: 'Deadlift', id: '1' });
const run2 = await enrichExercise({ name: 'Deadlift', id: '1' });
console.log(`Deadlift stable: ${run1.imageUrl === run2.imageUrl && run1.youtubeVideoId === run2.youtubeVideoId}`);
