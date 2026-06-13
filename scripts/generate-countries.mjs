import fs from 'fs';
import path from 'path';

/** ISO 3166-1 alpha-2 — name — region */
const LIST = [
  ['AF', 'Afghanistan', 'Asia'], ['AL', 'Albania', 'Europe'], ['DZ', 'Algeria', 'Africa'],
  ['AD', 'Andorra', 'Europe'], ['AO', 'Angola', 'Africa'], ['AG', 'Antigua and Barbuda', 'Americas'],
  ['AR', 'Argentina', 'Americas'], ['AM', 'Armenia', 'Asia'], ['AU', 'Australia', 'Oceania'],
  ['AT', 'Austria', 'Europe'], ['AZ', 'Azerbaijan', 'Asia'], ['BS', 'Bahamas', 'Americas'],
  ['BH', 'Bahrain', 'Asia'], ['BD', 'Bangladesh', 'Asia'], ['BB', 'Barbados', 'Americas'],
  ['BY', 'Belarus', 'Europe'], ['BE', 'Belgium', 'Europe'], ['BZ', 'Belize', 'Americas'],
  ['BJ', 'Benin', 'Africa'], ['BT', 'Bhutan', 'Asia'], ['BO', 'Bolivia', 'Americas'],
  ['BA', 'Bosnia and Herzegovina', 'Europe'], ['BW', 'Botswana', 'Africa'], ['BR', 'Brazil', 'Americas'],
  ['BN', 'Brunei', 'Asia'], ['BG', 'Bulgaria', 'Europe'], ['BF', 'Burkina Faso', 'Africa'],
  ['BI', 'Burundi', 'Africa'], ['CV', 'Cabo Verde', 'Africa'], ['KH', 'Cambodia', 'Asia'],
  ['CM', 'Cameroon', 'Africa'], ['CA', 'Canada', 'Americas'], ['CF', 'Central African Republic', 'Africa'],
  ['TD', 'Chad', 'Africa'], ['CL', 'Chile', 'Americas'], ['CN', 'China', 'Asia'],
  ['CO', 'Colombia', 'Americas'], ['KM', 'Comoros', 'Africa'], ['CG', 'Congo', 'Africa'],
  ['CD', 'Congo (DRC)', 'Africa'], ['CR', 'Costa Rica', 'Americas'], ['CI', "Côte d'Ivoire", 'Africa'],
  ['HR', 'Croatia', 'Europe'], ['CU', 'Cuba', 'Americas'], ['CY', 'Cyprus', 'Europe'],
  ['CZ', 'Czechia', 'Europe'], ['DK', 'Denmark', 'Europe'], ['DJ', 'Djibouti', 'Africa'],
  ['DM', 'Dominica', 'Americas'], ['DO', 'Dominican Republic', 'Americas'], ['EC', 'Ecuador', 'Americas'],
  ['EG', 'Egypt', 'Africa'], ['SV', 'El Salvador', 'Americas'], ['GQ', 'Equatorial Guinea', 'Africa'],
  ['ER', 'Eritrea', 'Africa'], ['EE', 'Estonia', 'Europe'], ['SZ', 'Eswatini', 'Africa'],
  ['ET', 'Ethiopia', 'Africa'], ['FJ', 'Fiji', 'Oceania'], ['FI', 'Finland', 'Europe'],
  ['FR', 'France', 'Europe'], ['GA', 'Gabon', 'Africa'], ['GM', 'Gambia', 'Africa'],
  ['GE', 'Georgia', 'Asia'], ['DE', 'Germany', 'Europe'], ['GH', 'Ghana', 'Africa'],
  ['GR', 'Greece', 'Europe'], ['GD', 'Grenada', 'Americas'], ['GT', 'Guatemala', 'Americas'],
  ['GN', 'Guinea', 'Africa'], ['GW', 'Guinea-Bissau', 'Africa'], ['GY', 'Guyana', 'Americas'],
  ['HT', 'Haiti', 'Americas'], ['HN', 'Honduras', 'Americas'], ['HU', 'Hungary', 'Europe'],
  ['IS', 'Iceland', 'Europe'], ['IN', 'India', 'Asia'], ['ID', 'Indonesia', 'Asia'],
  ['IR', 'Iran', 'Asia'], ['IQ', 'Iraq', 'Asia'], ['IE', 'Ireland', 'Europe'],
  ['IL', 'Israel', 'Asia'], ['IT', 'Italy', 'Europe'], ['JM', 'Jamaica', 'Americas'],
  ['JP', 'Japan', 'Asia'], ['JO', 'Jordan', 'Asia'], ['KZ', 'Kazakhstan', 'Asia'],
  ['KE', 'Kenya', 'Africa'], ['KI', 'Kiribati', 'Oceania'], ['KP', 'North Korea', 'Asia'],
  ['KR', 'South Korea', 'Asia'], ['KW', 'Kuwait', 'Asia'], ['KG', 'Kyrgyzstan', 'Asia'],
  ['LA', 'Laos', 'Asia'], ['LV', 'Latvia', 'Europe'], ['LB', 'Lebanon', 'Asia'],
  ['LS', 'Lesotho', 'Africa'], ['LR', 'Liberia', 'Africa'], ['LY', 'Libya', 'Africa'],
  ['LI', 'Liechtenstein', 'Europe'], ['LT', 'Lithuania', 'Europe'], ['LU', 'Luxembourg', 'Europe'],
  ['MG', 'Madagascar', 'Africa'], ['MW', 'Malawi', 'Africa'], ['MY', 'Malaysia', 'Asia'],
  ['MV', 'Maldives', 'Asia'], ['ML', 'Mali', 'Africa'], ['MT', 'Malta', 'Europe'],
  ['MH', 'Marshall Islands', 'Oceania'], ['MR', 'Mauritania', 'Africa'], ['MU', 'Mauritius', 'Africa'],
  ['MX', 'Mexico', 'Americas'], ['FM', 'Micronesia', 'Oceania'], ['MD', 'Moldova', 'Europe'],
  ['MC', 'Monaco', 'Europe'], ['MN', 'Mongolia', 'Asia'], ['ME', 'Montenegro', 'Europe'],
  ['MA', 'Morocco', 'Africa'], ['MZ', 'Mozambique', 'Africa'], ['MM', 'Myanmar', 'Asia'],
  ['NA', 'Namibia', 'Africa'], ['NR', 'Nauru', 'Oceania'], ['NP', 'Nepal', 'Asia'],
  ['NL', 'Netherlands', 'Europe'], ['NZ', 'New Zealand', 'Oceania'], ['NI', 'Nicaragua', 'Americas'],
  ['NE', 'Niger', 'Africa'], ['NG', 'Nigeria', 'Africa'], ['MK', 'North Macedonia', 'Europe'],
  ['NO', 'Norway', 'Europe'], ['OM', 'Oman', 'Asia'], ['PK', 'Pakistan', 'Asia'],
  ['PW', 'Palau', 'Oceania'], ['PS', 'Palestine', 'Asia'], ['PA', 'Panama', 'Americas'],
  ['PG', 'Papua New Guinea', 'Oceania'], ['PY', 'Paraguay', 'Americas'], ['PE', 'Peru', 'Americas'],
  ['PH', 'Philippines', 'Asia'], ['PL', 'Poland', 'Europe'], ['PT', 'Portugal', 'Europe'],
  ['QA', 'Qatar', 'Asia'], ['RO', 'Romania', 'Europe'], ['RU', 'Russia', 'Europe'],
  ['RW', 'Rwanda', 'Africa'], ['KN', 'Saint Kitts and Nevis', 'Americas'], ['LC', 'Saint Lucia', 'Americas'],
  ['VC', 'Saint Vincent and the Grenadines', 'Americas'], ['WS', 'Samoa', 'Oceania'],
  ['SM', 'San Marino', 'Europe'], ['ST', 'Sao Tome and Principe', 'Africa'], ['SA', 'Saudi Arabia', 'Asia'],
  ['SN', 'Senegal', 'Africa'], ['RS', 'Serbia', 'Europe'], ['SC', 'Seychelles', 'Africa'],
  ['SL', 'Sierra Leone', 'Africa'], ['SG', 'Singapore', 'Asia'], ['SK', 'Slovakia', 'Europe'],
  ['SI', 'Slovenia', 'Europe'], ['SB', 'Solomon Islands', 'Oceania'], ['SO', 'Somalia', 'Africa'],
  ['ZA', 'South Africa', 'Africa'], ['SS', 'South Sudan', 'Africa'], ['ES', 'Spain', 'Europe'],
  ['LK', 'Sri Lanka', 'Asia'], ['SD', 'Sudan', 'Africa'], ['SR', 'Suriname', 'Americas'],
  ['SE', 'Sweden', 'Europe'], ['CH', 'Switzerland', 'Europe'], ['SY', 'Syria', 'Asia'],
  ['TW', 'Taiwan', 'Asia'], ['TJ', 'Tajikistan', 'Asia'], ['TZ', 'Tanzania', 'Africa'],
  ['TH', 'Thailand', 'Asia'], ['TL', 'Timor-Leste', 'Asia'], ['TG', 'Togo', 'Africa'],
  ['TO', 'Tonga', 'Oceania'], ['TT', 'Trinidad and Tobago', 'Americas'], ['TN', 'Tunisia', 'Africa'],
  ['TR', 'Turkey', 'Asia'], ['TM', 'Turkmenistan', 'Asia'], ['TV', 'Tuvalu', 'Oceania'],
  ['UG', 'Uganda', 'Africa'], ['UA', 'Ukraine', 'Europe'], ['AE', 'United Arab Emirates', 'Asia'],
  ['GB', 'United Kingdom', 'Europe'], ['US', 'United States', 'Americas'], ['UY', 'Uruguay', 'Americas'],
  ['UZ', 'Uzbekistan', 'Asia'], ['VU', 'Vanuatu', 'Oceania'], ['VA', 'Vatican City', 'Europe'],
  ['VE', 'Venezuela', 'Americas'], ['VN', 'Vietnam', 'Asia'], ['YE', 'Yemen', 'Asia'],
  ['ZM', 'Zambia', 'Africa'], ['ZW', 'Zimbabwe', 'Africa'],
];

