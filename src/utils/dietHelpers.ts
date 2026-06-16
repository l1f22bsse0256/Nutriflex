import type { DietDay, DietFoodItem, DietMeal, GeneratedDiet } from '../services/api';
import { MEAL_ENRICHMENT_VERSION } from './mealMediaHelpers';
import { buildYouTubeSearchUrl, toYouTubeEmbedUrl } from './youtube';

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function inferRecipeSteps(food: string, countryName = 'local'): string[] {
  const n = food.toLowerCase();
  if (/egg|omelette|porridge|oats|poha|upma|paratha|roti|toast|breakfast|smoothie/.test(n)) {
    return [
      `Prep fresh ingredients for ${food}.`,
      'Cook on medium heat until fully heated through.',
      `Serve warm as your ${countryName} breakfast.`,
    ];
  }
  if (/chicken|fish|meat|kebab|karahi|tikka|grill|lamb|beef|curry|biryani/.test(n)) {
    return [
      `Season ${food} with salt, pepper, and spices.`,
      'Cook until protein is fully done.',
      'Rest briefly, then serve with your planned sides.',
    ];
  }
  return [
    `Gather ingredients for ${food}.`,
    'Cook with moderate oil and controlled portions.',
    'Plate according to your NutriFlex calorie target.',
  ];
}

function normalizeFoodItem(raw: Record<string, unknown>): DietFoodItem | null {
  const food = String(raw.food ?? raw.name ?? raw.dish ?? raw.title ?? '').trim();
  if (!food) return null;

  const source = (raw.source as string) || (raw.enrichmentSource as string) || undefined;
  const youtubeUrl =
    (raw.youtubeUrl as string | null | undefined) ??
    (raw.recipeVideoUrl as string | null | undefined) ??
    null;
  const youtubeSearchUrl =
    (raw.youtubeSearchUrl as string | null | undefined) ??
    buildYouTubeSearchUrl(
      `${food} recipe${raw.countryName ? ` ${String(raw.countryName)}` : ''}`,
    );

  let instructions = Array.isArray(raw.instructions)
    ? (raw.instructions as string[]).filter(Boolean)
    : Array.isArray(raw.recipeSteps)
      ? (raw.recipeSteps as string[]).filter(Boolean)
      : [];

  if (!instructions.length && !raw.verifiedDishId) {
    instructions = inferRecipeSteps(food, (raw.countryName as string) || 'local');
  }

  let imageUrl =
    (raw.imageUrl as string | null | undefined) ||
    (raw.image as string | null | undefined) ||
    null;

  const youtubeVideoId = (raw.youtubeVideoId as string) || null;
  const recipeEmbedUrl =
    (raw.recipeEmbedUrl as string) ||
    toYouTubeEmbedUrl(youtubeUrl) ||
    toYouTubeEmbedUrl(youtubeVideoId) ||
    null;

  return {
    food,
    name: String(raw.name ?? food),
    kcal: Number(raw.kcal ?? raw.calories ?? 0),
    calories: Number(raw.calories ?? raw.kcal ?? 0),
    protein: Number(raw.protein ?? 0),
    carbs: Number(raw.carbs ?? 0),
    fat: Number(raw.fat ?? raw.fats ?? 0),
    fats: Number(raw.fats ?? raw.fat ?? 0),
    imageUrl,
    youtubeUrl,
    youtubeSearchUrl,
    instructions,
    recipeSteps: instructions,
    recipeVideoUrl: youtubeUrl,
    recipeWatchUrl: youtubeUrl || youtubeSearchUrl,
    recipeEmbedUrl,
    mealArea: (raw.mealArea as string) || null,
    mealCategory: (raw.mealCategory as string) || null,
    matchedDish: (raw.matchedDish as string) || null,
    matchType: (raw.matchType as DietFoodItem['matchType']) || null,
    source: source as DietFoodItem['source'],
    enrichmentSource: (raw.enrichmentSource as string) || source,
    countryCode: (raw.countryCode as string) || undefined,
    countryName: (raw.countryName as string) || undefined,
    mediaMatched: Boolean(raw.mediaMatched),
    mediaMissing: Boolean(raw.mediaMissing),
    verified: raw.verified !== false && !raw.mediaMissing,
    verifiedDishId: (raw.verifiedDishId as string) || null,
    canonicalName: (raw.canonicalName as string) || null,
    youtubeVideoId,
    imageFallback: Boolean(raw.imageFallback),
    enrichmentVersion: Number(raw.enrichmentVersion ?? 0) || undefined,
    itemId: (raw.itemId as string) || undefined,
    done: Boolean(raw.done),
    eatenAt: (raw.eatenAt as string) || undefined,
  };
}

function normalizeMeals(meals: DietMeal[] | undefined): DietMeal[] {
  if (!Array.isArray(meals)) return [];
  return meals.map((meal) => ({
    name: String(meal?.name || 'Meal'),
    items: (meal?.items || [])
      .map((item) => normalizeFoodItem(item as unknown as Record<string, unknown>))
      .filter((item): item is DietFoodItem => item !== null),
  }));
}

/** Ensure enriched dish fields are present without overwriting verified API data */
export function normalizeGeneratedDiet(diet: GeneratedDiet | null | undefined): GeneratedDiet | null {
  if (!diet) return null;
  if (diet.days?.length) {
    return {
      ...diet,
      days: diet.days.map((day) => ({
        ...day,
        meals: normalizeMeals(day.meals),
      })),
    };
  }
  if (diet.meals?.length) {
    return { ...diet, meals: normalizeMeals(diet.meals) };
  }
  return diet;
}

