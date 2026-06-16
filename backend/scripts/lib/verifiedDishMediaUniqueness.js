/**
 * Verified dish library — media conflict audit + strict 1:1 unique assignment.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MEAL_MEDIA_MAP, lookupMealMediaRow, mealYoutubePoster } from '../../src/data/mealMediaMaps.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const POOL_CACHE_PATH = path.join(__dirname, '..', '..', 'src', 'data', 'verifiedDishMediaPool.json');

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

function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared += 1;
  return shared / Math.max(ta.size, tb.size);
}

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] || null;
}

export function posterForId(youtubeVideoId) {
  return `https://img.youtube.com/vi/${youtubeVideoId}/hqdefault.jpg`;
}

/** Collect map assets — one entry per unique youtube ID with best image. */
export function collectMapMediaAssets() {
  const byYt = new Map();
  for (const row of MEAL_MEDIA_MAP) {
    const ids = [row.youtubeId, ...(row.altYoutubeIds || [])].filter(Boolean);
    for (const id of ids) {
      if (byYt.has(id)) continue;
      const imageUrl =
        row.imageUrl && row.youtubeId === id && !row.imageUrl.includes('img.youtube.com')
          ? row.imageUrl
          : posterForId(id);
      byYt.set(id, {
        youtubeVideoId: id,
        imageUrl,
        label: row.label,
        source: 'meal-map',
        scoreBoost: 0.5,
      });
    }
  }
  return [...byYt.values()];
}

/** Fetch TheMealDB recipe media pool (cached to verifiedDishMediaPool.json). */
export async function loadOrFetchMediaPool({ refresh = false } = {}) {
  if (!refresh && fs.existsSync(POOL_CACHE_PATH)) {
    return JSON.parse(fs.readFileSync(POOL_CACHE_PATH, 'utf8'));
  }

  const base = 'https://www.themealdb.com/api/json/v1/1';
  const pairs = [];
  const seenYt = new Set();
  const seenImg = new Set();

  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`TheMealDB fetch failed: ${url}`);
    return res.json();
  }

  for (const l of 'abcdefghijklmnopqrstuvwxyz') {
    const data = await fetchJson(`${base}/search.php?f=${l}`);
    for (const m of data.meals || []) {
      const yt = extractYoutubeId(m.strYoutube);
      const img = m.strMealThumb;
      if (!yt || !img || seenYt.has(yt) || seenImg.has(img)) continue;
      seenYt.add(yt);
      seenImg.add(img);
      pairs.push({
        youtubeVideoId: yt,
        imageUrl: img,
        label: m.strMeal,
        source: 'themealdb',
      });
    }
  }

  const catData = await fetchJson(`${base}/list.php?c=list`);
  for (const c of catData.meals || []) {
    const data = await fetchJson(`${base}/filter.php?c=${encodeURIComponent(c.strCategory)}`);
    for (const m of data.meals || []) {
      const full = await fetchJson(`${base}/lookup.php?i=${m.idMeal}`);
      const meal = full.meals?.[0];
      const yt = extractYoutubeId(meal?.strYoutube);
      const img = meal?.strMealThumb;
      if (!yt || !img || seenYt.has(yt) || seenImg.has(img)) continue;
      seenYt.add(yt);
      seenImg.add(img);
      pairs.push({
        youtubeVideoId: yt,
        imageUrl: img,
        label: meal.strMeal,
        source: 'themealdb',
      });
    }
  }

  const pool = {
    generatedAt: new Date().toISOString(),
    totalPairs: pairs.length,
    pairs,
  };

  fs.mkdirSync(path.dirname(POOL_CACHE_PATH), { recursive: true });
  fs.writeFileSync(POOL_CACHE_PATH, JSON.stringify(pool, null, 2));
  return pool;
}

export function auditMediaConflicts(library) {
  const byImage = new Map();
  const byYoutube = new Map();

  for (const dish of library) {
    const img = dish.imageUrl || '';
    const yt = dish.youtubeVideoId || '';
    if (!byImage.has(img)) byImage.set(img, []);
    byImage.get(img).push(dish);
    if (!byYoutube.has(yt)) byYoutube.set(yt, []);
    byYoutube.get(yt).push(dish);
  }

  const duplicateImageGroups = [...byImage.entries()]
    .filter(([, dishes]) => dishes.length > 1)
    .map(([imageUrl, dishes]) => ({
      imageUrl,
      count: dishes.length,
      dishes: dishes.map((d) => ({ id: d.id, canonicalName: d.canonicalName })),
    }));

  const duplicateYoutubeGroups = [...byYoutube.entries()]
    .filter(([, dishes]) => dishes.length > 1)
    .map(([youtubeVideoId, dishes]) => ({
      youtubeVideoId,
      count: dishes.length,
      dishes: dishes.map((d) => ({ id: d.id, canonicalName: d.canonicalName })),
    }));

  return {
    totalDishes: library.length,
    uniqueImageUrls: byImage.size,
    uniqueYoutubeIds: byYoutube.size,
    duplicateImageGroupCount: duplicateImageGroups.length,
    duplicateYoutubeGroupCount: duplicateYoutubeGroups.length,
    dishesWithDuplicateImage: duplicateImageGroups.reduce((n, g) => n + g.count, 0),
    dishesWithDuplicateYoutube: duplicateYoutubeGroups.reduce((n, g) => n + g.count, 0),
    duplicateImageGroups,
    duplicateYoutubeGroups,
  };
}

