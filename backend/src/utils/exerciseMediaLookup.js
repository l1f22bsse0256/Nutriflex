import {
  EXERCISE_CANONICAL_ALIASES,
  EXERCISE_YOUTUBE,
  WGER_EXERCISE_ID,
} from '../data/exerciseMediaMaps.js';

export const MEDIA_CACHE_VERSION = 8;

const BLOCKED_YOUTUBE_IDS = new Set(['op9kVnGBbe4', '2yjwXTZQDDg']);

/** Cardio/strength category → canonical YouTube key in EXERCISE_YOUTUBE */
const EXERCISE_CATEGORY_PATTERNS = [
  { re: /walk|brisk|step/i, key: 'walking' },
  { re: /run|jog|sprint|cardio/i, key: 'running' },
  { re: /swim|pool/i, key: 'swimming' },
  { re: /cycl|bike|spin/i, key: 'cycling' },
  { re: /danc/i, key: 'dancing' },
  { re: /yoga|stretch|mobility|pilates/i, key: 'yoga' },
  { re: /jump|jack/i, key: 'jumping jack' },
  { re: /burpee/i, key: 'burpee' },
  { re: /mountain|climber/i, key: 'mountain climber' },
  { re: /squat|leg press|lunge/i, key: 'squat' },
  { re: /deadlift|rdl|romanian/i, key: 'deadlift' },
  { re: /bench|press|push up|pushup|push-up/i, key: 'bench press' },
  { re: /overhead|shoulder|military/i, key: 'overhead press' },
  { re: /pull up|pullup|chin/i, key: 'pull up' },
  { re: /row|lat pulldown/i, key: 'barbell row' },
  { re: /curl|bicep/i, key: 'bicep curl' },
  { re: /plank|core|abs|crunch/i, key: 'plank' },
  { re: /kettlebell|swing/i, key: 'kettlebell swing' },
];

const GENERIC_IMAGE_MARKERS = [
  'photo-1534438327276',
  'photo-1476480862124',
  'photo-1517836357463',
  'photo-1574680096145',
  'photo-1571019614242',
  'photo-1603287681838',
  'photo-1583454110551',
  'photo-1518611012118',
  'photo-1544367567-0f2fcb009e0b',
];

export function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveCanonicalKey(name) {
  const key = normalizeKey(name);
  if (!key) return key;
  if (EXERCISE_CANONICAL_ALIASES[key]) return EXERCISE_CANONICAL_ALIASES[key];
  return key;
}

export function tokenSet(s) {
  return new Set(normalizeKey(s).split(/\s+/).filter((t) => t.length > 2));
}

export function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.max(ta.size, tb.size);
}

/** Exact map lookup only — never substring-match another exercise. */
export function lookupMapExact(map, name) {
  const key = normalizeKey(name);
  if (!key) return null;
  if (map[key]) return { value: map[key], matchedKey: key };

  const canonical = resolveCanonicalKey(name);
  if (canonical !== key && map[canonical]) {
    return { value: map[canonical], matchedKey: canonical };
  }
  if (map[canonical]) return { value: map[canonical], matchedKey: canonical };

  return null;
}

export function lookupWgerId(name) {
  const hit = lookupMapExact(WGER_EXERCISE_ID, name);
  return hit ? hit.value : null;
}

export function cleanExerciseName(name) {
  return String(name || '')
    .replace(/^\.+/g, '')
    .replace(/\.$/, '')
    .replace(/^(and|or)\s+/i, '')
    .trim();
}

/** Fuzzy YouTube lookup by token overlap against map keys */
export function lookupYouTubeIdFuzzy(name) {
  const cleaned = cleanExerciseName(name);
  const key = normalizeKey(cleaned);
  if (!key) return null;

  let bestKey = null;
  let bestScore = 0;
  for (const mapKey of Object.keys(EXERCISE_YOUTUBE)) {
    const ov = overlapScore(key, mapKey);
    if (ov >= 0.55 && ov > bestScore) {
      bestScore = ov;
      bestKey = mapKey;
    }
    if (key.includes(mapKey) && mapKey.length >= 4 && mapKey.length / key.length > bestScore) {
      bestScore = mapKey.length / key.length;
      bestKey = mapKey;
    }
  }
  return bestKey ? EXERCISE_YOUTUBE[bestKey] : null;
}

export function lookupExerciseCategoryYouTube(name) {
  const text = cleanExerciseName(name).toLowerCase();
  for (const { re, key } of EXERCISE_CATEGORY_PATTERNS) {
    if (re.test(text) && EXERCISE_YOUTUBE[key]) return EXERCISE_YOUTUBE[key];
  }
  return EXERCISE_YOUTUBE.squat || null;
}

