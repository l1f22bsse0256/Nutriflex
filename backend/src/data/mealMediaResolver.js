/**
 * Strict meal media resolution — exact, verified alias, or country map only.
 * Never attaches unrelated fuzzy/category/guaranteed media.
 */
import {
  MEAL_MEDIA_MAP,
  lookupCountryMealMediaMap,
  lookupMealMediaAlias,
  lookupMealMediaMap,
  rowToMealMedia,
} from './mealMediaMaps.js';

const MISSING = Object.freeze({
  mediaMissing: true,
  verified: false,
  matchType: 'none',
  label: null,
  imageUrl: null,
  youtubeUrl: null,
  videoUrl: null,
  youtubeId: null,
  source: null,
});

function dishNameCandidates(name) {
  const n = String(name || '').trim();
  const out = [];
  if (n) out.push(n);
  const stripped = n.replace(/\s+with\s+.+$/i, '').trim();
  if (stripped && stripped !== n) out.push(stripped);
  const base = n.replace(/\s+(and|&)\s+.+$/i, '').trim();
  if (base && base !== n && !out.includes(base)) out.push(base);
  const paren = n.replace(/\([^)]*\)/g, '').trim();
  if (paren && paren !== n && !out.includes(paren)) out.push(paren);
  return out;
}

/**
 * Resolve verified media for a dish name.
 * Priority: exact map → verified alias → country-specific map → missing.
 */
export function resolveMealMedia(foodName, countryCode = '') {
  for (const candidate of dishNameCandidates(foodName)) {
    const exact = lookupMealMediaMap(candidate);
    if (exact) {
      return {
        ...exact,
        verified: true,
        mediaMissing: false,
        matchType: 'exact',
      };
    }
  }

  const alias = lookupMealMediaAlias(foodName);
  if (alias) {
    return {
      ...alias,
      verified: true,
      mediaMissing: false,
      matchType: 'alias',
    };
  }

  const country = lookupCountryMealMediaMap(foodName, countryCode);
  if (country) {
    return {
      ...country,
      verified: true,
      mediaMissing: false,
      matchType: 'country',
    };
  }

  return { ...MISSING };
}

/** @deprecated Strict mode — fuzzy matching disabled */
export function lookupMealMediaFuzzy() {
  return null;
}

/** @deprecated Strict mode — category fallbacks disabled */
export function lookupMealCategory() {
  return null;
}