function rankCandidates(dishName, assets, usedYt, usedImg) {
  const ranked = [];
  for (const asset of assets) {
    if (usedYt.has(asset.youtubeVideoId) || usedImg.has(asset.imageUrl)) continue;
    const score =
      overlapScore(dishName, asset.label || '') +
      (asset.source === 'meal-map' ? 0.35 : 0) +
      (lookupMealMediaRow(dishName)?.youtubeId === asset.youtubeVideoId ? 0.5 : 0);
    if (score > 0) ranked.push({ ...asset, score });
  }
  ranked.sort((a, b) => b.score - a.score);
  return ranked;
}

/**
 * Assign strictly unique imageUrl + youtubeVideoId to every dish.
 * @returns {{ library, assignments, unresolved }}
 */
export function assignStrictUniqueMedia(library, mediaPool) {
  const mapAssets = collectMapMediaAssets();
  const poolAssets = (mediaPool?.pairs || []).map((p) => ({ ...p, scoreBoost: 0 }));
  const allAssets = [...mapAssets, ...poolAssets];

  const usedYt = new Set();
  const usedImg = new Set();
  const assignments = [];
  const unresolved = [];

  const sorted = [...library].sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));

  for (const dish of sorted) {
    let picked = rankCandidates(dish.canonicalName, allAssets, usedYt, usedImg)[0];

    if (!picked) {
      for (const asset of allAssets) {
        if (usedYt.has(asset.youtubeVideoId) || usedImg.has(asset.imageUrl)) continue;
        picked = { ...asset, score: 0 };
        break;
      }
    }

    if (!picked) {
      unresolved.push(dish.canonicalName);
      continue;
    }

    dish.youtubeVideoId = picked.youtubeVideoId;
    dish.imageUrl = picked.imageUrl;
    dish.youtubeCandidates = [picked.youtubeVideoId];
    dish.mediaLabel = picked.label || dish.canonicalName;
    dish.mediaSource = picked.source || 'assigned';

    usedYt.add(picked.youtubeVideoId);
    usedImg.add(picked.imageUrl);

    assignments.push({
      id: dish.id,
      canonicalName: dish.canonicalName,
      youtubeVideoId: picked.youtubeVideoId,
      imageUrl: picked.imageUrl,
      source: picked.source,
      relevanceScore: Number(picked.score?.toFixed(3) || 0),
    });
  }

  return { library: sorted, assignments, unresolved };
}

export function validateStrictUniqueness(library) {
  const audit = auditMediaConflicts(library);
  const errors = [];

  if (audit.duplicateImageGroupCount > 0) {
    errors.push(`${audit.duplicateImageGroupCount} duplicate imageUrl groups (${audit.dishesWithDuplicateImage} dishes)`);
  }
  if (audit.duplicateYoutubeGroupCount > 0) {
    errors.push(`${audit.duplicateYoutubeGroupCount} duplicate youtubeVideoId groups (${audit.dishesWithDuplicateYoutube} dishes)`);
  }
  for (const dish of library) {
    if (!dish.imageUrl) errors.push(`missing imageUrl: ${dish.canonicalName}`);
    if (!dish.youtubeVideoId) errors.push(`missing youtubeVideoId: ${dish.canonicalName}`);
  }

  return { pass: errors.length === 0, errors, audit };
}

export function buildConflictReport(library, { afterFix = false } = {}) {
  const audit = auditMediaConflicts(library);
  const recommendations = [];

  for (const group of audit.duplicateYoutubeGroups) {
    recommendations.push({
      type: 'duplicate_youtubeVideoId',
      sharedId: group.youtubeVideoId,
      affectedDishes: group.dishes,
      recommendation: 'Assign each dish a unique youtubeVideoId from verifiedDishMediaPool or meal-map alts',
    });
  }
  for (const group of audit.duplicateImageGroups) {
    recommendations.push({
      type: 'duplicate_imageUrl',
      sharedUrl: group.imageUrl,
      affectedDishes: group.dishes,
      recommendation: 'Assign each dish a unique imageUrl (TheMealDB thumb or unique YouTube poster)',
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    stage: afterFix ? 'after_unique_assignment' : 'before_fix',
    ...audit,
    recommendations,
    strictUniquenessPass:
      audit.duplicateImageGroupCount === 0 && audit.duplicateYoutubeGroupCount === 0,
  };
}
