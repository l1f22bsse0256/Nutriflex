import type { DietDay, DietFoodItem, DietMeal, GeneratedDiet } from '../services/api';
import { foodishImageUrl } from './mealImages';
import { toYouTubeEmbedUrl } from './youtube';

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
  const youtubeSearchUrl = (raw.youtubeSearchUrl as string | null | undefined) ?? null;

  let instructions = Array.isArray(raw.instructions)
    ? (raw.instructions as string[]).filter(Boolean)
    : Array.isArray(raw.recipeSteps)
      ? (raw.recipeSteps as string[]).filter(Boolean)
      : [];

  if (!instructions.length) {
    instructions = inferRecipeSteps(food, (raw.countryName as string) || 'local');
  }

  let imageUrl =
    (raw.imageUrl as string | null | undefined) ||
    (raw.image as string | null | undefined) ||
    null;

  if (!imageUrl && source === 'fallback') {
    imageUrl = foodishImageUrl(food);
  }

  const recipeEmbedUrl =
    (raw.recipeEmbedUrl as string) || toYouTubeEmbedUrl(youtubeUrl) || null;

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
    imageFallback: Boolean(raw.imageFallback),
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

export { WEEK };
