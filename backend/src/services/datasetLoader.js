import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let cache = null;

export function loadDataset() {
  if (cache) return cache;
  const jsonPath = path.join(__dirname, '..', '..', 'data', 'gym-recommendations.json');
  if (!fs.existsSync(jsonPath)) {
    throw new Error('Dataset not found. Run: cd backend && npm run import-data');
  }
  cache = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  return cache;
}
