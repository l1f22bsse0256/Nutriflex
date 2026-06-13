import {
  alignFoodToCountry,
  getMealDbAreasForCountry,
  resolveCountryName,
} from './countryMealDb.js';

const MEAL_DB = 'https://www.themealdb.com/api/json/v1/1';
const lookupCache = new Map();
const searchCache = new Map();

const FOODISH_TAGS = [
  'biryani', 'burger', 'pizza', 'pasta', 'rice', 'chicken', 'fish', 'samosa', 'dosa', 'egg', 'dessert',
];

const STOP_WORDS = new Set([
  'with', 'and', 'the', 'for', 'style', 'light', 'small', 'moderate', 'grilled', 'steamed', 'baked',
]);

/** HTTPS food photo when TheMealDB has no verified match */
export function foodishImageUrl(food) {
  const n = String(food || '').toLowerCase();
  let tag = 'rice';
  for (const t of FOODISH_TAGS) {
    if (n.includes(t)) {
      tag = t;
      break;
    }
  }
  let hash = 0;
  for (let i = 0; i < n.length; i++) hash = (hash + n.charCodeAt(i)) % 9;
  return `https://foodish-api.com/images/${tag}/${tag}${hash + 1}.jpg`;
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

function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.max(ta.size, tb.size);
}

