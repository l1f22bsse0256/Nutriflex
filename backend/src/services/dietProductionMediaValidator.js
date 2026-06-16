/**
 * Production QA for 7-day diet plans — validates API payload matches verified library
 * and what the NutriFlex UI would render (MealDishCard / RecipeModal).
 */
import {
  findVerifiedDishByName,
  lookupVerifiedDishMedia,
  expectedImageForDish,
} from '../data/verifiedDishLibrary.js';

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] || null;
}

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Mirrors src/utils/mealMediaHelpers.ts (production v12 rules). */
export function simulateFrontendMealRender(item) {
  const mediaMissing = Boolean(item.mediaMissing);
  const isVerifiedLibrary =
    item.source === 'verified-library' &&
    Boolean(item.verifiedDishId) &&
    !mediaMissing;

  let imageUri = null;
  if (!mediaMissing) {
    if (isVerifiedLibrary && item.imageUrl) {
      imageUri = item.imageUrl;
    } else if (item.imageUrl) {
      imageUri = item.imageUrl;
    }
  }

  const youtubeVideoId =
    item.youtubeVideoId || extractYoutubeId(item.youtubeUrl || item.recipeVideoUrl);
  const hasVerifiedVideo = !mediaMissing && Boolean(youtubeVideoId);
  const instructions = Array.isArray(item.instructions)
    ? item.instructions.filter(Boolean)
    : Array.isArray(item.recipeSteps)
      ? item.recipeSteps.filter(Boolean)
      : [];

  const youtubeSearchUrl = item.youtubeSearchUrl || null;

  return {
    displayName: String(item.name || item.food || '').trim(),
    canonicalName: item.canonicalName || String(item.name || item.food || '').trim(),
    imageUri,
    youtubeVideoId,
    youtubeUrl: item.youtubeUrl || null,
    hasVerifiedVideo,
    instructions,
    mediaMissing,
    isVerifiedLibrary,
    showsPlaceholder: mediaMissing || !imageUri,
    showsVideoButton: hasVerifiedVideo,
    showsSearchFallback: !hasVerifiedVideo && Boolean(youtubeSearchUrl),
  };
}

function lookupExpectedMedia(food, countryCode, budget) {
  const dish = findVerifiedDishByName(food, countryCode, budget);
  if (!dish) return { dish: null, media: null };
  return { dish, media: lookupVerifiedDishMedia(dish) };
}

function validateMealItem(item, ctx) {
  const { countryCode, budget, day, mealSlot } = ctx;
  const food = String(item.food || item.name || '').trim();
  const ui = simulateFrontendMealRender(item);
  const { dish: expectedDish, media: expectedMedia } = lookupExpectedMedia(food, countryCode, budget);
  const failures = [];

  if (!food) failures.push('empty_dish_name');
  if (item.mediaMissing) failures.push('media_missing_flag');
  if (!ui.imageUri) failures.push('ui_image_missing');
  if (!ui.youtubeVideoId) failures.push('ui_video_missing');
  if (!ui.instructions.length) failures.push('ui_instructions_missing');
  if (String(item.imageUrl || '').includes('picsum.photos')) failures.push('picsum_image');
  if (item.source !== 'verified-library') failures.push('non_library_source');
  if (!item.verifiedDishId) failures.push('missing_verified_dish_id');
  if (item.matchType !== 'exact') failures.push('non_exact_match');

  if (expectedDish && expectedMedia) {
    const allowedYts = new Set([
      expectedDish.youtubeVideoId,
      ...(expectedDish.youtubeCandidates || []),
    ]);
    const expectedImg = expectedImageForDish(expectedDish, item.youtubeVideoId || expectedDish.youtubeVideoId);
    if (!allowedYts.has(item.youtubeVideoId)) failures.push('youtube_id_mismatch');
    if (item.imageUrl !== expectedImg) failures.push('image_url_mismatch');
    if (normalizeKey(item.matchedDish) !== normalizeKey(expectedDish.canonicalName)) {
      failures.push('matched_dish_mismatch');
    }
    if (normalizeKey(food) !== normalizeKey(expectedDish.canonicalName)) {
      failures.push('canonical_name_mismatch');
    }
    if (item.verifiedDishId !== expectedDish.id) failures.push('verified_dish_id_mismatch');
  } else {
    failures.push('dish_not_in_library');
  }

  const exactMediaMatch =
    expectedMedia &&
    (expectedDish.youtubeCandidates || [expectedDish.youtubeVideoId]).includes(item.youtubeVideoId) &&
    item.imageUrl === expectedImageForDish(expectedDish, item.youtubeVideoId) &&
    item.verifiedDishId === expectedDish.id &&
    !item.mediaMissing;

  return {
    day,
    mealSlot,
    food,
    canonicalName: expectedDish?.canonicalName || food,
    verifiedDishId: item.verifiedDishId || null,
    expectedDishId: expectedDish?.id || null,
    imageUrl: item.imageUrl || null,
    youtubeVideoId: item.youtubeVideoId || null,
    ui,
    exactMediaMatch: Boolean(exactMediaMatch),
    correctImage: Boolean(ui.imageUri && item.imageUrl === expectedImageForDish(expectedDish, item.youtubeVideoId)),
    correctVideo: Boolean(
      ui.youtubeVideoId &&
        expectedDish &&
        (expectedDish.youtubeCandidates || [expectedDish.youtubeVideoId]).includes(item.youtubeVideoId),
    ),
    failures,
    pass: failures.length === 0,
  };
}

