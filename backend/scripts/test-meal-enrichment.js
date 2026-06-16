/** Quick check: TheMealDB enrichment hit rate for Pakistan sample dishes */
import { enrichMeal } from '../src/services/mealEnrichmentService.js';

const samples = [
  'Chicken Biryani with Raita',
  'Chicken Karahi with Roti',
  'Chana Masala',
  'Beef Nihari with Naan',
  'Fish Curry with Steamed Rice',
  'Paratha with Omelette',
  'Daal with Roti',
];

const ctx = { countryCode: 'PK', countryName: 'Pakistan' };
let themealdb = 0;
let fallback = 0;

for (const food of samples) {
  const item = { food, kcal: 500, protein: 25, carbs: 45, fat: 12 };
  const out = await enrichMeal(item, ctx);
  if (out.source === 'themealdb') themealdb++;
  else fallback++;
  console.log(`${out.source.padEnd(10)} | ${food} -> ${out.matchedDish || 'none'}`);
}

console.log(`\nResult: themealdb=${themealdb} fallback=${fallback} / ${samples.length}`);
