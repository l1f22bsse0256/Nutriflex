import fs from 'fs';
import path from 'path';

const src = path.join(process.cwd(), 'src/data/countries.ts');
const out = path.join(process.cwd(), 'backend/src/data/isoCountries.json');
const t = fs.readFileSync(src, 'utf8');
const o = {};
for (const m of t.matchAll(/"code": "([A-Z]{2})",\s*\n\s*"name": "([^"]+)"/g)) {
  o[m[1]] = m[2];
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(o, null, 2));
console.log(`Wrote ${Object.keys(o).length} countries to ${out}`);
