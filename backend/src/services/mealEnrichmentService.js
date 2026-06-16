import {
  alignFoodToCountry,
  getMealDbAreasForCountry,
  resolveCountryName,
} from './countryMealDb.js';
import { resolveMealMedia } from '../data/mealMediaResolver.js';
import {
  lookupMealMediaRow,
  mealYoutubePoster,
  pickAltMealYoutube,
} from '../data/mealMediaMaps.js';
import { findVerifiedDishByName, lookupVerifiedDishMedia, findClosestVerifiedDish } from '../data/verifiedDishLibrary.js';
import { constrainDietToVerifiedLibrary } from './verifiedDishService.js';

const MEAL_DB = 'https://www.themealdb.com/api/json/v1/1';
const lookupCache = new Map();
const searchCache = new Map();

/** Bump when enrichment rules change — triggers re-enrich of cached diets */
export const ENRICHMENT_VERSION = 12;

/** Pairs of dish families that must never cross-match */
const ANCHOR_CONFLICTS = [
  ['biryani', 'tandoori'],
  ['biryani', 'pho'],
  ['chana', 'fish'],
  ['nihari', 'pho'],
  ['daal', 'fish'],
  ['paratha', 'omelette'],
  ['karahi', 'pho'],
  ['masala', 'fish'],
];

const FOODISH_TAGS = [
  'biryani', 'burger', 'pizza', 'pasta', 'rice', 'chicken', 'fish', 'samosa', 'dosa', 'egg', 'dessert',
];

const STOP_WORDS = new Set([
  'with', 'and', 'the', 'for', 'style', 'light', 'small', 'moderate', 'grilled', 'steamed', 'baked',
  'friendly', 'portion', 'diabetes', 'fresh', 'steamed', 'mixed', 'bowl', 'plate', 'serving',
]);

/** TheMealDB search hints when exact dish names (e.g. Pakistani) are not in the API */
const DISH_HINT_QUERIES = [
  { re: /biryani|pulao|pilau/i, queries: ['Lamb Biryani', 'biryani'] },
  { re: /karahi|handi|qorma|korma|nihari|salna|salan/i, queries: ['Chicken Handi', 'Chicken'] },
  { re: /tikka|tandoori|kebab|seekh|korma/i, queries: ['Tandoori chicken', 'Chicken'] },
  { re: /butter chicken|murgh/i, queries: ['Chicken Handi', 'Tandoori chicken', 'Chicken'] },
  { re: /daal|dal|lentil|chana|masala|sabzi|curry/i, queries: ['Curry', 'Masala'] },
  { re: /fish|mach|fried fish/i, queries: ['fish', 'Fish'] },
  { re: /beef|keema|lamb|mutton|nihari|seekh/i, queries: ['Lamb', 'Lamb Biryani'] },
  { re: /chicken/i, queries: ['Chicken Handi', 'Tandoori chicken', 'Chicken'] },
  { re: /rice|chawal/i, queries: ['Rice', 'biryani'] },
  { re: /egg|omelette|anda|paratha|puri|roti|naan|chapati/i, queries: ['Egg', 'Bread'] },
  { re: /yogurt|lassi|raita|dahi|kheer|halwa|jalebi|kulfi/i, queries: ['Dessert', 'Milk'] },
];

/** Unique neutral placeholder — no unrelated stock food photos */
export function dishSpecificFallbackImage(name) {
  const key = normalizeName(name).replace(/\s+/g, '-').slice(0, 80) || 'dish';
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seed = `nutriflex-meal-${key}-${(h >>> 0).toString(36)}`;
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/600/400`;
}

/** Legacy tag-based photo — kept for exports; prefer dishSpecificFallbackImage */
export function foodishImageUrl(food, countryCode = '') {
  const n = String(food || '').toLowerCase();
  let tag = 'rice';
  for (const t of FOODISH_TAGS) {
    if (n.includes(t)) {
      tag = t;
      break;
    }
  }
  const seed = `${countryCode}:${n}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash + seed.charCodeAt(i)) % 9;
  return `https://foodish-api.com/images/${tag}/${tag}${hash + 1}.jpg`;
}

