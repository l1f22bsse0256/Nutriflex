import type { DietFoodItem } from '../services/api';
import { resolveMealTutorialUrl as buildTutorialUrl, resolveYouTubeVideoId } from './youtube';

export const MEAL_ENRICHMENT_VERSION = 12;

export function isMealMediaMissing(item: DietFoodItem): boolean {
  return Boolean(item.mediaMissing);
}

/** Production: only verified-library items with a dish id are trusted. */
export function isVerifiedMealMedia(item: DietFoodItem): boolean {
  if (item.mediaMissing) return false;
  return (
    item.source === 'verified-library' &&
    Boolean(item.verifiedDishId) &&
    item.matchType === 'exact' &&
    item.verified !== false
  );
}

export function hasVerifiedMealVideo(item: DietFoodItem): boolean {
  if (item.mediaMissing) return false;
  return Boolean(resolveYouTubeVideoId(item.youtubeVideoId, item.youtubeUrl, item.recipeVideoUrl));
}

/** Search URL only — never a watch URL masquerading as search. */
export function getMealYoutubeSearchUrl(item: DietFoodItem): string | null {
  if (item.youtubeSearchUrl) return item.youtubeSearchUrl;
  return buildTutorialUrl(
    String(item.name || item.food || ''),
    null,
    item.youtubeSearchUrl,
    item.countryName,
  );
}

/** Production: use exact imageUrl from verified dish record. */
export function resolveMealImage(item: DietFoodItem): string | null {
  if (item.mediaMissing) return null;
  if (isVerifiedMealMedia(item) && item.imageUrl) return item.imageUrl;
  return item.imageUrl || null;
}

export function resolveMealImageFallback(_item: DietFoodItem, _primary: string | null): string | null {
  return null;
}

export function mealMediaLabel(item: DietFoodItem): string {
  if (item.mediaMissing) return 'Photo unavailable';
  if (isVerifiedMealMedia(item)) return 'Recipe';
  return 'Personalized meal';
}
