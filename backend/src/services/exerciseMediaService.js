import { DATASET_EXERCISE_NAMES, EXERCISE_YOUTUBE, EXERCISE_YOUTUBE_ALTS, exerciseImageForKey } from '../data/exerciseMediaMaps.js';
import { getCachedExerciseMedia, saveCachedExerciseMedia } from './exerciseMediaRepo.js';
import { syncWorkoutForDay } from './weekPlanBuilder.js';
import {
  MEDIA_CACHE_VERSION,
  exerciseSpecificFallbackImage,
  extractYoutubeId,
  isGenericPlaceholder,
  logExerciseMedia,
  logUnmatched,
  lookupWgerId,
  lookupYouTubeId,
  normalizeKey,
  cleanExerciseName,
  overlapScore,
  resolveCanonicalKey,
  resolveExerciseYouTubeId,
  validateExerciseMedia,
  verifiedYoutubeUrl,
  youtubeThumbnail,
} from '../utils/exerciseMediaLookup.js';

const WGER_API = 'https://wger.de/api/v2';
const memoryCache = new Map();

function formatExerciseDisplayName(name) {
  const cleaned = cleanExerciseName(name);
  if (!cleaned) return 'Exercise';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function buildSearchTerms(name) {
  const normalized = normalizeKey(name);
  const canonical = normalizeKey(name);
  const terms = [normalized, canonical, name.trim()];
  const tokens = normalized.split(/\s+/).filter((t) => t.length > 2);
  if (tokens.length >= 2) terms.push(tokens.join(' '));
  return [...new Set(terms.filter(Boolean))];
}

function parseInstructions(text) {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12)
    .slice(0, 8);
}

function inferInstructions(name, muscles) {
  const n = normalizeKey(name);
  if (/squat|lunge|leg/.test(n)) {
    return [
      'Feet shoulder-width, brace your core',
      'Sit hips back with chest up',
      'Keep knees tracking over toes',
      'Drive through heels to stand',
    ];
  }
  if (/bench|press|push|shoulder|overhead/.test(n)) {
    return [
      'Set a stable base and tighten your core',
      'Control the lowering phase',
      'Press smoothly without locking elbows harshly',
      'Breathe out on exertion',
    ];
  }
  if (/deadlift|row|pull|curl|back/.test(n)) {
    return [
      'Maintain a neutral spine throughout',
      'Hinge at the hips for pulling movements',
      'Squeeze shoulder blades on back exercises',
      'Use a full controlled range of motion',
    ];
  }
  if (/walk|jog|run|cardio|swim|dance|cycle|bike/.test(n)) {
    return [
      'Warm up for 3–5 minutes before starting',
      'Maintain steady breathing and posture',
      'Stay within your target heart-rate zone',
      'Cool down and stretch after the session',
    ];
  }
  if (/yoga|stretch|mobility|plank|core|jack|burpee|climber/.test(n)) {
    return [
      'Move slowly with controlled breathing',
      'Stop if you feel sharp pain',
      'Keep core engaged and spine neutral',
      'Hold positions with steady form',
    ];
  }
  return [
    `Set up safely for ${name}`,
    'Use controlled tempo on every rep',
    `Focus on ${muscles || 'proper muscle engagement'}`,
    'Stop if form breaks down',
  ];
}