function simpleHash(value) {
  let h = 0;
  const s = String(value || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export function buildMealItemId({ countryCode, day, mealName, slotIndex, food }) {
  const cc = (countryCode || 'XX').toUpperCase();
  const meal = String(mealName || 'meal').toLowerCase().replace(/\s+/g, '-').slice(0, 12);
  return `${cc}-d${day}-${meal}-s${slotIndex}-${simpleHash(food)}`;
}

function normalizeName(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(s) {
  return new Set(
    normalizeName(s)
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t)),
  );
}

const CUISINE_KEYWORDS = [
  'biryani', 'karahi', 'tikka', 'tandoori', 'masala', 'curry', 'daal', 'dal', 'keema', 'nihari',
  'korma', 'pulao', 'fish', 'chicken', 'lamb', 'beef', 'rice', 'naan', 'roti', 'paratha',
];

function cuisineKeywordBonus(query, mealName) {
  const q = normalizeName(query);
  const m = normalizeName(mealName);
  let bonus = 0;
  for (const kw of CUISINE_KEYWORDS) {
    if (q.includes(kw) && m.includes(kw)) bonus += 12;
  }
  return bonus;
}

function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.max(ta.size, tb.size);
}

function getDishAnchors(name) {
  const n = normalizeName(name);
  const anchors = new Set();
  if (/biryani|pulao|pilau/.test(n)) anchors.add('biryani');
  if (/tandoori/.test(n)) anchors.add('tandoori');
  if (/karahi|handi/.test(n)) anchors.add('karahi');
  if (/nihari/.test(n)) anchors.add('nihari');
  if (/\bpho\b/.test(n)) anchors.add('pho');
  if (/chana|chickpea/.test(n)) anchors.add('chana');
  if (/fish|mach|salmon|cod|trout|prawn|shrimp/.test(n)) anchors.add('fish');
  if (/daal|dal|lentil/.test(n)) anchors.add('daal');
  if (/paratha|roti|naan|chapati/.test(n)) anchors.add('bread');
  if (/omelette|omelet/.test(n)) anchors.add('omelette');
  if (/masala/.test(n)) anchors.add('masala');
  return [...anchors];
}

function anchorsConflict(query, candidate) {
  const q = getDishAnchors(query);
  const c = getDishAnchors(candidate);
  if (!q.length || !c.length) return false;
  if (q.some((a) => c.includes(a))) return false;
  for (const [a, b] of ANCHOR_CONFLICTS) {
    if ((q.includes(a) && c.includes(b)) || (q.includes(b) && c.includes(a))) return true;
  }
  return q.length > 0 && c.length > 0;
}

