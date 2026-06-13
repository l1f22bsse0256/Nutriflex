import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadDataset } from '../src/services/datasetLoader.js';
import { DATASET_EXERCISE_NAMES } from '../src/data/exerciseMediaMaps.js';
import { warmExerciseMediaCache } from '../src/services/exerciseMediaService.js';
import { connectMongo, closeMongo } from '../src/services/mongo.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

function collectDatasetExerciseNames() {
  const dataset = loadDataset();
  const names = new Set(DATASET_EXERCISE_NAMES);

  for (const row of dataset) {
    String(row.exercises || '')
      .replace(/\s+or\s+/gi, ',')
      .replace(/\s+and\s+/gi, ',')
      .split(',')
      .map((s) => s.trim().replace(/^and\s+/i, '').replace(/\.$/, ''))
      .filter((s) => s.length > 2)
      .forEach((s) => names.add(s.charAt(0).toUpperCase() + s.slice(1)));
  }

  return [...names];
}

async function main() {
  const names = collectDatasetExerciseNames();
  console.log(`Enriching ${names.length} unique exercises into exercise_media…\n`);

  await connectMongo();
  const result = await warmExerciseMediaCache(names);
  await closeMongo();

  console.log('\nDone.');
  console.log(`  enriched: ${result.enriched}/${result.total}`);
  console.log(`  failed:   ${result.failed}`);
  for (const row of result.results) {
    console.log(`  · ${row.name} → ${row.source} (validated=${row.validated})`);
  }
  process.exit(result.failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
