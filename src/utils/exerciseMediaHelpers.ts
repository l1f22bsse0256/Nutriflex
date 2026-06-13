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
  'photo-1498837167922',
];

function normalizeKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function hashSeed(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/** Unique per-exercise fallback image (picsum seed) — not a shared global placeholder. */
export function exerciseSpecificFallbackImage(name: string): string {
  const key = normalizeKey(name) || 'exercise';
  const seed = `nutriflex-${key.replace(/\s+/g, '-')}-${hashSeed(key)}`;
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/600/400`;
}

export function isGenericExerciseImage(url?: string | null): boolean {
  if (!url) return true;
  if (url.includes('picsum.photos/seed/nutriflex-')) return false;
  return GENERIC_IMAGE_MARKERS.some((marker) => url.includes(marker));
}

export function youtubeThumbnailUrl(videoId?: string | null): string | null {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function resolveExerciseImage(
  exerciseName: string,
  imageUrl?: string | null,
  thumbnailUrl?: string | null,
  youtubeVideoId?: string | null,
): string {
  const ytThumb = youtubeThumbnailUrl(youtubeVideoId);
  if (ytThumb) return ytThumb;
  if (imageUrl && !isGenericExerciseImage(imageUrl)) return imageUrl;
  if (thumbnailUrl && !isGenericExerciseImage(thumbnailUrl)) return thumbnailUrl;
  return exerciseSpecificFallbackImage(exerciseName);
}