const CUISINE = {
  PK: 'Pakistani: daal, roti/chapati, chicken karahi, biryani, chana, raita, seasonal vegetables, halal-friendly',
  IN: 'Indian: roti, dal, vegetable sabzi, idli/dosa or North Indian plates, spices with balanced oil',
  BD: 'Bangladeshi: rice, fish curry, lentils, vegetables, light spices',
  US: 'American: eggs, oatmeal, grilled chicken, salads, turkey, whole-grain wraps, portion-controlled',
  GB: 'British: porridge, lean proteins, potatoes, vegetables, healthy twists on classic meals',
  AE: 'Emirati/Gulf: grilled meats, rice, hummus, labneh, dates, Arabic breads, moderate portions',
  SA: 'Saudi: kabsa-style lean plates, grilled chicken, rice, yogurt, dates, halal',
  EG: 'Egyptian: ful medames, grilled chicken, rice, salads, legumes',
  TR: 'Turkish: grilled kebabs, bulgur, yogurt, vegetables, olive oil',
  IT: 'Italian: pasta whole-wheat, grilled fish, caprese-style salads, olive oil, lean protein',
  FR: 'French: lean proteins, vegetables, yogurt, baguette portions, balanced bistro-style',
  DE: 'German: whole grains, lean meats, sauerkraut, potatoes, balanced portions',
  CN: 'Chinese: steamed rice, stir-fry vegetables, tofu, lean pork/chicken, low-oil wok style',
  JP: 'Japanese: rice, miso soup, grilled fish, natto/tofu, bento-style balance',
  KR: 'Korean: rice, kimchi, bulgogi lean, tofu stew, vegetable banchan',
  TH: 'Thai: rice, tom yum, grilled protein, vegetables, herbs, controlled coconut milk',
  VN: 'Vietnamese: pho-style broth bowls, rice noodles, herbs, lean protein, fresh vegetables',
  MX: 'Mexican: beans, corn tortillas, grilled chicken, salsa, avocado, portion-aware',
  BR: 'Brazilian: rice, beans, grilled meats, tropical fruits, salads',
  ZA: 'South African: pap or rice alternatives, grilled protein, chakalaka vegetables',
  NG: 'Nigerian: rice, stew with lean protein, plantain portions, vegetables',
  KE: 'Kenyan: ugali portion-controlled, sukuma wiki, grilled nyama choma lean',
  MA: 'Moroccan: tagine lean, couscous, chickpeas, vegetables, spices',
  AU: 'Australian: lean BBQ proteins, salads, whole grains, avocado toast style',
  NZ: 'New Zealand: similar to AU — lean protein, vegetables, whole grains',
  CA: 'Canadian: whole grains, lean proteins, vegetables, balanced North American',
  PH: 'Filipino: rice, sinigang-style broth, grilled fish, vegetables, adobo lean version',
  ID: 'Indonesian: rice, tempeh, sambal-light, grilled chicken, vegetables',
  MY: 'Malaysian: rice, satay lean, vegetables, rendang-portion controlled',
  SG: 'Singaporean: rice, hawker-style healthy swaps — chicken rice lean, vegetables',
  GR: 'Greek: olive oil, yogurt, grilled fish, salad, whole grains',
  ES: 'Spanish: rice, grilled seafood, gazpacho, olive oil, tapas-portion meals',
  PT: 'Portuguese: grilled fish, rice, vegetables, olive oil',
  RU: 'Russian: buckwheat, lean meats, soups, vegetables, moderate dairy',
  PL: 'Polish: whole grains, lean meats, soups, fermented vegetables',
  NL: 'Dutch: whole grains, dairy portions, lean proteins, vegetables',
  SE: 'Swedish: rye bread portions, fish, potatoes, vegetables, dairy moderate',
  NO: 'Norwegian: fish, potatoes, whole grains, berries, dairy moderate',
  CH: 'Swiss: whole grains, dairy portions, lean meats, vegetables',
  AT: 'Austrian: whole grains, lean schnitzel baked, vegetables',
  BE: 'Belgian: lean proteins, vegetables, whole grains, moderate portions',
  IE: 'Irish: oats, lean meats, potatoes, vegetables',
  IL: 'Israeli/Mediterranean: hummus, tahini, grilled chicken, salads, pita portions',
  LB: 'Lebanese: mezze-style lean — hummus, tabbouleh, grilled kebab, whole grains',
  IR: 'Persian: rice, herb stews ghormeh sabzi style, grilled kebab lean, yogurt',
  IQ: 'Iraqi: rice, grilled meats, lentils, vegetables, traditional portions',
  AF: 'Afghan: rice pilaf lean, kebabs, lentils, naan portions, yogurt',
  UZ: 'Uzbek: rice pilaf lean, kebabs, vegetables, yogurt',
  KZ: 'Kazakh: rice, lean horse/beef or chicken, vegetables, dairy moderate',
};

