import {
  EXERCISE_CANONICAL_ALIASES,
  EXERCISE_YOUTUBE,
  WGER_EXERCISE_ID,
} from '../data/exerciseMediaMaps.js';

export const MEDIA_CACHE_VERSION = 4;

const BLOCKED_YOUTUBE_IDS = new Set(['op9kVnGBbe4', '2yjwXTZQDDg']);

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

export function lookupYouTubeId(name) {
  const hit = lookupMapExact(EXERCISE_YOUTUBE, name);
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

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/** Unique per-exercise fallback — never a shared global placeholder. */
export function exerciseSpecificFallbackImage(name) {
  const key = normalizeKey(name) || 'exercise';
  const seed = `nutriflex-${key.replace(/\s+/g, '-')}-${hashSeed(key)}`;
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/600/400`;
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

  const expectedYt = lookupYouTubeId(exerciseName);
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

  if (actualYt && media.videoUrl) {
    issues.push('wger_remote_video');
  }

  const expectedPoster = youtubeThumbnail(actualYt);
  if (actualYt && expectedPoster && media.imageUrl !== expectedPoster) {
    issues.push('poster_mismatch');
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