function cleanMealName(name) {
  return String(name || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getHintQueries(mealName) {
  const queries = new Set();
  for (const { re, queries: qs } of DISH_HINT_QUERIES) {
    if (re.test(mealName)) {
      for (const q of qs) queries.add(q);
    }
  }
  return [...queries];
}

function extractKeywordQueries(name) {
  const clean = cleanMealName(name);
  const words = clean.split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
  const queries = new Set([clean, ...getHintQueries(clean)]);
  if (words.length >= 2) queries.add(words.slice(0, 2).join(' '));
  if (words.length >= 3) queries.add(words.slice(0, 3).join(' '));
  for (const w of words.slice(0, 4)) queries.add(w);
  return [...queries].filter(Boolean).sort((a, b) => b.length - a.length);
}

function parseInstructions(text) {
  if (!text) return [];
  const byLine = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);
  if (byLine.length >= 2) return byLine.slice(0, 12);
  return text
    .split(/\.\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15)
    .slice(0, 12);
}

function youtubeEmbedFromWatch(url) {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?playsinline=1&rel=0` : null;
}

function verifiedYoutubeUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (!/(youtube\.com|youtu\.be)/i.test(trimmed)) return null;
  return trimmed;
}

function inferRecipeSteps(foodName, countryName = 'local') {
  const n = normalizeName(foodName);
  const dish = cleanMealName(foodName);
  if (/egg|omelette|porridge|oats|poha|upma|paratha|roti|toast|breakfast|smoothie|porridge/.test(n)) {
    return [
      `Prep fresh ingredients for ${dish}.`,
      'Cook on medium heat, stirring occasionally, until fully heated through.',
      `Serve ${dish} warm and enjoy as part of your ${countryName} meal plan.`,
    ];
  }
  if (/chicken|fish|meat|kebab|karahi|tikka|grill|lamb|beef|shawarma|curry|biryani|pulao|nihari/.test(n)) {
    return [
      `Season ${dish} with salt, pepper, and spices suitable for ${countryName} cuisine.`,
      'Cook until the protein is fully done and juices run clear (no pink inside).',
      'Rest 2–3 minutes, then serve with salad, rice, or roti as planned.',
    ];
  }
  if (/salad|vegetable|daal|dal|lentil|soup|stew|chana|masala|sabzi/.test(n)) {
    return [
      `Wash and chop vegetables for ${dish}.`,
      'Simmer with spices on medium heat until tender and flavors combine.',
      'Adjust salt to taste and serve in the portion size from your plan.',
    ];
  }
  if (/rice|chawal|noodle|pasta|bread|naan|chapati/.test(n)) {
    return [
      `Prepare ${dish} using moderate oil to match your calorie target.`,
      'Cook until grains are soft and fully cooked through.',
      'Pair with the protein or vegetables from the same meal slot.',
    ];
  }
  return [
    `Gather ingredients for ${dish} (${countryName} style).`,
    'Cook using controlled portions of oil, salt, and spices.',
    'Plate according to your NutriFlex portion and enjoy mindfully.',
  ];
}

function youtubeSearchUrl(foodName, countryName) {
  const q = `${cleanMealName(foodName)} recipe ${countryName}`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

function logEnrichment(payload) {
  console.log(
    '[meal-enrichment]',
    JSON.stringify({
      mealName: payload.mealName,
      searchResult: payload.searchResult,
      matchedDish: payload.matchedDish,
      imageUrl: payload.imageUrl,
      youtubeUrl: payload.youtubeUrl,
      source: payload.source,
      matchType: payload.matchType,
    }),
  );
}

/** Search TheMealDB by meal name (search.php?s=) */
export async function searchMeal(query) {
  const q = cleanMealName(query);
  if (!q) return [];
  if (searchCache.has(q)) return searchCache.get(q);

  try {
    const res = await fetch(`${MEAL_DB}/search.php?s=${encodeURIComponent(q)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      searchCache.set(q, []);
      return [];
    }
    const data = await res.json();
    const meals = data.meals || [];
    searchCache.set(q, meals);
    return meals;
  } catch {
    searchCache.set(q, []);
    return [];
  }
}