/** Resolve demonstration video ID — exact → alias → fuzzy → category */
export function resolveExerciseYouTubeId(name) {
  const cleaned = cleanExerciseName(name);
  const exact = lookupYouTubeId(cleaned) || lookupYouTubeId(name);
  if (exact && !BLOCKED_YOUTUBE_IDS.has(exact)) return exact;
  const fuzzy = lookupYouTubeIdFuzzy(cleaned);
  if (fuzzy && !BLOCKED_YOUTUBE_IDS.has(fuzzy)) return fuzzy;
  const cat = lookupExerciseCategoryYouTube(cleaned);
  if (cat && !BLOCKED_YOUTUBE_IDS.has(cat)) return cat;
  return EXERCISE_YOUTUBE.walking || 'njeZ29umqVE';
}

/** Full offline media bundle for audit + fallback enrichment */
export function resolveExerciseMedia(name) {
  const yt = resolveExerciseYouTubeId(name);
  const thumb = youtubeThumbnail(yt);
  const wger = lookupWgerId(name) || lookupWgerId(cleanExerciseName(name));
  return {
    youtubeVideoId: yt,
    youtubeUrl: verifiedYoutubeUrl(yt),
    videoUrl: verifiedYoutubeUrl(yt),
    imageUrl: thumb,
    thumbnailUrl: thumb,
    wgerId: wger,
    hasVideo: Boolean(yt),
    hasImage: Boolean(thumb || wger),
    hasThumb: Boolean(thumb),
    hasInstructions: true,
    hasMuscles: true,
  };
}

export function lookupYouTubeId(name) {
  const cleaned = cleanExerciseName(name);
  const hit = lookupMapExact(EXERCISE_YOUTUBE, cleaned) || lookupMapExact(EXERCISE_YOUTUBE, name);
  return hit ? hit.value : null;
}

export function extractYoutubeId(url) {
  if (!url) return null;
  const m = String(url).match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m?.[1] ?? null;
}

export function verifiedYoutubeUrl(id) {
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
  return `https://www.youtube.com/watch?v=${id}`;
}

export function youtubeThumbnail(id) {
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

/** Deterministic per-exercise poster — YouTube thumbnail from name lookup, never random picsum. */
export function exerciseSpecificFallbackImage(name) {
  const yt = resolveExerciseYouTubeId(name);
  const thumb = youtubeThumbnail(yt);
  if (thumb) return thumb;
  return youtubeThumbnail(EXERCISE_YOUTUBE.walking) || 'https://img.youtube.com/vi/njeZ29umqVE/hqdefault.jpg';
}

export function isGenericPlaceholder(url) {
  if (!url) return true;
  return GENERIC_IMAGE_MARKERS.some((marker) => url.includes(marker));
}

export function validateExerciseMedia(exerciseName, media) {
  const issues = [];
  if (!media) {
    return { valid: false, issues: ['missing_media'] };
  }

  const key = normalizeKey(exerciseName);
  const matchedKey = normalizeKey(media.matchedName || media.exerciseName || media.name);
  const score = overlapScore(exerciseName, media.matchedName || media.name || exerciseName);

  if (media.source === 'wger' && matchedKey && key !== matchedKey && score < 0.5) {
    const exactMap = String(media.searchResult || '').startsWith('exact-map:');
    if (!exactMap) issues.push('name_mismatch');
  }

  const expectedYt = resolveExerciseYouTubeId(exerciseName);
  const actualYt = media.youtubeVideoId || extractYoutubeId(media.youtubeUrl);
  if (expectedYt && actualYt && expectedYt !== actualYt) {
    issues.push('youtube_mismatch');
  }

  if (actualYt && BLOCKED_YOUTUBE_IDS.has(actualYt)) {
    issues.push('blocked_youtube');
  }

  if (isGenericPlaceholder(media.imageUrl) && media.source !== 'fallback') {
    issues.push('generic_image');
  }

  if ((media.mediaVersion ?? 0) < MEDIA_CACHE_VERSION) {
    issues.push('stale_cache_version');
  }

  if (actualYt && media.videoUrl && !extractYoutubeId(media.videoUrl)) {
    issues.push('wger_remote_video');
  }

  return { valid: issues.length === 0, issues };
}

export function logExerciseMedia(payload) {
  console.log(
    '[exercise-media]',
    JSON.stringify({
      exerciseName: payload.exerciseName ?? payload.name,
      searchResult: payload.searchResult,
      matchedName: payload.matchedName,
      matchedKey: payload.matchedKey,
      imageUrl: payload.imageUrl,
      thumbnailUrl: payload.thumbnailUrl,
      videoUrl: payload.videoUrl,
      youtubeUrl: payload.youtubeUrl,
      youtubeVideoId: payload.youtubeVideoId,
      source: payload.source,
      validated: payload.validated,
      validationIssues: payload.validationIssues,
    }),
  );
}

export function logUnmatched(name, reason, extra = {}) {
  console.warn(`[exercise-media-unmatched] name="${name}" reason=${reason}`, extra);
}
