/**
 * Rebuild a single diet day from VERIFIED_DISH_LIBRARY when budget/country rules fail.
 * Does not regenerate the full week or call AI/ML.
 */
import { getVerifiedDishesForProfile } from '../data/verifiedDishLibrary.js';
import { enrichMeal } from './mealEnrichmentService.js';
import { normalizeBudgetTier, normalizeCountryCode } from './planBudgetCountryValidator.js';

const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

function pickDishForSlot(slotDishes, dayIndex, mealSlot, weekUsedIds) {
  const pool = (slotDishes[mealSlot] || []).filter((d) => !weekUsedIds.has(d.id));
  const candidates = pool.length ? pool : slotDishes[mealSlot] || [];
  if (!candidates.length) return null;
  const idx = (dayIndex * 7 + MEAL_SLOTS.indexOf(mealSlot)) % candidates.length;
  return candidates[idx];
}

function dishToItem(dish) {
  return {
    food: dish.canonicalName,
    name: dish.canonicalName,
    canonicalName: dish.canonicalName,
    verifiedDishId: dish.id,
    kcal: dish.calories ?? 300,
    protein: dish.protein ?? 12,
    carbs: dish.carbs ?? 40,
    fat: dish.fat ?? 10,
    servingSize: '1 plate',
    recipeSteps: dish.instructions,
    instructions: dish.instructions,
  };
}

/**
 * Replace one day's meals with verified-library dishes and enrich media.
 */
export async function rebuildSingleDietDay(day, profile, options = {}) {
  const countryCode = normalizeCountryCode(profile?.countryCode);
  const budget = normalizeBudgetTier(profile?.dietBudget);
  const slotDishes = getVerifiedDishesForProfile({ countryCode, dietBudget: budget });
  const weekUsedIds = options.weekUsedIds || new Set();
  const dayIndex = (day?.day ?? 1) - 1;

  const ctx = {
    countryCode,
    countryName: profile?.countryName || countryCode,
    dietBudget: budget,
    verifiedLibraryConstrained: true,
    skipNameAlign: true,
    usedMediaKeys: options.usedMediaKeys || new Set(),
  };

  const meals = [];
  let slot = options.slotOffset ?? 0;

  for (const mealSlot of MEAL_SLOTS) {
    const dish = pickDishForSlot(slotDishes, dayIndex, mealSlot, weekUsedIds);
    if (!dish) continue;
    weekUsedIds.add(dish.id);

    let item = dishToItem(dish);
    item = await enrichMeal(item, {
      ...ctx,
      slotIndex: slot++,
      dayNumber: day.day,
      mealName: mealSlot,
    });

    meals.push({
      name: mealSlot,
      items: [item],
    });
  }

  const totalKcal = meals.reduce(
    (sum, m) => sum + (m.items?.[0]?.kcal ?? 0),
    0,
  );

  return {
    ...day,
    theme: day.theme || `Verified ${countryCode} day ${day.day}`,
    meals,
    totalKcal: profile?.calorieTarget || totalKcal,
    rebuiltFromVerifiedLibrary: true,
  };
}

/**
 * Rebuild only failing days in a weekly plan (max passes to avoid loops).
 */
export async function rebuildFailingDietDays(diet, profile, failingDayNumbers, options = {}) {
  const usedMediaKeys = options.usedMediaKeys || new Set();
  const weekUsedIds = options.weekUsedIds || new Set();
  let slotOffset = 0;

  const days = [...(diet.days || [])];

  for (const dayNum of failingDayNumbers) {
    const idx = days.findIndex((d) => d.day === dayNum);
    if (idx < 0) continue;
    days[idx] = await rebuildSingleDietDay(days[idx], profile, {
      usedMediaKeys,
      weekUsedIds,
      slotOffset,
    });
    slotOffset += 4;
  }

  return {
    ...diet,
    days,
    countryCode: normalizeCountryCode(profile?.countryCode),
    dietBudget: normalizeBudgetTier(profile?.dietBudget),
    partialRebuildDays: failingDayNumbers,
  };
}
