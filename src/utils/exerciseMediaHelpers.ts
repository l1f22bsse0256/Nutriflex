import { lookupYouTubeId } from './exerciseYouTubeLookup';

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

export function isGenericExerciseImage(url?: string | null): boolean {
  if (!url) return true;
  if (url.includes('picsum.photos/seed/nutriflex-')) return true;
  return GENERIC_IMAGE_MARKERS.some((marker) => url.includes(marker));
}

export function youtubeThumbnailUrl(videoId?: string | null): string | null {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

/** Deterministic poster from exercise name — mirrors backend fallback. */
export function exerciseSpecificFallbackImage(name: string): string {
  const yt = lookupYouTubeId(name);
  const thumb = youtubeThumbnailUrl(yt);
  if (thumb) return thumb;
  return 'https://img.youtube.com/vi/njeZ29umqVE/hqdefault.jpg';
}

/**
 * Prefer backend-enriched URLs; only re-derive when missing or generic.
 * Never override a valid exercise.imageUrl with a shared YouTube poster.
 */
export function resolveExerciseImage(
  exerciseName: string,
  imageUrl?: string | null,
  thumbnailUrl?: string | null,
  youtubeVideoId?: string | null,
): string {
  if (imageUrl && !isGenericExerciseImage(imageUrl)) return imageUrl;
  if (thumbnailUrl && !isGenericExerciseImage(thumbnailUrl)) return thumbnailUrl;
  const ytThumb = youtubeThumbnailUrl(youtubeVideoId);
  if (ytThumb) return ytThumb;
  return exerciseSpecificFallbackImage(exerciseName);
}
