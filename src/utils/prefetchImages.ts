import { Image } from 'expo-image';
import { PREMIUM_IMAGES } from '../data/premiumImages';

let prefetched = false;

/** Warm the image cache on app start so hero/splash photos appear quickly on device. */
export function prefetchPremiumImages() {
  if (prefetched) return;
  prefetched = true;

  const urls = new Set<string>([
    PREMIUM_IMAGES.homeHero,
    PREMIUM_IMAGES.homeFitness,
    PREMIUM_IMAGES.dietHero,
    PREMIUM_IMAGES.workoutHero,
    PREMIUM_IMAGES.progressBg,
    PREMIUM_IMAGES.chatFood,
    PREMIUM_IMAGES.chatFitness,
    PREMIUM_IMAGES.loadingFood,
    PREMIUM_IMAGES.loadingWorkout,
    PREMIUM_IMAGES.exerciseDefault,
    PREMIUM_IMAGES.exerciseCardio,
    PREMIUM_IMAGES.exerciseStrength,
    ...PREMIUM_IMAGES.splashCollage,
    ...PREMIUM_IMAGES.authCarousel.map((s) => s.uri),
  ]);

  for (const uri of urls) {
    void Image.prefetch(uri).catch(() => {});
  }
}