function cleanMealName(name) {
  return String(name || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywordQueries(name) {
  const clean = cleanMealName(name);
  const words = clean.split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
  const queries = new Set([clean]);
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
    if (preferredAreas.includes(m.strArea)) score += 25;
    if (m.strMealThumb) score += 10;
    if (m.strYoutube) score += 5;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }

  if (best && bestScore >= 35) {
    return { meal: best, matchType: 'keyword', score: bestScore };
  }
  return null;
}

/** Only use TheMealDB media when the match is trustworthy for this country. */
function isTrustedMealMatch(match, preferredAreas = []) {
  if (!match?.meal) return false;
  if (match.matchType === 'exact') return true;
  const area = match.meal.strArea;
  if (match.score >= 75 && preferredAreas.includes(area)) return true;
  if (match.score >= 90) return true;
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

  if (!match) {
    let bestKeywordMatch = null;
    for (const kw of extractKeywordQueries(mealName)) {
      const results = await searchMeal(kw);
      if (results.length) lastSearchResult = `keyword:${kw}:${results.length}`;
      const hit = findBestMatch(mealName, results, areas);
      if (hit && (!bestKeywordMatch || hit.score > bestKeywordMatch.score)) {
        bestKeywordMatch = hit;
      }
    }
    if (bestKeywordMatch) match = bestKeywordMatch;
  }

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

  const dbYoutube = verifiedYoutubeUrl(fullMeal?.strYoutube);
  const youtubeUrl = meta.useTheMealDbMedia ? dbYoutube : null;
  const youtubeSearchUrlValue = youtubeUrl
    ? null
    : meta.youtubeSearchUrl || youtubeSearchUrl(mealName, meta.countryName);

  const imageUrl = meta.useTheMealDbMedia && fullMeal?.strMealThumb
    ? fullMeal.strMealThumb
    : foodishImageUrl(mealName);
  const source = meta.useTheMealDbMedia && fullMeal?.strMealThumb ? 'themealdb' : 'fallback';

  const enriched = {
    ...item,
    food: displayName,
    name: displayName,
    kcal: Number(item.kcal ?? item.calories ?? 0),
    calories: Number(item.kcal ?? item.calories ?? 0),
    protein: Number(item.protein ?? 0),
    carbs: Number(item.carbs ?? 0),
    fat: Number(item.fat ?? item.fats ?? 0),
    fats: Number(item.fat ?? item.fats ?? 0),
    imageUrl,
    youtubeUrl,
    youtubeSearchUrl: youtubeSearchUrlValue,
    instructions,
    recipeSteps: instructions,
    recipeVideoUrl: youtubeUrl,
    recipeWatchUrl: youtubeUrl || youtubeSearchUrlValue,
    recipeEmbedUrl: youtubeEmbedFromWatch(youtubeUrl),
    mealCategory: fullMeal?.strCategory || null,
    mealArea: fullMeal?.strArea || null,
    matchedDish: fullMeal?.strMeal || meta.looseMatchedDish || null,
    matchType: meta.matchType || null,
    source,
    enrichmentSource: source,
    imageFallback: source === 'fallback',
    mediaMatched: source === 'themealdb',
    countryCode: meta.countryCode,
    countryName: meta.countryName,
  };

  logEnrichment({
    mealName,
    searchResult: meta.lastSearchResult,
    matchedDish: enriched.matchedDish,
    imageUrl: enriched.imageUrl,
    youtubeUrl: enriched.youtubeUrl,
    source: enriched.source,
    matchType: meta.matchType,
  });

  return enriched;
}

/** Enrich a single diet item via TheMealDB → Foodish fallback */
export async function enrichMeal(item, ctx = {}) {
  const countryCode = ctx.countryCode || 'PK';
  const countryName = resolveCountryName(countryCode, ctx.countryName);
  const alignedName = ctx.skipNameAlign
    ? item.food
    : alignFoodToCountry(item.food, countryCode, countryName, ctx.slotIndex ?? 0);
  const preferredAreas = getMealDbAreasForCountry(countryCode, countryName);
  const resolved = await resolveMealMatch(alignedName, { countryCode, countryName });
  const trusted = isTrustedMealMatch(resolved, preferredAreas);

  if (trusted && resolved.meal?.idMeal) {
    const full = await lookupMeal(resolved.meal.idMeal);
    if (full?.strMealThumb) {
      return buildEnrichedItem(item, full, {
        mealName: alignedName,
        matchType: resolved.matchType,
        score: resolved.score,
        useTheMealDbMedia: true,
        lastSearchResult: resolved.lastSearchResult,
        countryCode,
        countryName,
      });
    }
  }

  // Fallback — unique Foodish photo per dish; no mismatched YouTube from loose matches
  return buildEnrichedItem(item, null, {
    mealName: alignedName,
    matchType: null,
    useTheMealDbMedia: false,
    lastSearchResult: resolved.lastSearchResult,
    countryCode,
    countryName,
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

/** Enrich every breakfast/lunch/dinner/snack across all 7 days before returning */
export async function enrichDietPlan(diet, profile) {
  const ctx = {
    countryCode: profile?.countryCode || diet.countryCode || 'PK',
    countryName: profile?.countryName || diet.countryName || 'Pakistan',
    skipNameAlign: diet.source === 'country-fallback' || diet.source === 'goal-personalized',
  };

  let slot = 0;
  const enrichItems = async (items) => {
    const out = [];
    for (const item of items) {
      out.push(await enrichMeal(item, { ...ctx, slotIndex: slot++ }));
    }
    return out;
  };

  if (diet?.days?.length) {
    const days = [];
    for (const day of diet.days) {
      const meals = [];
      for (const meal of day.meals || []) {
        const items = await enrichItems(meal.items || []);
        meals.push({ ...meal, items });
      }
      days.push({ ...day, meals });
    }
    const enriched = { ...diet, days, countryCode: ctx.countryCode, countryName: ctx.countryName };
    console.log(
      `[meal-enrichment] plan complete days=${days.length} items=${days.reduce((n, d) => n + d.meals.reduce((m, meal) => m + meal.items.length, 0), 0)}`,
    );
    return enriched;
  }

  if (diet?.meals?.length) {
    const meals = [];
    for (const meal of diet.meals) {
      const items = await enrichItems(meal.items || []);
      meals.push({ ...meal, items });
    }
    return { ...diet, meals, countryCode: ctx.countryCode, countryName: ctx.countryName };
  }

  return diet;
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

export function dietNeedsEnrichment(diet) {
  if (!diet?.days?.length) return true;
  for (const day of diet.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if (!item?.imageUrl) return true;
        if (!item?.source && !item?.enrichmentSource) return true;
        if (item.source === 'fallback' && item.youtubeUrl) return true;
        const steps = item.recipeSteps?.length || item.instructions?.length;
        if (!steps) return true;
        if (!item.youtubeUrl && !item.youtubeSearchUrl && !item.recipeWatchUrl) return true;
      }
    }
  }
  return false;
}
