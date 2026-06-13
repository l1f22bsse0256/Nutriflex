import { getDb } from './mongo.js';
import { flattenDietMeals } from './mealEnrichmentService.js';
import { updateUser } from './usersRepo.js';

function dietsCol() {
  return getDb().collection('diets');
}

/** Persist enriched 7-day diet + flattened meal rows for auditing */
export async function saveEnrichedDiet(userId, cacheKey, diet, meta = {}) {
  if (!userId || !diet) return null;

  const meals = flattenDietMeals(diet);
  const doc = {
    userId,
    cacheKey,
    diet,
    meals,
    meta,
    updatedAt: new Date().toISOString(),
  };

  await dietsCol().updateOne({ userId, cacheKey }, { $set: doc }, { upsert: true });

  await updateUser(userId, {
    aiDiet: diet,
    aiDietMeta: {
      ...meta,
      cacheKey,
      savedAt: doc.updatedAt,
      mealCount: meals.length,
    },
  });

  return doc;
}

export async function findDietByUserAndKey(userId, cacheKey) {
  return dietsCol().findOne({ userId, cacheKey });
}

export async function findLatestDietForUser(userId) {
  return dietsCol().findOne({ userId }, { sort: { updatedAt: -1 } });
}
