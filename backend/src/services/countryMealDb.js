import mealDbAreas from '../data/mealDbAreas.json' with { type: 'json' };
import isoCountries from '../data/isoCountries.json' with { type: 'json' };
import { CUISINE_BY_CODE } from '../data/countryCuisine.js';

/** Nearby MealDB areas when primary area has few search hits */
const AREA_NEIGHBORS = {
  Pakistani: ['Indian', 'Bangladeshi', 'Saudi Arabian', 'Iranian'],
  Indian: ['Pakistani', 'Bangladeshi', 'Sri Lankan'],
  Bangladeshi: ['Indian', 'Pakistani'],
  Palestinian: ['Lebanese', 'Israeli', 'Jordanian', 'Egyptian'],
  'South Korean': ['Japanese', 'Chinese', 'Thai'],
  'North Korean': ['South Korean', 'Chinese', 'Japanese'],
  American: ['British', 'Canadian', 'Mexican'],
  Belgian: ['French', 'Dutch', 'British'],
  Bahraini: ['Saudi Arabian', 'Kuwaiti', 'Emirati', 'Qatari', 'Lebanese', 'Iraqi'],
  Emirati: ['Saudi Arabian', 'Kuwaiti', 'Bahraini', 'Qatari', 'Lebanese'],
  'Saudi Arabian': ['Kuwaiti', 'Emirati', 'Bahraini', 'Yemeni', 'Lebanese'],
  Kuwaiti: ['Saudi Arabian', 'Emirati', 'Bahraini', 'Iraqi'],
  Qatari: ['Saudi Arabian', 'Kuwaiti', 'Emirati', 'Bahraini'],
  British: ['Irish', 'American', 'French'],
  Canadian: ['American', 'British'],
  Australian: ['New Zealander', 'British'],
  'New Zealander': ['Australian', 'British'],
  Chinese: ['Japanese', 'Thai', 'Vietnamese'],
  Japanese: ['Chinese', 'Korean', 'Thai'],
  Mexican: ['Spanish', 'American', 'Colombian'],
  Brazilian: ['Portuguese', 'Argentine'],
  default: ['French', 'Italian', 'Indian'],
};

const nameToArea = new Map();
for (const row of mealDbAreas.meals) {
  nameToArea.set(row.strCountry.toLowerCase(), row.strArea);
}

/** Typical dish keywords per country from cuisine guide */
export function getCountryDishCatalog(countryCode, countryName) {
  const code = (countryCode || '').toUpperCase();
  const cuisine = CUISINE_BY_CODE[code] || '';
  const afterColon = cuisine.includes(':') ? cuisine.split(':').slice(1).join(':') : cuisine;
  const parts = afterColon
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length > 8 &&
        !/halal|moderate|portions|style|lean|whole|balanced|vegetables|grains|proteins|nuts|fruits|dairy|meals|foods|dishes/i.test(
          s,
        ),
    );

  const extras = REGION_DISH_EXTRAS[code] || [];
  const merged = [...new Set([...parts, ...extras])].map((name) => ({
    name,
    searchTerms: buildSearchTerms(name, countryName),
  }));
  return merged.slice(0, 24);
}