/**
 * Validate a full enriched weekly diet plan.
 * @returns {{ pass: boolean, summary: object, meals: object[], duplicateMedia: object[] }}
 */
export function validateProductionDietPlan(diet, profile = {}) {
  const countryCode = profile.countryCode || diet.countryCode || 'PK';
  const budget = profile.dietBudget || 'medium';
  const meals = [];
  const mediaByKey = new Map();

  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        const result = validateMealItem(item, {
          countryCode,
          budget,
          day: day.day,
          mealSlot: meal.name,
        });
        meals.push(result);

        const key = `${item.imageUrl || ''}|${item.youtubeVideoId || ''}`;
        if (key !== '|' && result.pass) {
          const list = mediaByKey.get(key) || [];
          list.push({ food: result.food, verifiedDishId: item.verifiedDishId, day: day.day, mealSlot: meal.name });
          mediaByKey.set(key, list);
        }
      }
    }
  }

  const duplicateMedia = [];
  for (const [key, entries] of mediaByKey.entries()) {
    const uniqueDishes = new Set(entries.map((e) => normalizeKey(e.food)));
    const uniqueIds = new Set(entries.map((e) => e.verifiedDishId));
    if (uniqueDishes.size > 1 && uniqueIds.size > 1) {
      duplicateMedia.push({ mediaKey: key, entries });
    }
  }

  const totalMeals = meals.length;
  const mealsWithCorrectImage = meals.filter((m) => m.correctImage).length;
  const mealsWithCorrectVideo = meals.filter((m) => m.correctVideo).length;
  const mealsWithExactMediaMatch = meals.filter((m) => m.exactMediaMatch).length;
  const missingMediaCount = meals.filter((m) => m.failures.includes('ui_image_missing') || m.failures.includes('ui_video_missing') || m.failures.includes('media_missing_flag')).length;
  const duplicateMediaCount = duplicateMedia.length;
  const failedMeals = meals.filter((m) => !m.pass || duplicateMedia.some((d) => d.entries.some((e) => normalizeKey(e.food) === normalizeKey(m.food))));

  const pass =
    totalMeals > 0 &&
    missingMediaCount === 0 &&
    duplicateMediaCount === 0 &&
    mealsWithExactMediaMatch === totalMeals &&
    failedMeals.length === 0;

  return {
    pass,
    countryCode,
    budget,
    summary: {
      totalMeals,
      mealsWithCorrectImage,
      mealsWithCorrectVideo,
      mealsWithExactMediaMatch,
      duplicateMediaCount,
      missingMediaCount,
      failedMealCount: meals.filter((m) => !m.pass).length,
      uiPlaceholderCount: meals.filter((m) => m.ui.showsPlaceholder).length,
      uiSearchFallbackCount: meals.filter((m) => m.ui.showsSearchFallback).length,
    },
    duplicateMedia,
    failedMeals: meals.filter((m) => !m.pass).map((m) => ({
      day: m.day,
      mealSlot: m.mealSlot,
      food: m.food,
      failures: m.failures,
    })),
    meals,
  };
}

export function aggregateValidationResults(results) {
  const allMeals = results.flatMap((r) => r.meals || []);
  const totalMeals = allMeals.length;
  const mealsWithCorrectImage = allMeals.filter((m) => m.correctImage).length;
  const mealsWithCorrectVideo = allMeals.filter((m) => m.correctVideo).length;
  const mealsWithExactMediaMatch = allMeals.filter((m) => m.exactMediaMatch).length;
  const missingMediaCount = allMeals.filter(
    (m) =>
      m.failures.includes('ui_image_missing') ||
      m.failures.includes('ui_video_missing') ||
      m.failures.includes('media_missing_flag'),
  ).length;
  const duplicateMediaCount = results.reduce((n, r) => n + (r.summary?.duplicateMediaCount || 0), 0);
  const pass = results.every((r) => r.pass) && missingMediaCount === 0;

  return {
    pass,
    totalMeals,
    mealsWithCorrectImage,
    mealsWithCorrectVideo,
    mealsWithExactMediaMatch,
    duplicateMediaCount,
    missingMediaCount,
    scenarios: results.map((r) => ({
      countryCode: r.countryCode,
      budget: r.budget,
      pass: r.pass,
      ...r.summary,
    })),
  };
}
