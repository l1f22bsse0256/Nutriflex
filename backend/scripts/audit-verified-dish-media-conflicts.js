/**
 * Audit verified dish library media conflicts.
 * Run: node scripts/audit-verified-dish-media-conflicts.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { VERIFIED_DISH_LIBRARY } from '../src/data/verifiedDishLibraryData.js';
import { buildConflictReport } from './lib/verifiedDishMediaUniqueness.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_PATH = path.join(__dirname, '..', 'reports', 'verified-dish-media-conflicts.json');

const report = buildConflictReport(VERIFIED_DISH_LIBRARY, { afterFix: false });

fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log('\n=== Verified Dish Media Conflict Audit ===');
console.log(`Total dishes: ${report.totalDishes}`);
console.log(`Unique imageUrl count: ${report.uniqueImageUrls}`);
console.log(`Unique youtubeVideoId count: ${report.uniqueYoutubeIds}`);
console.log(`Duplicate imageUrl groups: ${report.duplicateImageGroupCount} (${report.dishesWithDuplicateImage} dishes)`);
console.log(`Duplicate youtubeVideoId groups: ${report.duplicateYoutubeGroupCount} (${report.dishesWithDuplicateYoutube} dishes)`);
console.log(`Strict uniqueness pass: ${report.strictUniquenessPass ? 'YES' : 'NO'}`);
console.log(`Report: ${REPORT_PATH}`);

if (!report.strictUniquenessPass) process.exit(1);
