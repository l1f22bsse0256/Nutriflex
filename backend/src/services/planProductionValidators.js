/**
 * Shared production validators — used by gate orchestrator and stage repair.
 */
import { validateProductionDietPlan } from './dietProductionMediaValidator.js';
import { scanPlanBudgetCountry } from './planBudgetCountryValidator.js';

const FORBIDDEN_MEDIA_MARKERS = ['picsum.photos', 'placeholder', 'via.placeholder', 'loremflickr'];

export function strictMediaUniqueness(diet) {
  const youtubeByDishId = new Map();
  const imageByDishId = new Map();
  const violations = [];

  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        const id = item.verifiedDishId;
        const food = item.food || item.name;
        if (!id) {
          violations.push({ type: 'missing_verified_dish_id', food, day: day.day, mealSlot: meal.name });
        }
        if (item.mediaMissing) {
          violations.push({ type: 'media_missing_flag', food, dishId: id, day: day.day });
        }
        if (item.source && item.source !== 'verified-library') {
          violations.push({ type: 'non_library_source', source: item.source, food, day: day.day });
        }

        const yt = item.youtubeVideoId;
        const img = item.imageUrl;
        if (!yt) violations.push({ type: 'missing_youtube', food, dishId: id, day: day.day });
        if (!img) violations.push({ type: 'missing_image', food, dishId: id, day: day.day });

        for (const marker of FORBIDDEN_MEDIA_MARKERS) {
          if (String(img || '').includes(marker) || String(item.youtubeUrl || '').includes(marker)) {
            violations.push({ type: 'forbidden_media_marker', marker, food, dishId: id, day: day.day });
          }
        }

        if (yt && id) {
          const prev = youtubeByDishId.get(yt);
          if (prev && prev !== id) {
            violations.push({ type: 'youtube_reused_across_dish_ids', youtubeVideoId: yt, dishA: prev, dishB: id });
          } else {
            youtubeByDishId.set(yt, id);
          }
        }
        if (img && id) {
          const prevImg = imageByDishId.get(img);
          if (prevImg && prevImg !== id) {
            violations.push({ type: 'image_reused_across_dish_ids', imageUrl: img, dishA: prevImg, dishB: id });
          } else {
            imageByDishId.set(img, id);
          }
        }
      }
    }
  }

  return { pass: violations.length === 0, violations };
}

export function runMediaGate(diet, profile) {
  const production = validateProductionDietPlan(diet, profile);
  const uniqueness = strictMediaUniqueness(diet);
  return {
    pass: production.pass && uniqueness.pass,
    production,
    uniqueness,
  };
}

export function runBudgetCountryGate(diet, profile) {
  const scan = scanPlanBudgetCountry(diet, profile);
  return {
    pass: scan.pass,
    scan,
    budgetPass: scan.dayResults?.every((d) => d.violations?.every((v) => v.budgetPass !== false) ?? true) ?? scan.pass,
    countryPass: scan.dayResults?.every((d) => d.violations?.every((v) => v.countryPass !== false) ?? true) ?? scan.pass,
  };
}