const REGION_DISH_EXTRAS = {
  PK: ['Chicken Biryani', 'Butter Chicken', 'Daal', 'Chapati', 'Chicken Karahi', 'Chana Masala'],
  IN: ['Chicken Biryani', 'Butter Chicken', 'Palak Paneer', 'Dal Tadka', 'Roti', 'Tandoori Chicken'],
  AF: ['Kabuli Pulao', 'Mantu', 'Ashak', 'Bolani', 'Qorma', 'Kebab Tikka'],
  BD: ['Biryani', 'Fish Curry', 'Lentil Dal', 'Rice'],
  US: ['Grilled Chicken', 'Caesar Salad', 'Oatmeal', 'Turkey Sandwich'],
  BE: ['Carbonnade Flamande', 'Moules Frites', 'Waterzooi', 'Belgian Waffles', 'Stoemp'],
  BH: ['Machboos', 'Shawarma', 'Hummus', 'Grilled Fish', 'Lamb Kabsa'],
  GB: ['Fish and Chips', 'English Breakfast', 'Shepherd Pie', 'Roast Chicken'],
  CN: ['Kung Pao Chicken', 'Fried Rice', 'Dim Sum', 'Hot and Sour Soup'],
  JP: ['Teriyaki Chicken', 'Miso Soup', 'Sushi', 'Ramen'],
  MX: ['Tacos', 'Enchiladas', 'Guacamole', 'Chicken Fajitas'],
  IT: ['Spaghetti Bolognese', 'Margherita Pizza', 'Risotto', 'Lasagne'],
  FR: ['Coq au Vin', 'Ratatouille', 'French Onion Soup', 'Croissant'],
  EG: ['Ful Medames', 'Koshari', 'Grilled Chicken', 'Falafel'],
  TR: ['Kebab', 'Lahmacun', 'Menemen', 'Pide'],
  SA: ['Kabsa', 'Shawarma', 'Hummus', 'Grilled Lamb'],
  BR: ['Feijoada', 'Grilled Picanha', 'Rice and Beans', 'Moqueca'],
  NG: ['Jollof Rice', 'Egusi Soup', 'Suya', 'Pounded Yam'],
  PH: ['Adobo', 'Sinigang', 'Grilled Fish', 'Pancit'],
  TH: ['Pad Thai', 'Green Curry', 'Tom Yum Soup', 'Basil Chicken'],
  VN: ['Pho', 'Banh Mi', 'Spring Rolls', 'Com Tam'],
  DE: ['Schnitzel', 'Sauerkraut', 'Bratwurst', 'Potato Salad'],
  ES: ['Paella', 'Tortilla', 'Gazpacho', 'Patatas Bravas'],
  GR: ['Greek Salad', 'Moussaka', 'Souvlaki', 'Tzatziki'],
  LB: ['Hummus', 'Tabbouleh', 'Shawarma', 'Fattoush'],
  AE: ['Shawarma', 'Hummus', 'Machboos', 'Grilled Fish'],
};

function buildSearchTerms(dishName, countryName) {
  const clean = dishName.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  return [
    clean,
    `${clean} ${countryName}`,
    clean.split(' ').slice(0, 2).join(' '),
  ].filter(Boolean);
}

export function resolveCountryName(countryCode, countryName) {
  const code = (countryCode || '').toUpperCase();
  const name = (countryName || '').trim();
  if (name.length > 2 && !/^[A-Z]{2}$/i.test(name)) return name;
  return isoCountries[code] || name || 'Pakistan';
}

export function getMealDbAreasForCountry(countryCode, countryName) {
  const resolved = resolveCountryName(countryCode, countryName);
  const nameKey = resolved.toLowerCase().trim();
  const primary = nameToArea.get(nameKey);
  const areas = [];
  if (primary) areas.push(primary);
  const neighbors = AREA_NEIGHBORS[primary] || [];
  for (const n of neighbors) {
    if (!areas.includes(n)) areas.push(n);
  }
  return areas;
}

function tokenSet(s) {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );
}

function overlapScore(a, b) {
  const ta = tokenSet(a);
  const tb = tokenSet(b);
  if (!ta.size || !tb.size) return 0;
  let hit = 0;
  for (const t of ta) if (tb.has(t)) hit++;
  return hit / Math.max(ta.size, tb.size);
}

export function closestCatalogDish(food, catalog) {
  let best = null;
  let bestScore = 0;
  for (const c of catalog) {
    const s = overlapScore(food, c.name);
    if (s > bestScore) {
      bestScore = s;
      best = c;
    }
  }
  return bestScore >= 0.35 ? best : null;
}

const GENERIC_WESTERN = [
  /oatmeal\b/i,
  /grilled chicken salad/i,
  /salmon bowl/i,
  /caesar salad/i,
  /turkey wrap/i,
  /quinoa bowl/i,
  /greek yogurt/i,
  /protein oats/i,
  /chicken lettuce wraps/i,
  /baked cod/i,
  /mediterranean quinoa/i,
  /herb-roasted chicken/i,
  /egg-white omelette/i,
  /plain oatmeal/i,
  /grilled chicken with salad\b/i,
  /chicken salad\b/i,
];

export function alignFoodToCountry(food, countryCode, countryName, slotIndex = 0) {
  const catalog = getCountryDishCatalog(countryCode, countryName).filter((c) => c.name.length > 8);
  if (!catalog.length) return food;

  const isGeneric = GENERIC_WESTERN.some((re) => re.test(food));
  const hit = closestCatalogDish(food, catalog);

  if (isGeneric) {
    return catalog[slotIndex % catalog.length]?.name || hit?.name || food;
  }
  if (hit && overlapScore(food, hit.name) < 0.45) {
    return hit.name;
  }
  return food;
}
