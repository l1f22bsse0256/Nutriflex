/**
 * Media enrichment coverage audit — exercises (ML dataset) + meals (country catalogs).
 * Run: node scripts/audit-media-coverage.js [--label before|after]
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveMealMedia } from '../src/data/mealMediaResolver.js';
import {
  resolveExerciseMedia,
  resolveCanonicalKey,
} from '../src/utils/exerciseMediaLookup.js';
import { getCountryDishCatalog } from '../src/services/countryMealDb.js';
import { CUISINE_BY_CODE } from '../src/data/countryCuisine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/gym-recommendations.json'), 'utf8'),
);

const label = process.argv.includes('--label')
  ? process.argv[process.argv.indexOf('--label') + 1]
  : 'current';

/** Mirrors workout_structure.parse_exercise_names */
function parseExerciseNames(raw, workoutType = 'strength') {
  const parts = String(raw || '')
    .replace(/ or /gi, ',')
    .replace(/ and /gi, ',')
    .split(',');
  const names = [];
  for (const p of parts) {
    let name = p.trim().replace(/\.$/, '');
    if (!name || name.length < 2) continue;
    names.push(name[0].toUpperCase() + name.slice(1));
  }
  return names.length ? names : workoutType === 'cardio' ? ['Brisk walking'] : ['Squats'];
}

function collectMlExercises() {
  const set = new Set();
  for (const row of DATASET) {
    const wt = row.fitnessType?.toLowerCase().includes('cardio') ? 'cardio' : 'strength';
    for (const n of parseExerciseNames(row.exercises, wt)) set.add(n);
  }
  return [...set].sort();
}

function auditExercise(name) {
  const media = resolveExerciseMedia(name);
  return {
    name,
    canonical: resolveCanonicalKey(name),
    youtube: media.youtubeVideoId,
    wger: media.wgerId,
    hasVideo: media.hasVideo,
    hasImage: media.hasImage,
    hasThumb: media.hasThumb,
    hasInstructions: media.hasInstructions,
    hasMuscles: media.hasMuscles,
    complete: media.hasVideo && media.hasImage && media.hasInstructions && media.hasMuscles,
  };
}

function collectMealCorpus() {
  const names = new Set();
  const codes = [...new Set([...Object.keys(CUISINE_BY_CODE), 'PK', 'US', 'BE', 'IN', 'FR', 'IT', 'JP', 'MX', 'GB', 'SA', 'NG', 'TH', 'PH', 'BR', 'TR', 'EG', 'CN', 'AF', 'BD', 'BH'])];
  for (const code of codes) {
    const catalog = getCountryDishCatalog(code, code);
    for (const row of catalog) names.add(row.name);
  }
  const extras = [
    'Carbonnade Flamande',
    'Moules Frites',
    'Waterzooi',
    'Belgian Waffles',
    'Stoemp',
    'Poffertjes',
    'Hutsepot',
    'Kibbeling',
    'Hachee',
    'Chicken Biryani with Raita',
    'Grilled Salmon with Vegetables',
    'Mixed Fruit Salad',
    'Protein Oats Bowl',
    'Turkey Sandwich',
    'Banana Pancakes',
  ];
  for (const e of extras) names.add(e);
  return [...names].sort();
}

function auditMealSync(name) {
  const mapped = resolveMealMedia(name);
  const hasImage = Boolean(mapped?.imageUrl);
  const hasVideo = Boolean(mapped?.youtubeUrl || mapped?.youtubeId);
  const hasInstructions = true;
  return {
    name,
    mapped: mapped?.label || null,
    matchType: mapped?.matchType || null,
    hasImage,
    hasVideo,
    hasInstructions,
    complete: hasImage && hasVideo && hasInstructions,
  };
}

function pct(n, total) {
  return total ? Math.round((n / total) * 10000) / 100 : 0;
}

function summarizeExercise(rows) {
  const t = rows.length;
  return {
    total: t,
    video: pct(rows.filter((r) => r.hasVideo).length, t),
    image: pct(rows.filter((r) => r.hasImage).length, t),
    thumbnail: pct(rows.filter((r) => r.hasThumb).length, t),
    instructions: pct(rows.filter((r) => r.hasInstructions).length, t),
    muscles: pct(rows.filter((r) => r.hasMuscles).length, t),
    complete: pct(rows.filter((r) => r.complete).length, t),
    gaps: rows.filter((r) => !r.complete),
  };
}

function summarizeMeals(rows) {
  const t = rows.length;
  return {
    total: t,
    image: pct(rows.filter((r) => r.hasImage).length, t),
    video: pct(rows.filter((r) => r.hasVideo).length, t),
    instructions: pct(rows.filter((r) => r.hasInstructions).length, t),
    complete: pct(rows.filter((r) => r.complete).length, t),
    gaps: rows.filter((r) => !r.complete),
  };
}

const exercises = collectMlExercises().map(auditExercise);
const exSummary = summarizeExercise(exercises);

const meals = collectMealCorpus().map(auditMealSync);
const mealSummary = summarizeMeals(meals);

const report = {
  label,
  generatedAt: new Date().toISOString(),
  exercises: exSummary,
  meals: mealSummary,
  sampleExerciseGaps: exSummary.gaps.slice(0, 15),
  sampleMealGaps: mealSummary.gaps.slice(0, 20),
};

const outPath = path.join(__dirname, `media-coverage-${label}.json`);
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(`\n=== NutriFlex Media Coverage (${label}) ===\n`);
console.log('EXERCISES (ML dataset corpus)');
console.log(`  Total unique names: ${exSummary.total}`);
console.log(`  Video coverage:     ${exSummary.video}%`);
console.log(`  Image/thumbnail:    ${exSummary.image}%`);
console.log(`  Complete (all):     ${exSummary.complete}%`);
if (exSummary.gaps.length) {
  console.log(`  Gaps (${exSummary.gaps.length}):`, exSummary.gaps.map((g) => g.name).join(', '));
}

console.log('\nMEALS (country catalog corpus — static map pass)');
console.log(`  Total dish names:   ${mealSummary.total}`);
console.log(`  Image coverage:     ${mealSummary.image}%`);
console.log(`  Video coverage:     ${mealSummary.video}%`);
console.log(`  Complete (all):     ${mealSummary.complete}%`);
if (mealSummary.gaps.length) {
  console.log(`  Gaps (${mealSummary.gaps.length}): first 10 →`, mealSummary.gaps.slice(0, 10).map((g) => g.name).join(', '));
}

console.log(`\nReport saved → ${outPath}\n`);