async function fetchWgerExerciseSearch(term) {
  try {
    const url = `${WGER_API}/exercise/?language=2&term=${encodeURIComponent(term)}&limit=20`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch {
    return [];
  }
}

async function fetchWgerExerciseInfo(id) {
  const cacheKey = `info-${id}`;
  if (memoryCache.has(cacheKey)) return memoryCache.get(cacheKey);
  try {
    const res = await fetch(`${WGER_API}/exerciseinfo/${id}/`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      memoryCache.set(cacheKey, null);
      return null;
    }
    const data = await res.json();
    memoryCache.set(cacheKey, data);
    return data;
  } catch {
    memoryCache.set(cacheKey, null);
    return null;
  }
}

async function fetchWgerImagesFromApi(exerciseId) {
  const cacheKey = `images-${exerciseId}`;
  if (memoryCache.has(cacheKey)) return memoryCache.get(cacheKey);
  try {
    const res = await fetch(`${WGER_API}/exerciseimage/?exercise=${exerciseId}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      memoryCache.set(cacheKey, null);
      return null;
    }
    const data = await res.json();
    const main = data.results?.find((img) => img.is_main) || data.results?.[0];
    const url = main?.image || null;
    memoryCache.set(cacheKey, url);
    return url;
  } catch {
    memoryCache.set(cacheKey, null);
    return null;
  }
}

function pickWgerImage(info) {
  const images = info?.images || [];
  const main = images.find((img) => img.is_main) || images[0];
  return main?.image || null;
}

function pickWgerVideo(info) {
  const videos = info?.videos || [];
  const main = videos.find((v) => v.is_main) || videos[0];
  return main?.video || null;
}

function pickWgerMuscles(info) {
  const muscles = (info?.muscles || []).map((m) => m.name_en || m.name).filter(Boolean);
  return muscles.length ? muscles.join(' · ') : null;
}

function pickWgerEquipment(info) {
  const items = (info?.equipment || []).map((e) => e.name).filter(Boolean);
  return items.length ? items.join(', ') : 'Bodyweight / gym basics';
}

function pickWgerDifficulty(info) {
  const map = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
  return map[info?.category?.id] || 'Beginner';
}

function pickWgerDescription(info) {
  const en = (info?.translations || []).find((t) => t.language === 2);
  return en?.description || '';
}

function pickWgerName(info, fallback) {
  const en = (info?.translations || []).find((t) => t.language === 2);
  return en?.name || info?.name || fallback;
}

async function resolveExerciseImage(name, wgerId, info, ytId) {
  const fromInfo = pickWgerImage(info);
  if (fromInfo) return fromInfo;
  if (wgerId) {
    const fromApi = await fetchWgerImagesFromApi(wgerId);
    if (fromApi) return fromApi;
  }
  const thumb = youtubeThumbnail(ytId);
  if (thumb) return thumb;
  return exerciseSpecificFallbackImage(name);
}

function finalizeMediaDoc(exerciseName, partial) {
  const youtubeVideoId =
    partial.youtubeVideoId ||
    resolveExerciseYouTubeId(exerciseName) ||
    extractYoutubeId(partial.youtubeUrl);
  const youtubeUrl = partial.youtubeUrl || verifiedYoutubeUrl(youtubeVideoId);
  const ytPoster = youtubeThumbnail(youtubeVideoId);
  const imageUrl =
    ytPoster ||
    partial.imageUrl ||
    partial.thumbnailUrl ||
    exerciseSpecificFallbackImage(exerciseName);
  const thumbnailUrl = ytPoster || partial.thumbnailUrl || imageUrl;
  const videoUrl = youtubeVideoId ? null : partial.videoUrl || null;

  const doc = {
    exerciseName,
    name: exerciseName,
    matchedName: partial.matchedName || exerciseName,
    matchedKey: partial.matchedKey || normalizeKey(exerciseName),
    imageUrl,
    thumbnailUrl,
    videoUrl,
    youtubeUrl,
    youtubeVideoId: youtubeVideoId || null,
    instructions: partial.instructions?.length ? partial.instructions : inferInstructions(exerciseName, partial.targetMuscles),
    targetMuscles: partial.targetMuscles,
    equipment: partial.equipment || 'Bodyweight / gym basics',
    difficulty: partial.difficulty || 'Beginner',
    source: partial.source || 'fallback',
    searchResult: partial.searchResult || 'unknown',
    wgerId: partial.wgerId ?? null,
    mediaVersion: MEDIA_CACHE_VERSION,
  };

  const validation = validateExerciseMedia(exerciseName, doc);
  doc.validated = validation.valid;
  doc.validationIssues = validation.issues;
  return doc;
}

/** Search wger + exact YouTube map for exercise media */
export async function searchExercise(name) {
  const normalized = normalizeKey(name);
  if (!normalized) return null;

  let searchResult = 'none';
  let wgerId = lookupWgerId(name);
  let matchedName = name;
  let matchedKey = normalized;

  if (wgerId) {
    searchResult = `exact-map:wger:${wgerId}`;
  } else {
    for (const term of buildSearchTerms(name)) {
      const results = await fetchWgerExerciseSearch(term);
      if (!results.length) continue;
      searchResult = `wger-search:${term}:${results.length}`;
      let best = null;
      let bestScore = 0;
      for (const row of results) {
        const label = row.name || row.name_en || '';
        const score = overlapScore(name, label);
        const exact = normalizeKey(label) === normalized;
        if (exact && row.id) {
          best = row;
          bestScore = 1;
          break;
        }
        if (score > bestScore) {
          bestScore = score;
          best = row;
        }
      }
      if (best?.id && bestScore >= 0.65) {
        wgerId = best.id;
        matchedName = best.name || name;
        matchedKey = normalizeKey(matchedName);
        break;
      }
    }
  }

  const ytId = lookupYouTubeId(name);

  if (wgerId) {
    const info = await fetchWgerExerciseInfo(wgerId);
    const resolvedName = pickWgerName(info, matchedName);
    const resolvedYt = lookupYouTubeId(name) || ytId;
    const youtubeUrl = verifiedYoutubeUrl(resolvedYt);
    const wgerImage = await resolveExerciseImage(name, wgerId, info, resolvedYt);
    const imageUrl = youtubeThumbnail(resolvedYt) || wgerImage;
    const instructions = parseInstructions(pickWgerDescription(info));
    const targetMuscles = pickWgerMuscles(info) || undefined;

    return finalizeMediaDoc(name, {
      matchedName: resolvedName,
      matchedKey: normalizeKey(resolvedName),
      imageUrl,
      videoUrl: null,
      youtubeUrl,
      youtubeVideoId: resolvedYt,
      instructions: instructions.length ? instructions : inferInstructions(name, targetMuscles),
      targetMuscles,
      equipment: pickWgerEquipment(info),
      difficulty: pickWgerDifficulty(info),
      source: resolvedYt ? 'youtube' : 'wger',
      searchResult,
      wgerId,
    });
  }

  if (ytId) {
    return finalizeMediaDoc(name, {
      matchedName: name,
      matchedKey: normalized,
      imageUrl: youtubeThumbnail(ytId) || exerciseSpecificFallbackImage(name),
      videoUrl: null,
      youtubeUrl: verifiedYoutubeUrl(ytId),
      youtubeVideoId: ytId,
      instructions: inferInstructions(name),
      targetMuscles: undefined,
      equipment: 'Bodyweight / gym basics',
      difficulty: 'Beginner',
      source: 'youtube',
      searchResult: `exact-map:youtube:${ytId}`,
      wgerId: null,
    });
  }

  return null;
}

function buildFallbackExercise(exercise) {
  logUnmatched(exercise.name, 'no wger/youtube match');
  const targetMuscles = exercise.muscles || exercise.targetMuscles || 'Full body';
  const ytId = resolveExerciseYouTubeId(exercise.name);
  return finalizeMediaDoc(exercise.name, {
    matchedName: exercise.name,
    matchedKey: normalizeKey(exercise.name),
    imageUrl: youtubeThumbnail(ytId) || exerciseSpecificFallbackImage(exercise.name),
    videoUrl: null,
    youtubeUrl: verifiedYoutubeUrl(ytId),
    youtubeVideoId: ytId,
    instructions: inferInstructions(exercise.name, targetMuscles),
    targetMuscles,
    equipment: exercise.equipment || 'Bodyweight / gym basics',
    difficulty: exercise.level || exercise.difficulty || 'Beginner',
    source: ytId ? 'youtube' : 'fallback',
    searchResult: ytId ? `exact-map:youtube:${ytId}` : 'exercise-specific-fallback',
    wgerId: null,
  });
}

/** Enrich one exercise with cached media lookup */
export async function enrichExercise(exercise, ctx = {}) {
  const nameKey = normalizeKey(exercise.name);
  if (!nameKey) return exercise;

  let cached = memoryCache.get(nameKey);
  if (!cached) {
    cached = await getCachedExerciseMedia(nameKey);
    if (cached) memoryCache.set(nameKey, cached);
  }

  let media = cached;
  const validation = validateExerciseMedia(exercise.name, media);
  const expectedYt = resolveExerciseYouTubeId(exercise.name);
  const legacyWgerVideo =
    media?.videoUrl &&
    /wger\.de|\/videos\/\d+\//i.test(String(media.videoUrl)) &&
    !extractYoutubeId(media.videoUrl);
  const needsRefresh =
    !media ||
    !validation.valid ||
    media.source === 'fallback' ||
    isGenericPlaceholder(media.imageUrl) ||
    legacyWgerVideo ||
    (expectedYt && media.youtubeVideoId !== expectedYt) ||
    (!media.youtubeVideoId && !expectedYt) ||
    (media.mediaVersion ?? 0) < MEDIA_CACHE_VERSION;

  if (needsRefresh) {
    media = await searchExercise(exercise.name);
    if (!media) media = buildFallbackExercise({ ...exercise, ...ctx });
    memoryCache.set(nameKey, media);
    await saveCachedExerciseMedia(nameKey, media).catch(() => {});
  }

  logExerciseMedia({
    exerciseName: exercise.name,
    searchResult: media.searchResult,
    matchedName: media.matchedName,
    matchedKey: media.matchedKey,
    imageUrl: media.imageUrl,
    thumbnailUrl: media.thumbnailUrl,
    videoUrl: media.videoUrl,
    youtubeUrl: media.youtubeUrl,
    youtubeVideoId: media.youtubeVideoId,
    source: media.source,
    validated: media.validated,
    validationIssues: media.validationIssues,
  });

  return {
    ...exercise,
    name: exercise.name,
    imageUrl: media.imageUrl,
    thumbnailUrl: media.thumbnailUrl,
    videoUrl: media.youtubeVideoId ? verifiedYoutubeUrl(media.youtubeVideoId) : media.videoUrl,
    youtubeUrl: media.youtubeUrl,
    youtubeVideoId: media.youtubeVideoId || extractYoutubeId(media.youtubeUrl),
    instructions: media.instructions || [],
    targetMuscles: media.targetMuscles || exercise.muscles || exercise.targetMuscles,
    equipment: media.equipment || exercise.equipment || ctx.equipment,
    difficulty: media.difficulty || exercise.level || exercise.difficulty || 'Beginner',
    muscles: media.targetMuscles || exercise.muscles,
    level: media.difficulty || exercise.level,
    mediaSource: media.source,
    source: media.source,
    searchResult: media.searchResult,
    mediaVersion: media.mediaVersion ?? MEDIA_CACHE_VERSION,
    matchedName: media.matchedName,
    wgerId: media.wgerId,
  };
}

async function enrichExerciseList(exercises, ctx) {
  const out = [];
  for (const ex of exercises || []) {
    out.push(await enrichExercise(ex, ctx));
  }
  return out;
}

/** Pick a YouTube ID unique among other exercise types in this plan. */
function pickUniqueYouTubeId(exerciseName, usedByOtherTypes) {
  const canonical = resolveCanonicalKey(exerciseName);
  const candidates = [];
  const primary = resolveExerciseYouTubeId(exerciseName);
  if (primary) candidates.push(primary);
  for (const id of EXERCISE_YOUTUBE_ALTS[canonical] || []) {
    if (!candidates.includes(id)) candidates.push(id);
  }
  for (const id of candidates) {
    if (id && !usedByOtherTypes.has(id)) return id;
  }
  return primary || candidates[0] || null;
}

/** Enrich every exercise in active workout + 7-day week — unique media per exercise type */
export async function enrichWorkoutPlan(plan) {
  if (!plan?.workout) return plan;

  const ctx = { equipment: plan.workout.equipment || 'Gym basics' };
  /** Reuse exact media when the same exercise appears on multiple days */
  const mediaByCanonical = new Map();
  /** YouTube IDs assigned to other exercise types (not reused across different exercises) */
  const youtubeByCanonical = new Map();
  const usedImageUrls = new Set();

  async function enrichUnique(ex, slotKey) {
    const canonical = resolveCanonicalKey(ex.name);

    if (mediaByCanonical.has(canonical)) {
      const cached = mediaByCanonical.get(canonical);
      return { ...ex, ...cached, name: formatExerciseDisplayName(ex.name), done: ex.done };
    }

    let enriched = await enrichExercise(ex, ctx);
    const mappedYt = resolveExerciseYouTubeId(ex.name);
    let yt =
      mappedYt ||
      enriched.youtubeVideoId ||
      extractYoutubeId(enriched.videoUrl) ||
      extractYoutubeId(enriched.youtubeUrl);

    const takenByOther = new Set(
      [...youtubeByCanonical.entries()]
        .filter(([key]) => key !== canonical)
        .map(([, id]) => id),
    );
    if (!yt || takenByOther.has(yt)) {
      yt = pickUniqueYouTubeId(ex.name, takenByOther);
    }

    let img =
      exerciseImageForKey(canonical, yt) ||
      enriched.imageUrl ||
      youtubeThumbnail(yt);
    if (!img || isGenericPlaceholder(img)) {
      img = youtubeThumbnail(yt) || exerciseSpecificFallbackImage(canonical);
    }
    if (usedImageUrls.has(img)) {
      const altYt = pickUniqueYouTubeId(ex.name, new Set([...youtubeByCanonical.values()]));
      if (altYt && altYt !== yt) {
        yt = altYt;
        img = exerciseImageForKey(canonical, yt) || youtubeThumbnail(yt) || exerciseSpecificFallbackImage(canonical);
      }
    }

    const ytUrl = verifiedYoutubeUrl(yt);
    const mediaSource =
      resolveExerciseYouTubeId(ex.name) === yt ? enriched.mediaSource || 'youtube' : 'map-unique';
    const media = {
      imageUrl: img,
      thumbnailUrl: youtubeThumbnail(yt) || img,
      youtubeVideoId: yt,
      youtubeUrl: ytUrl,
      videoUrl: ytUrl,
      instructions: enriched.instructions,
      targetMuscles: enriched.targetMuscles || ex.muscles || ex.targetMuscles,
      equipment: enriched.equipment || ex.equipment || ctx.equipment,
      difficulty: enriched.difficulty || ex.level || ex.difficulty || 'Beginner',
      muscles: enriched.targetMuscles || ex.muscles,
      level: enriched.difficulty || ex.level,
      mediaSource,
      source: mediaSource,
      searchResult: enriched.searchResult || `plan-enriched:${canonical}`,
      mediaVersion: enriched.mediaVersion ?? MEDIA_CACHE_VERSION,
      matchedName: enriched.matchedName || ex.name,
      wgerId: enriched.wgerId,
    };

    mediaByCanonical.set(canonical, media);
    if (yt) youtubeByCanonical.set(canonical, yt);
    if (img) usedImageUrls.add(img);

    return { ...enriched, ...media, name: formatExerciseDisplayName(ex.name), done: ex.done };
  }

  let workoutWeek = plan.workoutWeek;
  if (workoutWeek?.days?.length) {
    const days = [];
    for (const day of workoutWeek.days) {
      const exercises = [];
      for (let i = 0; i < (day.exercises || []).length; i++) {
        const ex = day.exercises[i];
        exercises.push(
          await enrichUnique(ex, `${day.day}-${i}-${normalizeKey(ex.name)}`),
        );
      }
      days.push({ ...day, exercises });
    }
    workoutWeek = { ...workoutWeek, days };
  }

  const dayIndex = plan.workout.dayIndex ?? 0;
  const workout = workoutWeek?.days?.length
    ? syncWorkoutForDay({ ...plan, workoutWeek }, dayIndex)
    : {
        ...plan.workout,
        exercises: await Promise.all(
          (plan.workout.exercises || []).map((ex, i) =>
            enrichUnique(ex, `w-${i}-${normalizeKey(ex.name)}`),
          ),
        ),
      };

  console.log(
    `[exercise-media] plan enriched types=${mediaByCanonical.size} days=${workoutWeek?.days?.length ?? 0}`,
  );

  return { ...plan, workout, workoutWeek };
}

/** Warm Mongo exercise_media cache for dataset + common exercises */
export async function warmExerciseMediaCache(names = DATASET_EXERCISE_NAMES) {
  const unique = [...new Set(names.map((n) => String(n).trim()).filter(Boolean))];
  let enriched = 0;
  let failed = 0;
  const results = [];

  for (const name of unique) {
    try {
      const stub = { name, muscles: 'Strength', level: 'Beginner' };
      const media = (await searchExercise(name)) || buildFallbackExercise(stub);
      const key = normalizeKey(name);
      memoryCache.set(key, media);
      await saveCachedExerciseMedia(key, media);
      enriched++;
      results.push({ name, source: media.source, validated: media.validated });
    } catch (e) {
      failed++;
      logUnmatched(name, e.message);
    }
  }

  return { total: unique.length, enriched, failed, results };
}

export function flattenWorkoutExercises(plan) {
  const rows = [];
  for (const day of plan?.workoutWeek?.days || [
    { day: 1, dayName: plan?.workout?.dayName || 'Today', exercises: plan?.workout?.exercises || [] },
  ]) {
    for (const ex of day.exercises || []) {
      rows.push({
        day: day.day,
        dayName: day.dayName,
        exerciseName: ex.name,
        name: ex.name,
        imageUrl: ex.imageUrl ?? null,
        thumbnailUrl: ex.thumbnailUrl ?? null,
        videoUrl: ex.videoUrl ?? null,
        youtubeUrl: ex.youtubeUrl ?? null,
        youtubeVideoId: ex.youtubeVideoId ?? extractYoutubeId(ex.youtubeUrl) ?? null,
        instructions: ex.instructions ?? [],
        targetMuscles: ex.targetMuscles ?? ex.muscles ?? null,
        equipment: ex.equipment ?? null,
        difficulty: ex.difficulty ?? ex.level ?? null,
        sets: ex.sets,
        reps: ex.reps,
        source: ex.mediaSource ?? ex.source ?? 'unknown',
        searchResult: ex.searchResult ?? null,
        mediaVersion: ex.mediaVersion ?? MEDIA_CACHE_VERSION,
        matchedName: ex.matchedName ?? null,
      });
    }
  }
  return rows;
}

export { validateExerciseMedia, normalizeKey };