async function lookupMeal(idMeal) {
  if (!idMeal) return null;
  if (lookupCache.has(idMeal)) return lookupCache.get(idMeal);
  try {
    const res = await fetch(`${MEAL_DB}/lookup.php?i=${idMeal}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      lookupCache.set(idMeal, null);
      return null;
    }
    const data = await res.json();
    const meal = data.meals?.[0] ?? null;
    lookupCache.set(idMeal, meal);
    return meal;
  } catch {
    lookupCache.set(idMeal, null);
    return null;
  }
}

/**
 * Pick exact or closest TheMealDB summary row for a dish name.
 * @returns {{ meal: object, matchType: 'exact'|'keyword', score: number } | null}
 */
export function findBestMatch(query, meals, preferredAreas = []) {
  if (!Array.isArray(meals) || !meals.length) return null;

  const normalized = normalizeName(query);
  const exact = meals.find((m) => normalizeName(m.strMeal) === normalized);
  if (exact?.idMeal) {
    return { meal: exact, matchType: 'exact', score: 100 };
  }

  let best = null;
  let bestScore = 0;
  for (const m of meals) {
    if (!m?.idMeal) continue;
    let score = overlapScore(query, m.strMeal) * 100;
    score += cuisineKeywordBonus(query, m.strMeal);
    if (candidateContainedInQuery(query, m.strMeal)) score += 35;
    if (preferredAreas.includes(m.strArea)) score += 25;
    if (m.strMealThumb) score += 10;
    if (m.strYoutube) score += 5;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }

  if (best && (bestScore >= 65 || candidateContainedInQuery(query, best.strMeal))) {
    return { meal: best, matchType: 'keyword', score: bestScore };
  }
  return null;
}

function candidateContainedInQuery(query, candidate) {
  const qTokens = tokenSet(query);
  const cTokens = [...tokenSet(candidate)];
  if (!cTokens.length) return false;
  return cTokens.every((t) => qTokens.has(t));
}

/** Only use TheMealDB media for exact or high-confidence, non-conflicting matches. */
function isTrustedMealMatch(match, query, preferredAreas = []) {
  if (!match?.meal) return false;
  const candidate = match.meal.strMeal || '';
  if (anchorsConflict(query, candidate)) return false;

  if (match.matchType === 'exact') return true;

  if (candidateContainedInQuery(query, candidate)) {
    match.matchType = 'high_confidence';
    return true;
  }

  const overlap = overlapScore(query, candidate);
  const area = match.meal.strArea;
  const inPreferredArea = preferredAreas.includes(area);

  if (overlap >= 0.72 && match.score >= 80) {
    match.matchType = 'high_confidence';
    return true;
  }
  if (inPreferredArea && overlap >= 0.58 && match.score >= 75) {
    match.matchType = 'high_confidence';
    return true;
  }
  if (overlap >= 0.65 && match.score >= 78 && inPreferredArea) {
    match.matchType = 'high_confidence';
    return true;
  }
  return false;
}

async function resolveMealMatch(rawName, ctx) {
  const mealName = cleanMealName(rawName);
  const areas = getMealDbAreasForCountry(ctx.countryCode, ctx.countryName);
  let lastSearchResult = 'none';
  let match = null;

  const exactResults = await searchMeal(mealName);
  if (exactResults.length) lastSearchResult = `exact:${exactResults.length}`;
  match = findBestMatch(mealName, exactResults, areas);
  if (match?.matchType === 'exact') {
    return { ...match, lastSearchResult, mealName };
  }
  if (match && isTrustedMealMatch(match, mealName, areas)) {
    return { ...match, lastSearchResult, mealName };
  }

  let bestKeywordMatch = null;
  for (const kw of extractKeywordQueries(mealName)) {
    if (kw.split(/\s+/).length === 1 && kw.length < 5) continue;
    const results = await searchMeal(kw);
    if (results.length) lastSearchResult = `keyword:${kw}:${results.length}`;
    const hit = findBestMatch(mealName, results, areas);
    if (hit && isTrustedMealMatch(hit, mealName, areas)) {
      if (!bestKeywordMatch || hit.score > bestKeywordMatch.score) {
        bestKeywordMatch = hit;
      }
    }
  }
  if (bestKeywordMatch) match = bestKeywordMatch;

  return { ...(match || { meal: null, matchType: null, score: 0 }), lastSearchResult, mealName };
}

function buildEnrichedItem(item, fullMeal, meta) {
  const mealName = meta.mealName;
  const displayName = mealName;
  const preservedSteps = [
    ...(Array.isArray(item.recipeSteps) ? item.recipeSteps : []),
    ...(Array.isArray(item.instructions) ? item.instructions : []),
  ].filter(Boolean);
  const dbInstructions = fullMeal ? parseInstructions(fullMeal.strInstructions) : [];
  const metaInstructions = meta.instructions?.length ? meta.instructions : [];
  const instructions =
    metaInstructions.length > 0
      ? metaInstructions
      : preservedSteps.length > 0
        ? preservedSteps
        : dbInstructions.length > 0
          ? dbInstructions
          : inferRecipeSteps(mealName, meta.countryName);

  const resolvedMedia = meta.resolvedMedia ?? resolveMealMedia(mealName, meta.countryCode);
  const searchUrl = meta.youtubeSearchUrl || youtubeSearchUrl(mealName, meta.countryName);

  if (resolvedMedia?.mediaMissing || meta.mediaMissing) {
    return {
      ...item,
      itemId: meta.itemId || item.itemId,
      food: displayName,
      name: displayName,
      kcal: Number(item.kcal ?? item.calories ?? 0),
      calories: Number(item.kcal ?? item.calories ?? 0),
      protein: Number(item.protein ?? 0),
      carbs: Number(item.carbs ?? 0),
      fat: Number(item.fat ?? item.fats ?? 0),
      fats: Number(item.fat ?? item.fats ?? 0),
      imageUrl: null,
      videoUrl: null,
      youtubeUrl: null,
      youtubeSearchUrl: searchUrl,
      instructions,
      recipeSteps: instructions,
      recipeVideoUrl: null,
      recipeWatchUrl: searchUrl,
      recipeEmbedUrl: null,
      mealCategory: null,
      mealArea: null,
      matchedDish: null,
      matchType: 'none',
      source: 'unverified',
      enrichmentSource: 'unverified',
      enrichmentVersion: ENRICHMENT_VERSION,
      mediaMissing: true,
      mediaMatched: false,
      verified: false,
      imageFallback: false,
      countryCode: meta.countryCode,
      countryName: meta.countryName,
      done: Boolean(item.done),
      eatenAt: item.eatenAt || null,
    };
  }

  const dbYoutube = meta.useTheMealDbMedia ? verifiedYoutubeUrl(fullMeal?.strYoutube) : null;
  const youtubeUrl = dbYoutube || resolvedMedia?.youtubeUrl || null;
  const imageUrl =
    (meta.useTheMealDbMedia && fullMeal?.strMealThumb) || resolvedMedia?.imageUrl || null;
  const source =
    meta.useTheMealDbMedia && fullMeal?.strMealThumb ? 'themealdb' : resolvedMedia?.source || 'meal-map';

  const enriched = {
    ...item,
    itemId: meta.itemId || item.itemId,
    food: meta.canonicalName || displayName,
    name: meta.canonicalName || displayName,
    canonicalName: meta.canonicalName || displayName,
    verifiedDishId: meta.verifiedDishId || item.verifiedDishId || null,
    youtubeVideoId: meta.youtubeVideoId || resolvedMedia?.youtubeId || null,
    kcal: Number(item.kcal ?? item.calories ?? 0),
    calories: Number(item.kcal ?? item.calories ?? 0),
    protein: Number(item.protein ?? 0),
    carbs: Number(item.carbs ?? 0),
    fat: Number(item.fat ?? item.fats ?? 0),
    fats: Number(item.fat ?? item.fats ?? 0),
    imageUrl,
    videoUrl: youtubeUrl,
    youtubeUrl,
    youtubeSearchUrl: searchUrl,
    instructions,
    recipeSteps: instructions,
    recipeVideoUrl: youtubeUrl,
    recipeWatchUrl: youtubeUrl || searchUrl,
    recipeEmbedUrl: youtubeEmbedFromWatch(youtubeUrl),
    mealCategory: null,
    mealArea: meta.countryName || null,
    matchedDish: meta.canonicalName || resolvedMedia?.label || displayName,
    matchType: meta.matchType || resolvedMedia?.matchType || 'exact',
    source: resolvedMedia?.source || 'verified-library',
    enrichmentSource: resolvedMedia?.source || 'verified-library',
    enrichmentVersion: ENRICHMENT_VERSION,
    mediaMissing: false,
    mediaMatched: true,
    verified: true,
    imageFallback: false,
    countryCode: meta.countryCode,
    countryName: meta.countryName,
    done: Boolean(item.done),
    eatenAt: item.eatenAt || null,
  };

  logEnrichment({
    mealName,
    searchResult: meta.lastSearchResult,
    matchedDish: enriched.matchedDish,
    imageUrl: enriched.imageUrl,
    youtubeUrl: enriched.youtubeUrl,
    source: enriched.source,
    matchType: enriched.matchType,
  });

  return enriched;
}

/** Enrich a single diet item — verified library only (production). */
export async function enrichMeal(item, ctx = {}) {
  const countryCode = ctx.countryCode || 'PK';
  const countryName = resolveCountryName(countryCode, ctx.countryName);
  const budget = ctx.dietBudget || 'medium';
  const alignedName = String(item.food || item.name || '').trim();
  const itemId =
    item.itemId ||
    buildMealItemId({
      countryCode,
      day: ctx.dayNumber ?? 1,
      mealName: ctx.mealName ?? 'meal',
      slotIndex: ctx.slotIndex ?? 0,
      food: alignedName,
    });

  let libraryDish = findVerifiedDishByName(alignedName, countryCode, budget);

  if (!libraryDish) {
    libraryDish = findClosestVerifiedDish(alignedName, {
      countryCode,
      budget,
      mealType: ctx.mealName,
    });
  }

  const libraryMedia = libraryDish ? lookupVerifiedDishMedia(libraryDish, ctx.usedMediaKeys) : null;
  if (libraryMedia && libraryDish) {
    const steps = libraryDish.instructions?.length ? libraryDish.instructions : inferRecipeSteps(libraryDish.canonicalName, countryName);
    return buildEnrichedItem(
      item,
      null,
      {
        mealName: libraryDish.canonicalName,
        canonicalName: libraryDish.canonicalName,
        verifiedDishId: libraryDish.id,
        youtubeVideoId: libraryMedia.youtubeId,
        matchType: 'exact',
        resolvedMedia: libraryMedia,
        instructions: steps,
        useTheMealDbMedia: false,
        lastSearchResult: 'verified-library',
        countryCode,
        countryName,
        itemId,
      },
    );
  }

  return buildEnrichedItem(item, null, {
    mealName: alignedName,
    mediaMissing: true,
    lastSearchResult: 'no-verified-library-match',
    countryCode,
    countryName,
    itemId,
  });
}

/** Backward-compatible alias */
export const enrichFoodItem = enrichMeal;

/** Align dish names to country catalog before enrichment (AI plans only). */
export function alignDietToCountry(diet, profile) {
  const countryCode = profile.countryCode || 'PK';
  const countryName = profile.countryName || 'Pakistan';

  if (diet.source === 'country-fallback' || diet.source === 'goal-personalized') {
    return { ...diet, countryCode, countryName };
  }

  let slot = 0;
  const mapDay = (day) => ({
    ...day,
    meals: day.meals.map((meal) => ({
      ...meal,
      items: meal.items.map((item) => {
        const food = alignFoodToCountry(item.food, countryCode, countryName, slot);
        slot += 1;
        return { ...item, food };
      }),
    })),
  });

  if (diet.days?.length) {
    return { ...diet, days: diet.days.map(mapDay), countryCode, countryName };
  }
  if (diet.meals?.length) {
    return {
      ...diet,
      meals: mapDay({ meals: diet.meals }).meals,
      countryCode,
      countryName,
    };
  }
  return { ...diet, countryCode, countryName };
}

function dishNameCandidates(name) {
  const n = cleanMealName(name);
  const out = [n];
  const stripped = n.replace(/\s+with\s+.+$/i, '').trim();
  if (stripped && stripped !== n) out.push(stripped);
  const base = n.replace(/\s+(and|&)\s+.+$/i, '').trim();
  if (base && base !== n && !out.includes(base)) out.push(base);
  return out;
}

function lookupMealMediaFromName(foodName) {
  return resolveMealMedia(foodName);
}

/** Strict static-map fallback only — never rotate unrelated catalog slots. */
function resolveThemedCatalogMedia(foodName) {
  const direct = lookupMealMediaFromName(foodName);
  if (direct) return direct;

  for (const hint of DISH_HINT_QUERIES) {
    if (!hint.re.test(foodName)) continue;
    for (const q of hint.queries) {
      const hit = lookupMealMediaFromName(q);
      if (!hit) continue;
      if (candidateContainedInQuery(foodName, hit.label)) return hit;
      if (overlapScore(foodName, hit.label) >= 0.45) return hit;
    }
  }
  return null;
}

function scaleDayMeals(day, targetKcal) {
  let current = 0;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) current += item.kcal || 0;
  }
  if (!current || !targetKcal || Math.abs(current - targetKcal) < 5) {
    return { ...day, totalKcal: targetKcal || current };
  }
  const ratio = targetKcal / current;
  const meals = (day.meals || []).map((meal) => ({
    ...meal,
    items: (meal.items || []).map((item) => ({
      ...item,
      kcal: Math.max(1, Math.round((item.kcal || 0) * ratio)),
      calories: Math.max(1, Math.round((item.calories ?? item.kcal ?? 0) * ratio)),
      protein: Math.max(1, Math.round((item.protein || 0) * ratio)),
      carbs: Math.max(1, Math.round((item.carbs || 0) * ratio)),
      fat: Math.max(1, Math.round((item.fat || item.fats || 0) * ratio)),
      fats: Math.max(1, Math.round((item.fats ?? item.fat ?? 0) * ratio)),
    })),
  }));
  return { ...day, meals, totalKcal: targetKcal };
}

function ensureUniqueMealMedia(item, _slotKey, usedImages, usedYoutube) {
  if (item.mediaMissing) return item;

  if (item.imageUrl) usedImages.add(item.imageUrl);
  if (item.youtubeUrl) {
    const id = item.youtubeUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)?.[1];
    if (id) usedYoutube.add(id);
  }

  return item;
}
/** Enrich every breakfast/lunch/dinner/snack across all 7 days before returning */
export async function enrichDietPlan(diet, profile) {
  const constrained = constrainDietToVerifiedLibrary(diet, profile);
  const ctx = {
    countryCode: profile?.countryCode || constrained.countryCode || 'PK',
    countryName: profile?.countryName || constrained.countryName || 'Pakistan',
    dietBudget: profile?.dietBudget || 'medium',
    verifiedLibraryConstrained: true,
    skipNameAlign: true,
  };

  const usedImages = new Set();
  const usedYoutube = new Set();
  const usedMediaKeys = new Set();
  let slot = 0;
  const targetKcal = profile?.calorieTarget || 2200;

  const enrichItems = async (items, dayNumber, mealsMeta) => {
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const mealName = mealsMeta?.name || 'meal';
      const slotKey = `d${dayNumber}-${mealName}-${slot}`;
      let enriched = await enrichMeal(item, {
        ...ctx,
        usedMediaKeys,
        slotIndex: slot++,
        dayNumber,
        mealName,
      });
      enriched = ensureUniqueMealMedia(enriched, slotKey, usedImages, usedYoutube);
      if (enriched.imageUrl && enriched.youtubeVideoId) {
        usedMediaKeys.add(`${enriched.imageUrl}|${enriched.youtubeVideoId}`);
      }
      if (!enriched.youtubeSearchUrl) {
        enriched.youtubeSearchUrl = youtubeSearchUrl(enriched.food || enriched.name, ctx.countryName);
      }
      if (!enriched.videoUrl) {
        enriched.videoUrl = enriched.youtubeUrl || enriched.recipeVideoUrl || enriched.youtubeSearchUrl;
      }
      out.push(enriched);
    }
    return out;
  };

  if (constrained?.days?.length) {
    const days = [];
    for (const day of constrained.days) {
      const meals = [];
      for (const meal of day.meals || []) {
        const items = await enrichItems(meal.items || [], day.day ?? days.length + 1, meal);
        meals.push({ ...meal, items });
      }
      days.push(scaleDayMeals({ ...day, meals }, targetKcal));
    }
    const enriched = {
      ...constrained,
      days,
      countryCode: ctx.countryCode,
      countryName: ctx.countryName,
      totalKcal: targetKcal,
      verifiedLibraryConstrained: true,
    };
    console.log(
      `[meal-enrichment] plan complete days=${days.length} items=${days.reduce((n, d) => n + d.meals.reduce((m, meal) => m + meal.items.length, 0), 0)} targetKcal=${targetKcal}`,
    );
    return enriched;
  }

  if (constrained?.meals?.length) {
    const meals = [];
    for (const meal of constrained.meals) {
      const items = await enrichItems(meal.items || [], 1, meal);
      meals.push({ ...meal, items });
    }
    const scaled = scaleDayMeals({ day: 1, dayName: 'Monday', meals }, targetKcal);
    return {
      ...constrained,
      meals: scaled.meals,
      countryCode: ctx.countryCode,
      countryName: ctx.countryName,
      totalKcal: targetKcal,
      verifiedLibraryConstrained: true,
    };
  }

  return constrained;
}

export function flattenDietMeals(diet) {
  const rows = [];
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        rows.push({
          day: day.day,
          dayName: day.dayName,
          mealSlot: meal.name,
          name: item.name || item.food,
          calories: item.calories ?? item.kcal,
          protein: item.protein,
          carbs: item.carbs,
          fats: item.fats ?? item.fat,
          imageUrl: item.imageUrl ?? null,
          youtubeUrl: item.youtubeUrl ?? null,
          youtubeVideoId: item.youtubeVideoId ?? null,
          verifiedDishId: item.verifiedDishId ?? null,
          canonicalName: item.canonicalName ?? null,
          instructions: item.instructions ?? item.recipeSteps ?? [],
          source: item.source ?? item.enrichmentSource ?? 'unknown',
          matchedDish: item.matchedDish ?? null,
          mealCategory: item.mealCategory ?? null,
          mealArea: item.mealArea ?? null,
        });
      }
    }
  }
  return rows;
}

const VALID_MEAL_MATCH_TYPES = new Set(['exact', 'alias', 'country', 'high_confidence', 'none']);
const INVALID_MEAL_MATCH_TYPES = new Set(['fuzzy', 'category', 'guaranteed', 'catalog', 'catalog-slot', 'keyword']);

function isAcceptableMealMatchType(matchType) {
  if (!matchType || matchType === 'none') return true;
  if (INVALID_MEAL_MATCH_TYPES.has(matchType)) return false;
  return VALID_MEAL_MATCH_TYPES.has(matchType);
}

export function dietNeedsEnrichment(diet) {
  if (!diet?.days?.length) return true;
  for (const day of diet.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if ((item.enrichmentVersion ?? 0) < ENRICHMENT_VERSION) return true;
        if (item.mediaMissing) {
          if (!item.youtubeSearchUrl && !item.recipeWatchUrl) return true;
          continue;
        }
        if (!item?.imageUrl) return true;
        if (!item?.source && !item?.enrichmentSource) return true;
        if (!item.youtubeSearchUrl && !item.recipeWatchUrl) return true;
        if (item.source === 'themealdb' && !item.mediaMatched) return true;
        if (String(item.imageUrl).includes('picsum.photos')) return true;
        if (item.mediaMatched && !isAcceptableMealMatchType(item.matchType)) return true;
        if (item.matchType === 'catalog-slot') return true;
        if (item.source === 'fallback') return true;
        const steps = item.recipeSteps?.length || item.instructions?.length;
        if (!steps) return true;
      }
    }
  }
  return false;
}