const REGION_DEFAULT = {
  Asia: 'Regional Asian staples: rice or flatbread, legumes, vegetables, lean protein, moderate oil and spices',
  Europe: 'European balanced plates: whole grains, lean protein, vegetables, olive oil or dairy in moderation',
  Africa: 'African staples: grains (rice, maize, millet), legumes, stewed vegetables, lean grilled protein',
  Americas: 'Americas: lean proteins, rice/beans/corn, fresh vegetables, balanced portions',
  Oceania: 'Oceania: lean proteins, vegetables, whole grains, fresh produce',
};

function flag(code) {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 - 65 + c.charCodeAt(0))).join('');
}

const countries = LIST.map(([code, name, region]) => ({
  code,
  name,
  region,
  flag: flag(code),
  cuisine: CUISINE[code] || `${name} (${region}): ${REGION_DEFAULT[region]}`,
}));

countries.sort((a, b) => a.name.localeCompare(b.name));

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const ts = `/** Auto-generated — ${countries.length} countries. Run: node scripts/generate-countries.mjs */
export type Country = {
  code: string;
  name: string;
  region: string;
  flag: string;
  cuisine: string;
};

export const COUNTRIES: Country[] = ${JSON.stringify(countries, null, 2)};

export function codeToFlag(code: string): string {
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 - 65 + c.charCodeAt(0))).join('');
}

export function getCountryByCode(code: string): Country | undefined {
  return COUNTRIES.find((c) => c.code === code);
}

export function getCountryByName(name: string): Country | undefined {
  return COUNTRIES.find((c) => c.name === name);
}

export const DEFAULT_COUNTRY_CODE = 'PK';
`;

