/**
 * Structured country meal library — unique dishes, macros, cost tiers, cuisine tags.
 * Used as primary fallback seed and AI prompt anchor for PK, IN, AF, DE, US.
 */

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function meal(name, food, kcal, protein, carbs, fat, opts = {}) {
  return {
    name,
    items: [
      {
        food,
        kcal,
        protein,
        carbs,
        fat,
        servingSize: opts.servingSize || '1 plate',
        cuisineTag: opts.cuisineTag,
        estimatedCost: opts.estimatedCost ?? 3,
        imageUrl: opts.imageUrl || null,
      },
    ],
  };
}

function day(theme, breakfast, lunch, dinner, snack) {
  return { theme, meals: [breakfast, lunch, dinner, snack] };
}

/** cost: 1=low, 2=medium, 3=high (USD equivalent per serving) */
const LIBRARY = {
  PK: {
    lose: {
      low: [
        day('Light desi', meal('Breakfast', 'Vegetable upma with peas', 260, 10, 42, 6, { cuisineTag: 'Pakistani', estimatedCost: 1.2, servingSize: '1 bowl' }), meal('Lunch', 'Daal chawal with cucumber raita', 380, 18, 52, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.5 }), meal('Dinner', 'Chana masala with 1 chapati', 360, 16, 48, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.4, imageUrl: 'https://www.themealdb.com/images/media/meals/vyjbop2585905011.jpg' }), meal('Snack', 'Roasted chana & green tea', 150, 8, 18, 4, { cuisineTag: 'Pakistani', estimatedCost: 0.5 })),
        day('Protein focus', meal('Breakfast', 'Boiled eggs with whole-wheat roti', 290, 22, 28, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.0 }), meal('Lunch', 'Chicken karahi with salad (minimal oil)', 390, 44, 12, 16, { cuisineTag: 'Pakistani', estimatedCost: 2.0, imageUrl: 'https://www.themealdb.com/images/media/meals/uuxwvq1483908761.jpg' }), meal('Dinner', 'Mixed vegetable curry with chapati', 370, 14, 48, 12, { cuisineTag: 'Pakistani', estimatedCost: 1.3 }), meal('Snack', 'Plain yogurt with flax seeds', 140, 12, 10, 6, { cuisineTag: 'Pakistani', estimatedCost: 0.6 })),
        day('Fiber day', meal('Breakfast', 'Oats porridge with cinnamon', 270, 10, 44, 6, { cuisineTag: 'Pakistani', estimatedCost: 0.8 }), meal('Lunch', 'Chana masala with salad', 360, 16, 48, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.4 }), meal('Dinner', 'Grilled fish with steamed vegetables', 380, 38, 18, 14, { cuisineTag: 'Pakistani', estimatedCost: 2.2, imageUrl: 'https://www.themealdb.com/images/media/meals/r7mcjm1780261264.jpg' }), meal('Snack', 'Apple slices with almonds', 160, 4, 18, 8, { cuisineTag: 'Pakistani', estimatedCost: 0.7 })),
        day('Lean plates', meal('Breakfast', 'Besan cheela with mint chutney', 280, 14, 32, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.0 }), meal('Lunch', 'Tandoori chicken with raita', 400, 46, 8, 18, { cuisineTag: 'Pakistani', estimatedCost: 2.1 }), meal('Dinner', 'Palak daal with 1 chapati', 360, 16, 44, 10, { cuisineTag: 'Pakistani', estimatedCost: 1.2, imageUrl: 'https://www.themealdb.com/images/media/meals/qrtpyw1663908004.jpg' }), meal('Snack', 'Buttermilk (chaas)', 80, 4, 8, 2, { cuisineTag: 'Pakistani', estimatedCost: 0.3 })),
        day('Cardio fuel', meal('Breakfast', 'Poha with peanuts & lemon', 300, 8, 46, 10, { cuisineTag: 'Pakistani', estimatedCost: 0.9 }), meal('Lunch', 'Grilled kebab with salad', 370, 40, 10, 18, { cuisineTag: 'Pakistani', estimatedCost: 2.0 }), meal('Dinner', 'Mixed daal with steamed rice (small portion)', 390, 16, 50, 8, { cuisineTag: 'Pakistani', estimatedCost: 1.3 }), meal('Snack', 'Seasonal fruit bowl', 120, 2, 28, 0, { cuisineTag: 'Pakistani', estimatedCost: 0.5 })),
        day('Weekend balance', meal('Breakfast', 'Whole-wheat paratha with curd', 320, 12, 38, 12, { cuisineTag: 'Pakistani', estimatedCost: 1.1, imageUrl: 'https://www.themealdb.com/images/media/meals/hx335q1619789561.jpg' }), meal('Lunch', 'Chicken tikka with salad', 380, 42, 10, 16, { cuisineTag: 'Pakistani', estimatedCost: 2.2 }), meal('Dinner', 'Vegetable biryani (light oil)', 410, 12, 58, 12, { cuisineTag: 'Pakistani', estimatedCost: 1.8, imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg' }), meal('Snack', 'Roasted makhana', 130, 5, 20, 3, { cuisineTag: 'Pakistani', estimatedCost: 0.6 })),
        day('Recovery', meal('Breakfast', 'Moong daal chilla', 270, 16, 30, 8, { cuisineTag: 'Pakistani', estimatedCost: 1.0 }), meal('Lunch', 'Grilled chicken wrap in roti', 360, 38, 28, 12, { cuisineTag: 'Pakistani', estimatedCost: 1.9 }), meal('Dinner', 'Fish curry with steamed vegetables', 380, 34, 16, 18, { cuisineTag: 'Pakistani', estimatedCost: 2.3 }), meal('Snack', 'Coconut water & handful of nuts', 150, 3, 12, 10, { cuisineTag: 'Pakistani', estimatedCost: 0.8 })),
      ],
      medium: [
        day('Balanced start', meal('Breakfast', 'Paratha with omelette', 380, 16, 36, 18, { cuisineTag: 'Pakistani', estimatedCost: 2.0, imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg' }), meal('Lunch', 'Chicken biryani with raita', 480, 32, 58, 14, { cuisineTag: 'Pakistani', estimatedCost: 3.5, imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg' }), meal('Dinner', 'Butter chicken with chapati', 420, 36, 28, 18, { cuisineTag: 'Pakistani', estimatedCost: 3.8, imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg' }), meal('Snack', 'Kheer (small portion)', 180, 6, 32, 4, { cuisineTag: 'Pakistani', estimatedCost: 1.5, imageUrl: 'https://www.themealdb.com/images/media/meals/qspkkf1639026812.jpg' })),
      ],
      high: [
        day('Premium desi', meal('Breakfast', 'Nihari with naan', 520, 28, 48, 22, { cuisineTag: 'Pakistani', estimatedCost: 6.0, imageUrl: 'https://www.themealdb.com/images/media/meals/ssrrrs1503664277.jpg' }), meal('Lunch', 'Mutton karahi with naan', 620, 48, 42, 28, { cuisineTag: 'Pakistani', estimatedCost: 8.5 }), meal('Dinner', 'Chicken biryani with seekh kebab', 680, 52, 62, 24, { cuisineTag: 'Pakistani', estimatedCost: 9.0, imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg' }), meal('Snack', 'Dry fruits & premium lassi', 280, 10, 32, 12, { cuisineTag: 'Pakistani', estimatedCost: 4.0 })),
      ],
    },
    gain: { low: [], medium: [], high: [] },
    maintain: {
      low: [
        day('Budget maintain', meal('Breakfast', 'Vegetable upma', 320, 10, 48, 8, { cuisineTag: 'Pakistani', estimatedCost: 1.0 }), meal('Lunch', 'Daal chawal', 480, 18, 62, 12, { cuisineTag: 'Pakistani', estimatedCost: 1.4 }), meal('Dinner', 'Chana masala with roti', 460, 16, 52, 14, { cuisineTag: 'Pakistani', estimatedCost: 1.5 }), meal('Snack', 'Roasted chana', 140, 6, 18, 4, { cuisineTag: 'Pakistani', estimatedCost: 0.5 })),
      ],
      medium: [
        day('Balanced maintain', meal('Breakfast', 'Paratha with omelette', 420, 18, 38, 20, { cuisineTag: 'Pakistani', estimatedCost: 2.0 }), meal('Lunch', 'Chicken karahi with roti', 520, 42, 42, 18, { cuisineTag: 'Pakistani', estimatedCost: 3.5 }), meal('Dinner', 'Fish curry with rice', 500, 34, 48, 18, { cuisineTag: 'Pakistani', estimatedCost: 3.8 }), meal('Snack', 'Fruit with yogurt', 200, 8, 28, 6, { cuisineTag: 'Pakistani', estimatedCost: 1.2 })),
      ],
      high: [
        day('Premium maintain', meal('Breakfast', 'Nihari with naan', 520, 28, 48, 22, { cuisineTag: 'Pakistani', estimatedCost: 6.0, imageUrl: 'https://www.themealdb.com/images/media/meals/ssrrrs1503664277.jpg' }), meal('Lunch', 'Mutton biryani with raita', 620, 44, 58, 22, { cuisineTag: 'Pakistani', estimatedCost: 8.0 }), meal('Dinner', 'Butter chicken with naan', 580, 40, 42, 28, { cuisineTag: 'Pakistani', estimatedCost: 7.5, imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg' }), meal('Snack', 'Premium lassi & dates', 240, 8, 32, 8, { cuisineTag: 'Pakistani', estimatedCost: 3.5 })),
      ],
    },
  },
  IN: {
    lose: {
      low: [
        day('South Indian light', meal('Breakfast', 'Idli with sambar', 260, 10, 44, 4, { cuisineTag: 'Indian', estimatedCost: 1.0 }), meal('Lunch', 'Dal tadka with brown rice', 380, 18, 52, 8, { cuisineTag: 'Indian', estimatedCost: 1.4, imageUrl: 'https://www.themealdb.com/images/media/meals/qrtpyw1663908004.jpg' }), meal('Dinner', 'Palak paneer with roti', 390, 20, 38, 16, { cuisineTag: 'Indian', estimatedCost: 1.8 }), meal('Snack', 'Masala chai with roasted chana', 120, 4, 16, 4, { cuisineTag: 'Indian', estimatedCost: 0.4 })),
        day('North Indian lean', meal('Breakfast', 'Poha with peanuts', 280, 8, 42, 10, { cuisineTag: 'Indian', estimatedCost: 0.9 }), meal('Lunch', 'Tandoori chicken with salad', 400, 44, 10, 18, { cuisineTag: 'Indian', estimatedCost: 2.2 }), meal('Dinner', 'Mixed vegetable curry with chapati', 370, 14, 48, 12, { cuisineTag: 'Indian', estimatedCost: 1.3 }), meal('Snack', 'Coconut water', 60, 1, 14, 0, { cuisineTag: 'Indian', estimatedCost: 0.5 })),
      ],
      medium: [
        day('Classic Indian', meal('Breakfast', 'Masala dosa with chutney', 420, 12, 58, 14, { cuisineTag: 'Indian', estimatedCost: 2.5 }), meal('Lunch', 'Butter chicken with jeera rice', 520, 38, 48, 20, { cuisineTag: 'Indian', estimatedCost: 4.0, imageUrl: 'https://www.themealdb.com/images/media/meals/wyxwsp1486976797.jpg' }), meal('Dinner', 'Fish curry with steamed rice', 460, 34, 42, 16, { cuisineTag: 'Indian', estimatedCost: 3.5, imageUrl: 'https://www.themealdb.com/images/media/meals/r7mcjm1780261264.jpg' }), meal('Snack', 'Fruit lassi', 180, 6, 28, 4, { cuisineTag: 'Indian', estimatedCost: 1.2 })),
      ],
      high: [
        day('Premium thali', meal('Breakfast', 'Stuffed paratha with curd', 480, 16, 52, 20, { cuisineTag: 'Indian', estimatedCost: 3.5, imageUrl: 'https://www.themealdb.com/images/media/meals/hx335q1619789561.jpg' }), meal('Lunch', 'Lamb biryani with raita', 640, 42, 68, 24, { cuisineTag: 'Indian', estimatedCost: 8.0, imageUrl: 'https://www.themealdb.com/images/media/meals/x2fw9e1560460636.jpg' }), meal('Dinner', 'Paneer tikka masala with naan', 580, 32, 48, 28, { cuisineTag: 'Indian', estimatedCost: 6.5 }), meal('Snack', 'Kheer with pistachios', 240, 8, 38, 6, { cuisineTag: 'Indian', estimatedCost: 3.0, imageUrl: 'https://www.themealdb.com/images/media/meals/qspkkf1639026812.jpg' })),
      ],
    },
    gain: { low: [], medium: [], high: [] },
    maintain: { low: [], medium: [], high: [] },
  },
  AF: {
    lose: {
      low: [
        day('Afghan light', meal('Breakfast', 'Bolani with yogurt', 280, 10, 38, 10, { cuisineTag: 'Afghan', estimatedCost: 1.2 }), meal('Lunch', 'Ashak with mint yogurt', 360, 16, 48, 12, { cuisineTag: 'Afghan', estimatedCost: 1.6 }), meal('Dinner', 'Grilled chicken with salad', 380, 40, 12, 16, { cuisineTag: 'Afghan', estimatedCost: 2.0 }), meal('Snack', 'Dried apricots & almonds', 140, 4, 18, 6, { cuisineTag: 'Afghan', estimatedCost: 0.8 })),
        day('Kabuli style', meal('Breakfast', 'Flatbread with eggs', 300, 18, 28, 12, { cuisineTag: 'Afghan', estimatedCost: 1.0, imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg' }), meal('Lunch', 'Kabuli pulao (lean portion)', 420, 28, 52, 14, { cuisineTag: 'Afghan', estimatedCost: 2.2 }), meal('Dinner', 'Mantu with yogurt (steamed)', 390, 22, 38, 16, { cuisineTag: 'Afghan', estimatedCost: 1.8 }), meal('Snack', 'Green tea with dates', 100, 2, 22, 0, { cuisineTag: 'Afghan', estimatedCost: 0.5 })),
      ],
      medium: [
        day('Traditional Afghan', meal('Breakfast', 'Qorma with naan', 420, 18, 48, 16, { cuisineTag: 'Afghan', estimatedCost: 2.8 }), meal('Lunch', 'Kabuli pulao with lamb', 520, 36, 58, 18, { cuisineTag: 'Afghan', estimatedCost: 4.5 }), meal('Dinner', 'Kebab tikka with rice', 480, 42, 38, 20, { cuisineTag: 'Afghan', estimatedCost: 4.0 }), meal('Snack', 'Firni (small portion)', 180, 6, 28, 4, { cuisineTag: 'Afghan', estimatedCost: 1.5 })),
      ],
      high: [
        day('Premium Afghan', meal('Breakfast', 'Lamb qorma with naan', 560, 32, 48, 24, { cuisineTag: 'Afghan', estimatedCost: 6.0 }), meal('Lunch', 'Royal Kabuli pulao', 680, 44, 72, 22, { cuisineTag: 'Afghan', estimatedCost: 9.0 }), meal('Dinner', 'Mixed grill platter with rice', 720, 52, 48, 32, { cuisineTag: 'Afghan', estimatedCost: 10.0 }), meal('Snack', 'Baklava & cardamom tea', 280, 6, 38, 12, { cuisineTag: 'Afghan', estimatedCost: 4.0 })),
      ],
    },
    gain: { low: [], medium: [], high: [] },
  },
  DE: {
    lose: {
      low: [
        day('German light', meal('Breakfast', 'Whole-grain bread with cottage cheese', 280, 18, 32, 10, { cuisineTag: 'German', estimatedCost: 1.5 }), meal('Lunch', 'Schnitzel (baked) with sauerkraut', 400, 38, 18, 18, { cuisineTag: 'German', estimatedCost: 3.0 }), meal('Dinner', 'Lentil soup with rye bread', 360, 20, 48, 8, { cuisineTag: 'German', estimatedCost: 1.8 }), meal('Snack', 'Apple with quark', 120, 10, 16, 2, { cuisineTag: 'German', estimatedCost: 0.8 })),
      ],
      medium: [
        day('Classic German', meal('Breakfast', 'Brötchen with eggs & ham', 420, 24, 36, 18, { cuisineTag: 'German', estimatedCost: 2.5, imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg' }), meal('Lunch', 'Bratwurst with potato salad', 520, 28, 42, 26, { cuisineTag: 'German', estimatedCost: 4.0 }), meal('Dinner', 'Sauerbraten with red cabbage', 480, 36, 38, 20, { cuisineTag: 'German', estimatedCost: 5.0 }), meal('Snack', 'Pretzel with mustard', 180, 5, 32, 3, { cuisineTag: 'German', estimatedCost: 1.2 })),
      ],
      high: [
        day('Premium German', meal('Breakfast', 'Smoked salmon on rye', 480, 32, 28, 24, { cuisineTag: 'German', estimatedCost: 6.0 }), meal('Lunch', 'Wiener schnitzel with spaetzle', 640, 42, 52, 28, { cuisineTag: 'German', estimatedCost: 8.5 }), meal('Dinner', 'Schweinshaxe with sauerkraut', 720, 48, 38, 36, { cuisineTag: 'German', estimatedCost: 10.0 }), meal('Snack', 'Black forest cake slice', 280, 4, 38, 12, { cuisineTag: 'German', estimatedCost: 4.0 })),
      ],
    },
    gain: { low: [], medium: [], high: [] },
  },
  US: {
    lose: {
      low: [
        day('American lean', meal('Breakfast', 'Oatmeal with berries', 280, 10, 44, 6, { cuisineTag: 'American', estimatedCost: 1.2, imageUrl: 'https://www.themealdb.com/images/media/meals/1529444113.jpg' }), meal('Lunch', 'Grilled chicken salad', 380, 42, 18, 14, { cuisineTag: 'American', estimatedCost: 2.5, imageUrl: 'https://www.themealdb.com/images/media/meals/qptpvt1487339892.jpg' }), meal('Dinner', 'Baked salmon with vegetables', 420, 38, 16, 22, { cuisineTag: 'American', estimatedCost: 4.0, imageUrl: 'https://www.themealdb.com/images/media/meals/1548773377.jpg' }), meal('Snack', 'Greek yogurt with nuts', 160, 14, 12, 8, { cuisineTag: 'American', estimatedCost: 1.0 })),
      ],
      medium: [
        day('Balanced American', meal('Breakfast', 'Scrambled eggs with toast', 380, 22, 32, 16, { cuisineTag: 'American', estimatedCost: 2.0, imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg' }), meal('Lunch', 'Turkey sandwich with side salad', 460, 36, 42, 14, { cuisineTag: 'American', estimatedCost: 3.5 }), meal('Dinner', 'Grilled chicken with sweet potato', 520, 44, 38, 16, { cuisineTag: 'American', estimatedCost: 3.8 }), meal('Snack', 'Protein smoothie', 200, 20, 18, 4, { cuisineTag: 'American', estimatedCost: 2.0 })),
      ],
      high: [
        day('Premium American', meal('Breakfast', 'Avocado toast with poached eggs', 480, 24, 38, 26, { cuisineTag: 'American', estimatedCost: 5.0 }), meal('Lunch', 'Lobster roll with greens', 620, 38, 48, 28, { cuisineTag: 'American', estimatedCost: 12.0 }), meal('Dinner', 'Filet mignon with asparagus', 680, 52, 24, 36, { cuisineTag: 'American', estimatedCost: 15.0 }), meal('Snack', 'Artisan cheese plate', 280, 14, 8, 22, { cuisineTag: 'American', estimatedCost: 6.0 })),
      ],
    },
    gain: { low: [], medium: [], high: [] },
    maintain: {
      low: [
        day('Budget American', meal('Breakfast', 'Oatmeal with banana', 320, 10, 52, 8, { cuisineTag: 'American', estimatedCost: 1.0 }), meal('Lunch', 'Turkey sandwich with apple', 440, 28, 48, 12, { cuisineTag: 'American', estimatedCost: 2.2 }), meal('Dinner', 'Baked chicken with rice & beans', 480, 38, 52, 12, { cuisineTag: 'American', estimatedCost: 2.4 }), meal('Snack', 'Carrot sticks with hummus', 120, 4, 14, 6, { cuisineTag: 'American', estimatedCost: 0.8 })),
      ],
      medium: [
        day('Balanced American', meal('Breakfast', 'Scrambled eggs with toast', 380, 22, 32, 16, { cuisineTag: 'American', estimatedCost: 2.0, imageUrl: 'https://www.themealdb.com/images/media/meals/yvpuuy1511797244.jpg' }), meal('Lunch', 'Turkey sandwich with side salad', 460, 36, 42, 14, { cuisineTag: 'American', estimatedCost: 3.5 }), meal('Dinner', 'Grilled chicken with sweet potato', 520, 44, 38, 16, { cuisineTag: 'American', estimatedCost: 3.8 }), meal('Snack', 'Protein smoothie', 200, 20, 18, 4, { cuisineTag: 'American', estimatedCost: 2.0 })),
      ],
      high: [
        day('Premium American', meal('Breakfast', 'Avocado toast with poached eggs', 480, 24, 38, 26, { cuisineTag: 'American', estimatedCost: 5.0 }), meal('Lunch', 'Lobster roll with greens', 620, 38, 48, 28, { cuisineTag: 'American', estimatedCost: 12.0 }), meal('Dinner', 'Filet mignon with asparagus', 680, 52, 24, 36, { cuisineTag: 'American', estimatedCost: 15.0 }), meal('Snack', 'Artisan cheese plate', 280, 14, 8, 22, { cuisineTag: 'American', estimatedCost: 6.0 })),
      ],
    },
  },
};

const BUDGET_MAX_COST = { low: 2.5, medium: 5.0, high: 99 };

function filterByBudget(days, budget) {
  const max = BUDGET_MAX_COST[budget] || BUDGET_MAX_COST.medium;
  return days.filter((d) =>
    d.meals.every((m) => m.items.every((i) => (i.estimatedCost ?? 3) <= max)),
  );
}

function expandWeek(days, goal, countryCode) {
  if (days.length >= 7) return days.slice(0, 7);
  const out = [...days];
  while (out.length < 7) {
    const src = days[out.length % days.length];
    out.push({ ...src, theme: `${src.theme} · day ${out.length + 1}` });
  }
  return out;
}

function scaleMeals(meals, targetKcal) {
  const current = meals.reduce((s, m) => s + m.items.reduce((a, i) => a + i.kcal, 0), 0);
  if (!current || !targetKcal) return meals;
  const ratio = targetKcal / current;
  return meals.map((meal) => ({
    ...meal,
    items: meal.items.map((entry) => ({
      ...entry,
      kcal: Math.round(entry.kcal * ratio),
      protein: Math.round(entry.protein * ratio),
      carbs: Math.round(entry.carbs * ratio),
      fat: Math.max(1, Math.round(entry.fat * ratio)),
    })),
  }));
}

function pickBudgetPool(countryLib, goal, budget) {
  const candidates = [
    countryLib[goal]?.[budget],
    countryLib[goal]?.low,
    countryLib[goal]?.medium,
    countryLib.lose?.[budget],
    countryLib.lose?.low,
    countryLib.lose?.medium,
  ].filter((pool) => pool?.length);

  for (const pool of candidates) {
    const filtered = filterByBudget(pool, budget);
    if (filtered.length) return filtered;
  }
  return [];
}

/** Build 7-day diet from structured country library when available. */
export function buildCountryLibraryWeekDiet(profile) {
  const code = (profile.countryCode || 'PK').toUpperCase();
  const goal = profile.fitnessGoal === 'lose' || profile.fitnessGoal === 'gain' ? profile.fitnessGoal : 'maintain';
  const budget = profile.dietBudget || 'medium';
  const countryLib = LIBRARY[code];
  if (!countryLib) return null;

  const filtered = pickBudgetPool(countryLib, goal, budget);
  if (!filtered.length) return null;

  const weekTemplates = expandWeek(filtered, goal, code);
  const target = profile.calorieTarget || 2200;

  const days = DAY_NAMES.map((dayName, i) => {
    const tpl = weekTemplates[i] || weekTemplates[0];
    const meals = scaleMeals(tpl.meals, target);
    return {
      day: i + 1,
      dayName,
      theme: tpl.theme,
      meals,
      totalKcal: target,
    };
  });

  return {
    days,
    totalKcal: target,
    advice: `Personalized ${profile.countryName} ${goal} plan (${budget} budget).`,
    goal,
    source: 'country-library',
    countryCode: code,
    countryName: profile.countryName,
    dietBudget: budget,
  };
}

export function getCountryLibraryDishes(countryCode, budget = 'medium') {
  const code = (countryCode || 'PK').toUpperCase();
  const lib = LIBRARY[code];
  if (!lib) return [];
  const dishes = new Set();
  for (const goal of Object.keys(lib)) {
    for (const tier of Object.keys(lib[goal] || {})) {
      if (budget !== 'high' && tier === 'high' && budget === 'low') continue;
      if (budget === 'low' && tier !== 'low') continue;
      for (const day of lib[goal][tier] || []) {
        for (const meal of day.meals) {
          for (const item of meal.items) dishes.add(item.food);
        }
      }
    }
  }
  return [...dishes];
}

export { LIBRARY, BUDGET_MAX_COST };
