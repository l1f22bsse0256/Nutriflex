import type { DietFoodItem } from '../services/api';
import { dishSpecificFallbackImage, foodishImageUrl, youtubeMealThumbnail } from './mealImages';
import { extractYouTubeId } from './youtube';

export function resolveMealImage(item: DietFoodItem): string {
  const name = String(item.name || item.food || 'Dish').trim();

  if (item.source === 'themealdb' && item.imageUrl) {
    return item.imageUrl;
  }

  const ytId = extractYouTubeId(item.youtubeUrl || item.recipeVideoUrl);
  const ytPoster = youtubeMealThumbnail(ytId);
  if (ytPoster) return ytPoster;

  if (item.imageUrl) return item.imageUrl;

  return foodishImageUrl(name);
}

export function resolveMealImageFallback(item: DietFoodItem, primary: string): string {
  const name = String(item.name || item.food || 'Dish').trim();
  if (primary !== item.imageUrl && item.imageUrl) return item.imageUrl;
  const alt = foodishImageUrl(name);
  if (alt !== primary) return alt;
  return dishSpecificFallbackImage(name);
}

export function hasVerifiedMealVideo(item: DietFoodItem): boolean {
  return Boolean(extractYouTubeId(item.youtubeUrl || item.recipeVideoUrl));
}
