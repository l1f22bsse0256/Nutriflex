/**
 * Lookup helpers for VERIFIED_DISH_LIBRARY (data in verifiedDishLibraryData.js).
 */
import { VERIFIED_DISH_LIBRARY } from './verifiedDishLibraryData.js';

export { VERIFIED_DISH_LIBRARY };

const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugId(name) {
  return normalizeKey(name).replace(/\s+/g, '-').slice(0, 80);
}

function tokenSet(text) {
  return new Set(normalizeKey(text).split(/\s+/).filter((t) => t.length > 2));
}

function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return shared / Math.max(ta.size, tb.size);
}

function dishMatchesProfile(dish, countryCode, budget) {
  const code = String(countryCode || '').toUpperCase();
  const b = budget || 'medium';
  const countries = dish.countries || [];
  const budgets = dish.budgets || [];
  if (countries.length && !countries.includes(code)) return false;
  if (budgets.length && !budgets.includes(b)) return false;
  return true;
}

function nameMatchesDish(food, dish) {
  const n = normalizeKey(food);
  if (!n) return false;
  if (normalizeKey(dish.canonicalName) === n) return true;
  for (const alias of dish.aliases || []) {
    const a = normalizeKey(alias);
    if (a === n || (a.includes(' ') && n.includes(a))) return true;
  }
  return false;
}

export function findVerifiedDishByName(foodName, countryCode = 'PK', budget = 'medium') {
  const n = normalizeKey(foodName);
  if (!n) return null;

  for (const dish of VERIFIED_DISH_LIBRARY) {
    if (!dishMatchesProfile(dish, countryCode, budget)) continue;
    if (nameMatchesDish(foodName, dish)) return dish;
  }

  for (const dish of VERIFIED_DISH_LIBRARY) {
    if (nameMatchesDish(foodName, dish)) return dish;
  }
  return null;
}

const MIN_CLOSEST_OVERLAP = 0.2;

function pickDeterministicSlotDish(foodName, countryCode, budget, mealType) {
  const slot = MEAL_SLOTS.includes(mealType) ? mealType : 'Lunch';
  const candidates = VERIFIED_DISH_LIBRARY.filter((dish) => {
    if (!dishMatchesProfile(dish, countryCode, budget)) return false;
    return (dish.mealTypes || MEAL_SLOTS).includes(slot);
  }).sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));
  if (!candidates.length) return null;
  const key = normalizeKey(foodName) || 'dish';
  let h = 0;
  for (let i = 0; i < key.length; i += 1) h = (Math.imul(31, h) + key.charCodeAt(i)) >>> 0;
  return candidates[h % candidates.length];
}

export function findClosestVerifiedDish(foodName, { countryCode = 'PK', budget = 'medium', mealType = 'Lunch' } = {}) {
  const slot = MEAL_SLOTS.includes(mealType) ? mealType : 'Lunch';
  let best = null;
  let bestScore = 0;

  for (const dish of VERIFIED_DISH_LIBRARY) {
    if (!dishMatchesProfile(dish, countryCode, budget)) continue;
    const mealTypes = dish.mealTypes || MEAL_SLOTS;
    if (!mealTypes.includes(slot)) continue;

    const score = overlapScore(foodName, dish.canonicalName);
    const aliasBoost = (dish.aliases || []).some((a) => overlapScore(foodName, a) > 0.5) ? 0.15 : 0;
    const total = score + aliasBoost;
    if (total > bestScore) {
      bestScore = total;
      best = dish;
    }
  }

  if (best && bestScore >= MIN_CLOSEST_OVERLAP) return best;

  return pickDeterministicSlotDish(foodName, countryCode, budget, slot);
}

export function getVerifiedDishesForProfile(profile) {
  const countryCode = profile?.countryCode || 'PK';
  const budget = profile?.dietBudget || 'medium';
  const out = { Breakfast: [], Lunch: [], Dinner: [], Snack: [] };

  for (const dish of VERIFIED_DISH_LIBRARY) {
    if (!dishMatchesProfile(dish, countryCode, budget)) continue;
    for (const slot of dish.mealTypes || MEAL_SLOTS) {
      if (out[slot]) out[slot].push(dish);
    }
  }

  for (const slot of MEAL_SLOTS) {
    out[slot].sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));
  }
  return out;
}

export function expectedImageForDish(dish, youtubeVideoId) {
  const yt = youtubeVideoId || dish.youtubeVideoId;
  if (dish.imageUrl && !String(dish.imageUrl).includes('img.youtube.com')) {
    return dish.imageUrl;
  }
  return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
}

export function lookupVerifiedDishMedia(dish, usedMediaKeys = null) {
  if (!dish?.youtubeVideoId) return null;
  const candidates = dish.youtubeCandidates?.length ? dish.youtubeCandidates : [dish.youtubeVideoId];

  for (const yt of candidates) {
    if (!yt) continue;
    const imageUrl = expectedImageForDish(dish, yt);
    const mediaKey = `${imageUrl}|${yt}`;
    if (usedMediaKeys?.has(mediaKey)) continue;
    return {
      label: dish.canonicalName,
      imageUrl,
      youtubeUrl: `https://www.youtube.com/watch?v=${yt}`,
      videoUrl: `https://www.youtube.com/watch?v=${yt}`,
      youtubeId: yt,
      instructions: dish.instructions || [],
      source: 'verified-library',
      matchType: 'exact',
      verified: true,
      mediaMissing: false,
    };
  }

  const yt = dish.youtubeVideoId;
  const imageUrl = expectedImageForDish(dish, yt);
  return {
    label: dish.canonicalName,
    imageUrl,
    youtubeUrl: `https://www.youtube.com/watch?v=${yt}`,
    videoUrl: `https://www.youtube.com/watch?v=${yt}`,
    youtubeId: yt,
    instructions: dish.instructions || [],
    source: 'verified-library',
    matchType: 'exact',
    verified: true,
    mediaMissing: false,
  };
}

export function libraryStats() {
  return {
    totalVerifiedDishes: VERIFIED_DISH_LIBRARY.length,
    withMedia: VERIFIED_DISH_LIBRARY.filter((d) => d.youtubeVideoId && d.imageUrl).length,
  };
}

export { normalizeKey, slugId, overlapScore };
