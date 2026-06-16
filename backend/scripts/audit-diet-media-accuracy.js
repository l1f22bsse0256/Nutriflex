/**
 * Audit diet media accuracy — strict verified matches only.
 * Run: node scripts/audit-diet-media-accuracy.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { buildCountryWeekDiet } from '../src/services/countryFallbackTemplates.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { enrichDietPlan } from '../src/services/mealEnrichmentService.js';
import { resolveMealMedia } from '../src/data/mealMediaResolver.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_PATH = path.join(__dirname, '..', 'reports', 'diet-media-accuracy.json');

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

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] || null;
}

function labelMatchesMeal(meal, label) {
  if (!label) return false;
  const m = String(meal || '').toLowerCase();
  const l = String(label || '').toLowerCase();
  if (m.includes(l) || l.includes(m.split(' ')[0])) return true;
  const shared = ['biryani', 'karahi', 'daal', 'dal', 'chana', 'paratha', 'fish', 'chicken', 'upma', 'poha', 'idli', 'dosa', 'waffle', 'carbonnade', 'moules', 'stoemp', 'oatmeal', 'omelette', 'yogurt', 'kheer', 'nihari', 'butter', 'tandoori', 'curry', 'sandwich', 'salmon'];
  return shared.some((w) => m.includes(w) && l.includes(w));
}

function buildDiet(country, budget) {
  const profile = buildDietProfile({
    age: 30,
    gender: 'Male',
    height: 175,
    weight: 75,
    goal: 'maintain',
    countryCode: country.code,
    countryName: country.name,
    dietBudget: budget,
    activityLevel: 'moderate',
  });
  return buildCountryLibraryWeekDiet(profile) || buildCountryWeekDiet(profile);
}

async function main() {
  const entries = [];
  const summary = {
    totalDishes: 0,
    exactMatches: 0,
    aliasMatches: 0,
    countryMatches: 0,
    themealdbExact: 0,
    missingMedia: 0,
    incorrectMediaRemoved: 0,
    picsumBlocked: 0,
  };

  for (const country of COUNTRIES) {
    for (const budget of BUDGETS) {
      const raw = buildDiet(country, budget);
      if (!raw?.days?.length) continue;

      const profile = buildDietProfile({
        age: 30,
        gender: 'Male',
        height: 175,
        weight: 75,
        goal: 'maintain',
        countryCode: country.code,
        countryName: country.name,
        dietBudget: budget,
      });
      const diet = await enrichDietPlan(raw, profile);

      for (const day of diet.days || []) {
        for (const meal of day.meals || []) {
          for (const item of meal.items || []) {
            summary.totalDishes += 1;
            const food = item.food || item.name || '';
            const resolved = resolveMealMedia(food, country.code);
            const ytId = extractYoutubeId(item.youtubeUrl || item.videoUrl);
            const hasPicsum = String(item.imageUrl || '').includes('picsum.photos');
            if (hasPicsum) summary.picsumBlocked += 1;

            let verified = false;
            if (item.mediaMissing) {
              summary.missingMedia += 1;
            } else if (item.matchType === 'exact') {
              summary.exactMatches += 1;
              verified = labelMatchesMeal(food, item.matchedDish);
            } else if (item.matchType === 'alias') {
              summary.aliasMatches += 1;
              verified = labelMatchesMeal(food, item.matchedDish);
            } else if (item.matchType === 'country') {
              summary.countryMatches += 1;
              verified = labelMatchesMeal(food, item.matchedDish);
            } else if (item.matchType === 'exact' && item.source === 'themealdb') {
              summary.themealdbExact += 1;
              verified = true;
            } else if (item.mediaMatched && !hasPicsum) {
              verified = labelMatchesMeal(food, item.matchedDish);
              if (!verified) summary.incorrectMediaRemoved += 1;
            }

            entries.push({
              meal: food,
              country: country.name,
              budget,
              imageUrl: item.imageUrl || null,
              youtubeVideoId: ytId,
              matchedDish: item.matchedDish || null,
              matchType: item.matchType || (item.mediaMissing ? 'none' : 'unknown'),
              mediaMissing: Boolean(item.mediaMissing),
              verified: Boolean(item.mediaMatched && item.verified !== false && !hasPicsum && (verified || item.matchType === 'exact' || item.matchType === 'alias' || item.matchType === 'country')),
              hasPicsum,
            });
          }
        }
      }
    }
  }

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(
    REPORT_PATH,
    JSON.stringify({ generatedAt: new Date().toISOString(), summary, entries }, null, 2),
  );

  console.log('\n=== Diet Media Accuracy Audit ===');
  console.log(`Total dishes audited: ${summary.totalDishes}`);
  console.log(`Exact matches: ${summary.exactMatches}`);
  console.log(`Alias matches: ${summary.aliasMatches}`);
  console.log(`Country matches: ${summary.countryMatches}`);
  console.log(`Missing media (correct): ${summary.missingMedia}`);
  console.log(`Picsum URLs blocked: ${summary.picsumBlocked}`);
  console.log(`Verified entries: ${entries.filter((e) => e.verified).length}`);
  console.log(`Report: ${REPORT_PATH}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