export function getDietDays(diet: GeneratedDiet | null | undefined): DietDay[] {
  const normalized = normalizeGeneratedDiet(diet);
  if (!normalized) return [];
  if (normalized.days?.length) return normalized.days;
  if (normalized.meals?.length) {
    return [{ day: 1, dayName: 'Monday', theme: 'Today', meals: normalized.meals, totalKcal: normalized.totalKcal }];
  }
  return [];
}

export function sumDayMacros(day: DietDay) {
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let kcal = 0;
  for (const meal of day.meals) {
    for (const item of meal.items) {
      protein += item.protein;
      carbs += item.carbs;
      fat += item.fat;
      kcal += item.kcal;
    }
  }
  return { protein, carbs, fat, kcal };
}

/** Scale one day's meals so item kcal sum equals target (dynamic per user metrics). */
export function scaleDietDayToTarget(day: DietDay, targetKcal: number): DietDay {
  const current = sumDayMacros(day).kcal;
  if (!current || !targetKcal || Math.abs(current - targetKcal) < 5) {
    return { ...day, totalKcal: targetKcal || current };
  }
  const ratio = targetKcal / current;
  const meals = day.meals.map((meal) => ({
    ...meal,
    items: meal.items.map((item) => ({
      ...item,
      kcal: Math.max(1, Math.round(item.kcal * ratio)),
      calories: Math.max(1, Math.round((item.calories ?? item.kcal) * ratio)),
      protein: Math.max(1, Math.round(item.protein * ratio)),
      carbs: Math.max(1, Math.round(item.carbs * ratio)),
      fat: Math.max(1, Math.round(item.fat * ratio)),
      fats: Math.max(1, Math.round((item.fats ?? item.fat) * ratio)),
    })),
  }));
  return { ...day, meals, totalKcal: targetKcal };
}

/** Scale every day in a plan to the user's calorie target. */
export function scaleDietToCalorieTarget(diet: GeneratedDiet, targetKcal: number): GeneratedDiet {
  if (!targetKcal || !diet) return diet;
  if (diet.days?.length) {
    return {
      ...diet,
      days: diet.days.map((day) => scaleDietDayToTarget(day, targetKcal)),
      totalKcal: targetKcal,
    };
  }
  if (diet.meals?.length) {
    const pseudoDay: DietDay = {
      day: 1,
      dayName: 'Monday',
      meals: diet.meals,
      totalKcal: diet.totalKcal,
    };
    const scaled = scaleDietDayToTarget(pseudoDay, targetKcal);
    return { ...diet, meals: scaled.meals, totalKcal: targetKcal };
  }
  return diet;
}

export { WEEK };

const VALID_MEAL_MATCH_TYPES = new Set(['exact', 'alias', 'country', 'high_confidence', 'none']);
const INVALID_MEAL_MATCH_TYPES = new Set(['fuzzy', 'category', 'guaranteed', 'catalog', 'catalog-slot', 'keyword']);

function isAcceptableMealMatchType(matchType?: string | null): boolean {
  if (!matchType || matchType === 'none') return true;
  if (INVALID_MEAL_MATCH_TYPES.has(matchType)) return false;
  return VALID_MEAL_MATCH_TYPES.has(matchType);
}

/** True when every meal item has post-AI enrichment (safe to render). */
export function isDietFullyEnriched(diet: GeneratedDiet | null | undefined): boolean {
  return !dietMediaNeedsRefresh(diet);
}

/** Minimum bar after generate — has days, images, and a watch/search URL per item. */
export function isDietRenderable(diet: GeneratedDiet | null | undefined): boolean {
  const normalized = normalizeGeneratedDiet(diet);
  if (!normalized?.days?.length) return false;
  for (const day of normalized.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if (item.mediaMissing) {
          if (!item.youtubeSearchUrl && !item.recipeWatchUrl) return false;
          continue;
        }
        if (!item.imageUrl) return false;
        if (!item.youtubeSearchUrl && !item.recipeWatchUrl && !item.youtubeUrl) return false;
      }
    }
  }
  return true;
}

/** Client-side stale-media check — mirrors backend dietNeedsEnrichment triggers */
export function dietMediaNeedsRefresh(diet: GeneratedDiet | null | undefined): boolean {
  const normalized = normalizeGeneratedDiet(diet);
  if (!normalized?.days?.length) return Boolean(diet && !normalized?.days?.length);
  for (const day of normalized.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if ((item.enrichmentVersion ?? 0) < MEAL_ENRICHMENT_VERSION) return true;
        if (item.mediaMissing) {
          if (!item.youtubeSearchUrl && !item.recipeWatchUrl) return true;
          continue;
        }
        if (!item.imageUrl) return true;
        if (!item.youtubeSearchUrl && !item.recipeWatchUrl) return true;
        if (item.source === 'themealdb' && !item.mediaMatched) return true;
        if (item.source === 'fallback') return true;
        if (String(item.imageUrl).includes('picsum.photos')) return true;
        if (item.mediaMatched && !isAcceptableMealMatchType(item.matchType)) return true;
        if (String(item.matchType) === 'catalog-slot') return true;
      }
    }
  }
  return false;
}