const cuisineJs = `/** Auto-generated cuisine hints for Groq diet prompts */
export const CUISINE_BY_CODE = ${JSON.stringify(
  Object.fromEntries(countries.map((c) => [c.code, c.cuisine])),
  null,
  2,
)};

export function getCuisineForCountry(codeOrName) {
  if (!codeOrName) return CUISINE_BY_CODE.PK;
  const code = String(codeOrName).toUpperCase();
  if (CUISINE_BY_CODE[code]) return CUISINE_BY_CODE[code];
  const hit = Object.entries(CUISINE_BY_CODE).find(([k]) => false);
  const byName = ${JSON.stringify(Object.fromEntries(countries.map((c) => [c.name, c.cuisine])))};
  return byName[codeOrName] || CUISINE_BY_CODE.PK;
}
`;

// fix getCuisineForCountry in output
const cuisineJsFixed = `/** Auto-generated cuisine hints for Groq diet prompts */
export const CUISINE_BY_CODE = ${JSON.stringify(Object.fromEntries(countries.map((c) => [c.code, c.cuisine])), null, 2)};

const CUISINE_BY_NAME = ${JSON.stringify(Object.fromEntries(countries.map((c) => [c.name, c.cuisine])), null, 2)};

export function getCuisineForCountry(codeOrName) {
  if (!codeOrName) return CUISINE_BY_CODE.PK;
  const s = String(codeOrName).trim();
  if (CUISINE_BY_CODE[s.toUpperCase()]) return CUISINE_BY_CODE[s.toUpperCase()];
  if (CUISINE_BY_NAME[s]) return CUISINE_BY_NAME[s];
  return \`Local traditional foods of \${s}, balanced for health goals\`;
}
`;

fs.mkdirSync(path.join(root, 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'data', 'countries.ts'), ts);
fs.mkdirSync(path.join(root, 'backend', 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'backend', 'src', 'data', 'countryCuisine.js'), cuisineJsFixed);
console.log('Wrote', countries.length, 'countries');
