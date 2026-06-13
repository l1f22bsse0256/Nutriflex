import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sources = [
  'E:\\gym recommendation\\gym recommendation.xlsx',
  path.join(__dirname, '..', '..', 'data', 'gym recommendation.xlsx'),
];

let xlsxPath = sources.find((p) => fs.existsSync(p));
if (!xlsxPath) {
  console.error('gym recommendation.xlsx not found. Place it at:', sources[0]);
  process.exit(1);
}

const wb = XLSX.readFile(xlsxPath);
const rows = XLSX.utils.sheet_to_json(wb.Sheets['Sheet1']);

const normalized = rows.map((r) => ({
  sex: r.Sex,
  age: Number(r.Age),
  height: Number(r.Height),
  weight: Number(r.Weight),
  hypertension: r.Hypertension,
  diabetes: r.Diabetes,
  bmi: Number(r.BMI),
  level: r.Level === 'Obuse' ? 'Obese' : r.Level,
  fitnessGoal: r['Fitness Goal'],
  fitnessType: r['Fitness Type'],
  exercises: r.Exercises,
  equipment: r.Equipment,
  diet: r.Diet,
  recommendation: r.Recommendation,
}));

const outDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'gym-recommendations.json');
fs.writeFileSync(outPath, JSON.stringify(normalized));
console.log(`Imported ${normalized.length} records -> ${outPath}`);
