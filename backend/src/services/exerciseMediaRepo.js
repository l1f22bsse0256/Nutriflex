import { getDb, isMongoConnected } from './mongo.js';

function exerciseMediaCol() {
  if (!isMongoConnected()) return null;
  return getDb().collection('exercise_media');
}

function workoutsCol() {
  if (!isMongoConnected()) return null;
  return getDb().collection('workouts');
}

export async function getCachedExerciseMedia(nameKey) {
  const col = exerciseMediaCol();
  if (!col) return null;
  return col.findOne({ nameKey });
}

export async function saveCachedExerciseMedia(nameKey, doc) {
  const col = exerciseMediaCol();
  if (!col) return null;
  await col.updateOne(
    { nameKey },
    {
      $set: {
        ...doc,
        nameKey,
        exerciseName: doc.exerciseName || doc.name || nameKey,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true },
  );
  return doc;
}

export async function listCachedExerciseMedia(limit = 500) {
  const col = exerciseMediaCol();
  if (!col) return [];
  return col.find({}).limit(limit).toArray();
}

/** Persist enriched workout plan for logged-in users */
export async function saveEnrichedWorkout(userId, plan, meta = {}) {
  if (!userId || !plan) return null;
  const col = workoutsCol();
  if (!col) return null;
  await col.updateOne(
    { userId },
    {
      $set: {
        userId,
        plan,
        meta,
        updatedAt: new Date().toISOString(),
      },
    },
    { upsert: true },
  );
  return plan;
}
