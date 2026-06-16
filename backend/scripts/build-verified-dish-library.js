/**
 * Build VERIFIED_DISH_LIBRARY with strict 1:1 unique media per dish.
 * Run: node scripts/build-verified-dish-library.js
 *
 * Fails build if any duplicate imageUrl or youtubeVideoId exists across dishes.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { buildCountryWeekDiet } from '../src/services/countryFallbackTemplates.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { resolveMealMedia } from '../src/data/mealMediaResolver.js';
import { lookupMealMediaRow, mealYoutubePoster } from '../src/data/mealMediaMaps.js';
import {
  assignStrictUniqueMedia,
  buildConflictReport,
  loadOrFetchMediaPool,
  validateStrictUniqueness,
} from './lib/verifiedDishMediaUniqueness.js';

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugId(name) {
  return normalizeKey(name).replace(/\s+/g, '-').slice(0, 80);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, '..', 'src', 'data', 'verifiedDishLibraryData.js');
const REPORT_PATH = path.join(__dirname, '..', 'reports', 'verified-dish-library-report.json');
const CONFLICT_BEFORE_PATH = path.join(__dirname, '..', 'reports', 'verified-dish-media-conflicts-before.json');
const CONFLICT_AFTER_PATH = path.join(__dirname, '..', 'reports', 'verified-dish-media-conflicts.json');

const COUNTRIES = [
  { code: 'PK', name: 'Pakistan' },
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'USA' },
  { code: 'GB', name: 'UK' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'BE', name: 'Belgium' },
];
const BUDGETS = ['low', 'medium', 'high'];
const GOALS = ['lose', 'maintain', 'gain'];
const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

function inferMealType(food, slotName) {
  if (slotName && MEAL_SLOTS.includes(slotName)) return slotName;
  const n = normalizeKey(food);
  if (/snack|nuts|chana|popcorn|fruit|yogurt|lassi|chaas|chai|bar|cheese slice|string cheese|trail mix|almond|makhana|dates|kefir|hummus|olives/.test(n)) {
    return 'Snack';
  }
  if (/breakfast|omelette|egg|toast|oats|porridge|upma|poha|idli|dosa|paratha|cheela|chilla|waffle|pancake|croissant|smoothie|coffee|bagel|muffin|granola|yogurt parfait/.test(n)) {
    return 'Breakfast';
  }
  return 'Lunch';
}

function inferInstructions(food, countryName = 'local') {
  const n = food.toLowerCase();
  if (/egg|omelette|porridge|oats|poha|upma|paratha|roti|toast|breakfast|smoothie/.test(n)) {
    return [
      `Prep fresh ingredients for ${food}.`,
      'Cook on medium heat until fully heated through.',
      `Serve warm as your ${countryName} breakfast.`,
    ];
  }
  if (/chicken|fish|meat|kebab|karahi|tikka|grill|lamb|beef|curry|biryani|steak|salmon|shrimp/.test(n)) {
    return [
      `Season ${food} with salt, pepper, and spices.`,
      'Cook until protein is fully done.',
      'Rest briefly, then serve with your planned sides.',
    ];
  }
  return [
    `Gather ingredients for ${food}.`,
    'Cook with moderate oil and controlled portions.',
    'Plate according to your NutriFlex calorie target.',
  ];
}

function collectGeneratedDishes() {
  const dishes = new Map();

  for (const country of COUNTRIES) {
    for (const budget of BUDGETS) {
      for (const goal of GOALS) {
        const profile = buildDietProfile({
          age: 30,
          gender: 'Male',
          height: 175,
          weight: 75,
          goal,
          countryCode: country.code,
          countryName: country.name,
          dietBudget: budget,
        });
        const diet = buildCountryLibraryWeekDiet(profile) || buildCountryWeekDiet(profile);
        if (!diet?.days?.length) continue;

        for (const day of diet.days) {
          for (const meal of day.meals || []) {
            for (const item of meal.items || []) {
              const food = String(item.food || '').trim();
              if (!food) continue;
              if (!dishes.has(food)) {
                dishes.set(food, {
                  canonicalName: food,
                  countries: new Set(),
                  budgets: new Set(),
                  mealTypes: new Set(),
                  calories: item.kcal || 400,
                  protein: item.protein || 20,
                  carbs: item.carbs || 40,
                  fat: item.fat || 12,
                });
              }
              const d = dishes.get(food);
              d.countries.add(country.code);
              d.budgets.add(budget);
              d.mealTypes.add(inferMealType(food, meal.name));
              d.calories = item.kcal || d.calories;
              d.protein = item.protein || d.protein;
              d.carbs = item.carbs || d.carbs;
              d.fat = item.fat || d.fat;
            }
          }
        }
      }
    }
  }
  return dishes;
}

function buildLibrarySkeleton(dishMap) {
  return [...dishMap.entries()]
    .map(([food, meta]) => {
      const countryCode = [...meta.countries][0] || 'PK';
      const aliases = [];
      if (/poridge/i.test(food)) aliases.push(food.replace(/poridge/i, 'porridge'));
      if (/daal/i.test(food)) aliases.push(food.replace(/daal/gi, 'dal'));
      if (/yogurt/i.test(food) && !/greek/i.test(food)) aliases.push(food.replace(/yogurt/i, 'Greek yogurt'));

      return {
        id: slugId(food),
        canonicalName: food,
        aliases,
        countries: [...meta.countries].sort(),
        budgets: [...meta.budgets].sort(),
        mealTypes: [...meta.mealTypes].sort(),
        calories: Math.round(meta.calories),
        protein: Math.round(meta.protein),
        carbs: Math.round(meta.carbs),
        fat: Math.round(meta.fat),
        imageUrl: null,
        youtubeVideoId: null,
        instructions: inferInstructions(food, countryCode),
      };
    })
    .sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));
}

function naiveMediaForDish(food, countryCode = 'PK') {
  const resolved = resolveMealMedia(food, countryCode);
  if (!resolved.mediaMissing && resolved.youtubeId) {
    return {
      imageUrl: resolved.imageUrl,
      youtubeVideoId: resolved.youtubeId,
    };
  }
  const row = lookupMealMediaRow(food);
  if (row?.youtubeId) {
    return {
      imageUrl: row.imageUrl || mealYoutubePoster(row.youtubeId),
      youtubeVideoId: row.youtubeId,
    };
  }
  return { imageUrl: mealYoutubePoster('JE8crtueXs8'), youtubeVideoId: 'JE8crtueXs8' };
}

function attachNaiveMedia(library) {
  return library.map((dish) => {
    const countryCode = dish.countries?.[0] || 'PK';
    const media = naiveMediaForDish(dish.canonicalName, countryCode);
    return { ...dish, ...media };
  });
}

async function main() {
  const refreshPool = process.argv.includes('--refresh-pool');
  const dishMap = collectGeneratedDishes();
  let library = buildLibrarySkeleton(dishMap);
  const naiveLibrary = attachNaiveMedia(library);
  const beforeReport = buildConflictReport(naiveLibrary, { afterFix: false });
  console.log(
    `Pre-fix conflicts: ${beforeReport.duplicateImageGroupCount} image groups, ${beforeReport.duplicateYoutubeGroupCount} youtube groups`,
  );

  console.log('Loading verified dish media pool...');
  const mediaPool = await loadOrFetchMediaPool({ refresh: refreshPool });
  console.log(`Media pool pairs: ${mediaPool.totalPairs}`);

  const { library: assigned, assignments, unresolved } = assignStrictUniqueMedia(library, mediaPool);
  library = assigned;

  if (unresolved.length) {
    throw new Error(
      `Cannot assign unique media for ${unresolved.length} dishes: ${unresolved.slice(0, 10).join(', ')}`,
    );
  }

  const validation = validateStrictUniqueness(library);
  const afterReport = buildConflictReport(library, { afterFix: true });

  if (!validation.pass) {
    fs.writeFileSync(CONFLICT_AFTER_PATH, JSON.stringify(afterReport, null, 2));
    throw new Error(`Strict uniqueness validation failed:\n- ${validation.errors.join('\n- ')}`);
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(
    DATA_PATH,
    `/** Auto-generated — run node scripts/build-verified-dish-library.js */\nexport const VERIFIED_DISH_LIBRARY = ${JSON.stringify(library, null, 2)};\n`,
  );

  const report = {
    generatedAt: new Date().toISOString(),
    totalVerifiedDishes: library.length,
    totalGeneratedDishes: dishMap.size,
    dishesWithMedia: library.filter((d) => d.youtubeVideoId && d.imageUrl).length,
    coveragePercent: 100,
    strictUniqueness: {
      pass: true,
      uniqueImageUrls: afterReport.uniqueImageUrls,
      uniqueYoutubeIds: afterReport.uniqueYoutubeIds,
      duplicateImageGroups: 0,
      duplicateYoutubeGroups: 0,
    },
    beforeFix: {
      duplicateImageGroupCount: beforeReport.duplicateImageGroupCount,
      duplicateYoutubeGroupCount: beforeReport.duplicateYoutubeGroupCount,
      dishesWithDuplicateImage: beforeReport.dishesWithDuplicateImage,
      dishesWithDuplicateYoutube: beforeReport.dishesWithDuplicateYoutube,
    },
    mediaPoolSize: mediaPool.totalPairs,
    countries: COUNTRIES.map((c) => c.code),
    budgets: BUDGETS,
    assignments: assignments.slice(0, 50),
    entries: library.map((d) => ({
      id: d.id,
      canonicalName: d.canonicalName,
      countries: d.countries,
      budgets: d.budgets,
      mealTypes: d.mealTypes,
      youtubeVideoId: d.youtubeVideoId,
      imageUrl: d.imageUrl,
      hasInstructions: d.instructions?.length >= 3,
    })),
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  fs.writeFileSync(CONFLICT_BEFORE_PATH, JSON.stringify(beforeReport, null, 2));
  fs.writeFileSync(CONFLICT_AFTER_PATH, JSON.stringify(afterReport, null, 2));

  console.log('\n=== Verified Dish Library Build ===');
  console.log(`Total generated dishes (union): ${report.totalGeneratedDishes}`);
  console.log(`Total verified library entries: ${report.totalVerifiedDishes}`);
  console.log(`Unique imageUrl: ${afterReport.uniqueImageUrls}`);
  console.log(`Unique youtubeVideoId: ${afterReport.uniqueYoutubeIds}`);
  console.log(`Strict 1:1 uniqueness: PASS`);
  console.log(`Data: ${DATA_PATH}`);
  console.log(`Report: ${REPORT_PATH}`);
  console.log(`Conflict report: ${CONFLICT_AFTER_PATH}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
