/**
 * Verified dish library — constrain AI/fallback diets to known dishes with guaranteed media.
 */
import {
  VERIFIED_DISH_LIBRARY,
  findVerifiedDishByName,
  getVerifiedDishesForProfile,
  findClosestVerifiedDish,
  lookupVerifiedDishMedia,
} from '../data/verifiedDishLibrary.js';

export { VERIFIED_DISH_LIBRARY, getVerifiedDishesForProfile, findVerifiedDishByName };

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(text) {
  return new Set(normalizeKey(text).split(/\s+/).filter((t) => t.length > 2));
}

export function isKnownVerifiedDish(food, countryCode, budget) {
  return Boolean(findVerifiedDishByName(food, countryCode, budget));
}

/** Replace unknown dish names with closest verified dish (same country, meal slot, budget). */
export function constrainDietToVerifiedLibrary(diet, profile) {
  const countryCode = profile?.countryCode || diet?.countryCode || 'PK';
  const budget = profile?.dietBudget || 'medium';
  let replacements = 0;

  const mapDay = (day) => ({
    ...day,
    meals: (day.meals || []).map((meal) => ({
      ...meal,
      items: (meal.items || []).map((item) => {
        const food = String(item.food || item.name || '').trim();
        if (!food) return item;
        const known = findVerifiedDishByName(food, countryCode, budget);
        if (known) {
          return {
            ...item,
            food: known.canonicalName,
            name: known.canonicalName,
            verifiedDishId: known.id,
            canonicalName: known.canonicalName,
            recipeSteps: known.instructions,
            instructions: known.instructions,
          };
        }

        const closest = findClosestVerifiedDish(food, {
          countryCode,
          budget,
          mealType: meal.name,
        });
        if (!closest) return item;

        replacements += 1;
        return {
          ...item,
          food: closest.canonicalName,
          name: closest.canonicalName,
          verifiedDishId: closest.id,
          canonicalName: closest.canonicalName,
          recipeSteps: closest.instructions,
          instructions: closest.instructions,
        };
      }),
    })),
  });

  const out = {
    ...diet,
    countryCode,
    countryName: profile?.countryName || diet?.countryName,
    verifiedLibraryConstrained: true,
  };

  if (diet.days?.length) {
    out.days = diet.days.map(mapDay);
  } else if (diet.meals?.length) {
    out.meals = mapDay({ meals: diet.meals }).meals;
  }

  if (replacements > 0) {
    console.log(`[verified-dish-library] replaced ${replacements} unknown dish names`);
  }
  return out;
}

/** Dish whitelist for AI prompts — grouped by meal slot. */
export function getVerifiedDishPromptBlock(profile) {
  const byMeal = getVerifiedDishesForProfile(profile);
  const lines = [];
  for (const [meal, dishes] of Object.entries(byMeal)) {
    const names = dishes.map((d) => d.canonicalName).slice(0, 40);
    lines.push(`${meal}: ${names.join(' | ')}`);
  }
  return lines.join('\n');
}

/** Resolve guaranteed media + instructions from library (no fuzzy/category fallbacks). */
export function resolveVerifiedDishMedia(foodName, countryCode = 'PK', budget = 'medium') {
  const dish = findVerifiedDishByName(foodName, countryCode, budget);
  if (!dish) return null;
  return lookupVerifiedDishMedia(dish);
}

export function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return shared / Math.max(ta.size, tb.size);
}
