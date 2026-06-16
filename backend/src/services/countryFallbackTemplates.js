/**
 * Country + goal + health-aware 7-day fallback when Groq/AI is unavailable.
 */

import { buildCountryLibraryWeekDiet } from '../data/countryMealLibrary.js';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const CODE_TO_REGION = {
  PK: 'southAsian', IN: 'southAsian', BD: 'southAsian', LK: 'southAsian', NP: 'southAsian', AF: 'southAsian',
  SA: 'middleEast', AE: 'middleEast', BH: 'middleEast', QA: 'middleEast', KW: 'middleEast', OM: 'middleEast',
  YE: 'middleEast', JO: 'middleEast', LB: 'middleEast', SY: 'middleEast', IQ: 'middleEast', IR: 'middleEast',
  IL: 'middleEast', PS: 'middleEast', TR: 'middleEast', EG: 'middleEast',
  CN: 'eastAsian', JP: 'eastAsian', KR: 'eastAsian', KP: 'eastAsian', VN: 'eastAsian', TH: 'eastAsian',
  PH: 'eastAsian', MY: 'eastAsian', SG: 'eastAsian', ID: 'eastAsian', TW: 'eastAsian', HK: 'eastAsian', MO: 'eastAsian',
  US: 'americas', CA: 'americas', MX: 'americas', BR: 'americas', AR: 'americas', CO: 'americas', CL: 'americas', PE: 'americas',
  NG: 'african', ZA: 'african', KE: 'african', GH: 'african', ET: 'african', MA: 'african', DZ: 'african', TN: 'african',
  BE: 'european', FR: 'european', DE: 'european', IT: 'european', ES: 'european', GB: 'european', IE: 'european',
  NL: 'european', PL: 'european', PT: 'european', GR: 'european', SE: 'european', NO: 'european', DK: 'european',
  FI: 'european', AT: 'european', CH: 'european',
  AU: 'oceania', NZ: 'oceania',
};

function item(food, kcal, protein, carbs, fat) {
  return { food, kcal, protein, carbs, fat };
}

function day(theme, breakfast, lunch, dinner, snack) {
  return {
    theme,
    meals: [
      { name: 'Breakfast', items: [breakfast] },
      { name: 'Lunch', items: [lunch] },
      { name: 'Dinner', items: [dinner] },
      { name: 'Snack', items: [snack] },
    ],
  };
}

const SOUTH_ASIAN_LOSE = [
  day('Light desi start', item('Vegetable upma with peas', 260, 10, 42, 6), item('Grilled chicken with brown rice & salad', 380, 42, 32, 10), item('Daal chawal with cucumber raita', 400, 18, 52, 10), item('Roasted chana & green tea', 150, 8, 18, 4)),
  day('Protein focus', item('Boiled eggs with whole-wheat roti', 290, 22, 28, 10), item('Chicken karahi with salad (minimal oil)', 390, 44, 12, 16), item('Mixed vegetable curry with chapati', 370, 14, 48, 12), item('Plain yogurt with flax seeds', 140, 12, 10, 6)),
  day('Fiber day', item('Oats porridge with cinnamon', 270, 10, 44, 6), item('Chana masala with salad', 360, 16, 48, 10), item('Grilled fish with steamed vegetables', 380, 38, 18, 14), item('Apple slices with almonds', 160, 4, 18, 8)),
  day('Lean plates', item('Besan cheela with mint chutney', 280, 14, 32, 10), item('Tandoori chicken with raita', 400, 46, 8, 18), item('Palak daal with 1 chapati', 360, 16, 44, 10), item('Buttermilk (chaas)', 80, 4, 8, 2)),
  day('Cardio fuel', item('Poha with peanuts & lemon', 300, 8, 46, 10), item('Grilled kebab with salad', 370, 40, 10, 18), item('Mixed daal with steamed rice (small portion)', 390, 16, 50, 8), item('Seasonal fruit bowl', 120, 2, 28, 0)),
  day('Weekend balance', item('Whole-wheat paratha with curd', 320, 12, 38, 12), item('Chicken tikka with salad', 380, 42, 10, 16), item('Vegetable biryani (light oil)', 410, 12, 58, 12), item('Roasted makhana', 130, 5, 20, 3)),
  day('Recovery', item('Moong daal chilla', 270, 16, 30, 8), item('Grilled chicken wrap in roti', 360, 38, 28, 12), item('Fish curry with steamed vegetables', 380, 34, 16, 18), item('Coconut water & handful of nuts', 150, 3, 12, 10)),
];

const SOUTH_ASIAN_GAIN = [
  day('Power breakfast', item('Paratha with eggs & lassi', 520, 22, 52, 24), item('Chicken biryani with raita', 680, 38, 72, 22), item('Beef nihari with naan', 720, 48, 58, 28), item('Dry fruits & milk', 340, 12, 38, 16)),
  day('Mass lunch', item('Halwa puri style oats & banana', 540, 16, 68, 18), item('Mutton karahi with rice', 700, 46, 62, 26), item('Grilled chicken with daal & roti', 680, 52, 58, 22), item('Peanut butter roti roll', 360, 14, 42, 16)),
  day('Heavy dinner', item('Omelette with cheese paratha', 560, 28, 48, 28), item('Chicken handi with jeera rice', 720, 50, 68, 24), item('Seekh kebab with chana & naan', 740, 48, 62, 28), item('Protein shake with dates', 320, 24, 36, 8)),
  day('Snack load', item('Porridge with nuts & honey', 500, 18, 62, 18), item('Butter chicken with rice', 760, 44, 72, 28), item('Daal gosht with roti', 700, 46, 58, 26), item('Trail mix & yogurt', 380, 16, 32, 20)),
  day('Post-workout', item('Eggs, toast & fruit smoothie', 580, 32, 58, 22), item('Chicken pulao with salad', 680, 48, 64, 22), item('Grilled lamb chops with potatoes', 780, 52, 48, 32), item('Paneer cubes with chutney', 340, 22, 8, 24)),
  day('Weekend bulk', item('Nihari-style oats with ghee', 560, 24, 54, 26), item('Mixed grill platter with rice', 760, 56, 58, 32), item('Fish fry with masala rice', 720, 42, 68, 26), item('Milk with almonds', 300, 14, 28, 14)),
  day('Refuel', item('Chana bowl with whole-wheat roti', 540, 20, 62, 20), item('Chicken korma with naan', 740, 44, 68, 28), item('Keema matar with roti', 700, 48, 52, 28), item('Banana milkshake', 360, 10, 52, 12)),
];

const SOUTH_ASIAN_MAINTAIN = [
  day('Balanced desi', item('Paratha with omelette', 420, 18, 38, 20), item('Chicken karahi with roti & salad', 520, 42, 42, 18), item('Daal chawal with vegetables', 500, 18, 62, 12), item('Fruit with yogurt', 200, 8, 28, 6)),
  day('Fresh bowls', item('Poha with vegetables', 380, 10, 52, 12), item('Grilled fish with rice', 480, 38, 48, 14), item('Mixed vegetable curry with chapati', 460, 14, 52, 14), item('Chai with biscuits (2)', 180, 4, 28, 6)),
  day('Home style', item('Halwa oats with nuts', 400, 12, 48, 16), item('Chicken tikka with daal', 520, 44, 32, 18), item('Vegetable biryani with raita', 540, 16, 68, 16), item('Roasted peanuts', 160, 8, 6, 12)),
  day('Quick prep', item('Boiled eggs with toast', 360, 22, 32, 14), item('Chana masala with roti', 480, 18, 58, 14), item('Grilled chicken with salad', 460, 42, 12, 22), item('Seasonal fruit', 120, 2, 28, 0)),
  day('Family meal', item('Upma with coconut chutney', 390, 10, 48, 14), item('Mutton pulao (lean cut)', 560, 36, 58, 20), item('Palak paneer with roti', 520, 24, 42, 24), item('Lassi (small)', 140, 6, 18, 4)),
  day('Meal prep', item('Overnight oats with dates', 410, 14, 58, 12), item('Chicken handi with rice', 540, 46, 48, 18), item('Fish curry with chapati', 500, 34, 42, 18), item('Mixed nuts', 200, 6, 8, 16)),
  day('Relaxed', item('French toast style paratha', 430, 14, 44, 20), item('BBQ chicken with salad & rice', 560, 48, 46, 18), item('Mixed daal with vegetables', 480, 20, 54, 12), item('Kheer portion (small)', 220, 6, 36, 6)),
];

const MIDDLE_EAST_LOSE = [
  day('Light Levant start', item('Labneh with cucumber & olive oil', 240, 14, 12, 16), item('Grilled chicken shawarma bowl', 380, 42, 22, 14), item('Grilled fish with tabbouleh', 390, 36, 18, 16), item('Dates (2) with green tea', 120, 2, 28, 0)),
  day('Protein focus', item('Boiled eggs with whole pita', 280, 22, 26, 10), item('Chicken kabsa (light rice portion)', 400, 38, 36, 12), item('Lentil soup with salad', 340, 18, 38, 8), item('Hummus with carrot sticks', 150, 6, 14, 8)),
  day('Low-oil day', item('Foul medames with tomato', 270, 14, 32, 8), item('Grilled kebab with salad', 370, 40, 10, 18), item('Baked chicken with roasted vegetables', 380, 38, 16, 16), item('Plain yogurt', 100, 10, 8, 2)),
  day('Fiber boost', item('Oats with cinnamon & nuts', 280, 10, 38, 10), item('Chickpea salad with tahini (light)', 360, 16, 32, 16), item('Grilled salmon with greens', 400, 36, 8, 22), item('Orange slices', 80, 1, 18, 0)),
  day('Lean shawarma', item('Shakshuka with 1 pita', 300, 16, 28, 14), item('Turkey shawarma plate with salad', 380, 42, 18, 16), item('Vegetable tagine with couscous (small)', 390, 12, 48, 10), item('Herbal tea & almonds', 140, 5, 6, 10)),
  day('Weekend balance', item('Manakish zaatar with labneh', 320, 12, 38, 14), item('Grilled lamb kofta with salad', 400, 36, 12, 22), item('Machboos chicken (moderate rice)', 410, 34, 42, 14), item('Fresh fruit', 110, 1, 26, 0)),
  day('Recovery', item('Smoothie with yogurt & berries', 260, 14, 32, 8), item('Grilled chicken with hummus & salad', 370, 40, 16, 16), item('Fish tagine with vegetables', 380, 34, 14, 18), item('Cucumber mint water', 20, 0, 4, 0)),
];

const MIDDLE_EAST_GAIN = [
  day('Power breakfast', item('Ful medames with olive oil & pita', 520, 18, 58, 20), item('Lamb kabsa with salad', 720, 44, 68, 26), item('Mixed grill with rice & hummus', 780, 52, 58, 32), item('Dates & nuts mix', 340, 6, 48, 14)),
  day('Mass lunch', item('Shakshuka with cheese & bread', 560, 24, 48, 28), item('Chicken mandi with rice', 740, 48, 72, 24), item('Beef shawarma plate with fries', 760, 46, 62, 28), item('Labneh with honey', 320, 12, 28, 18)),
  day('Heavy dinner', item('Cheese manakish with eggs', 580, 26, 52, 28), item('Mutton biryani style rice platter', 780, 42, 78, 28), item('Grilled lamb chops with maqluba rice', 820, 54, 58, 36), item('Protein shake', 300, 24, 18, 10)),
  day('Snack load', item('Pita with peanut butter & banana', 540, 18, 62, 22), item('Kuwaiti machboos with chicken', 720, 46, 68, 26), item('Kebab platter with rice & tahini', 760, 50, 58, 30), item('Trail mix', 360, 12, 32, 20)),
  day('Post-workout', item('Oats with milk & dates', 560, 20, 68, 18), item('Grilled chicken with rice & hummus', 680, 52, 58, 22), item('Beef tagine with couscous', 740, 48, 62, 26), item('Yogurt with honey', 280, 12, 36, 8)),
  day('Weekend bulk', item('Fatteh with chickpeas & yogurt', 580, 22, 58, 26), item('Mixed mezze with grilled meat & bread', 780, 48, 62, 32), item('Fish sayadieh with rice', 720, 42, 68, 24), item('Milk with figs', 320, 10, 42, 10)),
  day('Refuel', item('Eggs with halloumi & pita', 560, 32, 42, 28), item('Chicken ouzi rice platter', 760, 48, 72, 26), item('Lamb haneeth with rice', 800, 52, 62, 34), item('Smoothie bowl', 340, 14, 48, 10)),
];

const MIDDLE_EAST_MAINTAIN = [
  day('Balanced Levant', item('Labneh, olives & pita', 400, 16, 38, 18), item('Chicken shawarma plate with salad', 520, 42, 38, 18), item('Grilled fish with rice & tahini', 540, 38, 48, 16), item('Fresh fruit', 120, 2, 28, 0)),
  day('Fresh mezze', item('Hummus with vegetables & bread', 420, 14, 42, 18), item('Kofta with tabbouleh & rice', 540, 36, 48, 20), item('Lentil soup with grilled chicken', 500, 38, 38, 14), item('Mixed nuts', 180, 6, 8, 14)),
  day('Home style', item('Shakshuka with pita', 440, 18, 38, 22), item('Machboos with salad', 560, 40, 52, 18), item('Vegetable tagine with couscous', 520, 16, 58, 16), item('Turkish coffee & dates', 160, 2, 32, 2)),
  day('Quick prep', item('Boiled eggs with ful', 380, 22, 32, 16), item('Grilled kebab wrap', 500, 38, 42, 18), item('Chicken biryani style (moderate)', 540, 32, 58, 18), item('Yogurt', 120, 10, 10, 4)),
  day('Family meal', item('Manakish with cheese', 460, 16, 48, 22), item('Mixed grill with rice', 580, 46, 48, 24), item('Sayadieh fish with salad', 520, 36, 42, 18), item('Kunafa portion (small)', 220, 6, 32, 8)),
  day('Meal prep', item('Overnight oats with tahini', 410, 14, 48, 16), item('Chicken mandi bowl', 560, 44, 52, 18), item('Lamb stew with vegetables', 540, 38, 32, 24), item('Chai with biscuits', 180, 4, 28, 6)),
  day('Relaxed', item('Pita with honey & nuts', 430, 12, 52, 16), item('Seafood platter with rice', 580, 42, 48, 22), item('Mujadara with salad', 480, 18, 58, 14), item('Fresh juice', 140, 2, 32, 0)),
];

const EAST_ASIAN_LOSE = [
  day('Light start', item('Miso soup with tofu & greens', 220, 16, 12, 10), item('Grilled chicken donburi (half rice)', 360, 38, 32, 8), item('Steamed fish with bok choy', 380, 36, 8, 18), item('Edamame', 120, 10, 8, 5)),
  day('Protein focus', item('Boiled eggs with congee', 280, 20, 28, 8), item('Chicken teriyaki with salad', 390, 42, 18, 14), item('Tofu stir-fry with vegetables', 340, 22, 18, 16), item('Green tea & rice crackers', 80, 2, 16, 1)),
  day('Steamed day', item('Vegetable dumplings (steamed)', 260, 12, 32, 8), item('Pho with lean beef', 380, 32, 38, 10), item('Steamed salmon with greens', 400, 38, 6, 22), item('Seasonal fruit', 100, 1, 24, 0)),
  day('Low-oil wok', item('Oats with soy milk', 270, 12, 38, 8), item('Chicken lettuce wraps', 360, 40, 12, 16), item('Vegetable curry with small rice portion', 370, 12, 48, 12), item('Seaweed snack', 40, 2, 4, 1)),
  day('Lean bowls', item('Congee with egg white', 250, 18, 30, 4), item('Sushi roll (8 pc) with salad', 380, 22, 48, 10), item('Grilled chicken with kimchi & vegetables', 390, 42, 12, 16), item('Almonds', 140, 5, 4, 12)),
  day('Weekend balance', item('Egg rice bowl (small portion)', 320, 14, 42, 8), item('Pad thai with extra vegetables', 410, 18, 52, 14), item('Hot pot lean protein & greens', 400, 36, 16, 18), item('Yogurt', 100, 8, 10, 2)),
  day('Recovery', item('Smoothie with tofu', 240, 16, 28, 8), item('Grilled fish rice bowl (light)', 370, 36, 32, 10), item('Miso salmon with vegetables', 380, 34, 8, 20), item('Herbal tea', 5, 0, 1, 0)),
];

const EAST_ASIAN_GAIN = [
  day('Power breakfast', item('Rice porridge with egg & pork', 520, 22, 62, 16), item('Beef ramen with egg', 680, 38, 72, 22), item('Teriyaki salmon with rice', 720, 42, 68, 24), item('Onigiri (2) with tuna', 340, 14, 48, 8)),
  day('Mass lunch', item('Pancake stack with syrup & milk', 560, 16, 72, 20), item('Korean bibimbap with bulgogi', 740, 46, 78, 22), item('Pork belly rice bowl', 780, 38, 72, 32), item('Protein shake', 320, 24, 28, 8)),
  day('Heavy dinner', item('Congee with egg & youtiao', 580, 20, 68, 22), item('Kung pao chicken with rice', 720, 44, 68, 26), item('Sushi platter with miso soup', 760, 42, 78, 22), item('Milk tea (moderate)', 360, 6, 58, 10)),
  day('Snack load', item('Toast with peanut butter & banana', 540, 16, 62, 22), item('Thai basil chicken with rice', 700, 42, 72, 24), item('Dim sum platter with noodles', 760, 38, 82, 26), item('Trail mix', 340, 10, 32, 18)),
  day('Post-workout', item('Oats with soy milk & honey', 560, 20, 68, 16), item('Chicken katsu curry with rice', 740, 44, 78, 24), item('Beef stir-fry with noodles', 780, 48, 62, 28), item('Yogurt drink', 280, 10, 42, 6)),
  day('Weekend bulk', item('Eggs & rice breakfast platter', 580, 28, 58, 24), item('Hot pot with meat & noodles', 820, 48, 72, 32), item('Peking duck style chicken with pancakes', 760, 46, 58, 32), item('Sweet bun (2)', 320, 8, 58, 6)),
  day('Refuel', item('Porridge with nuts & dates', 540, 16, 68, 18), item('Pho extra meat with rice noodles', 720, 44, 72, 20), item('Grilled eel rice bowl', 780, 42, 78, 24), item('Mango sticky rice (small)', 340, 4, 68, 8)),
];

const EAST_ASIAN_MAINTAIN = [
  day('Balanced bowls', item('Miso soup with rice & egg', 400, 16, 48, 12), item('Chicken teriyaki bento', 520, 38, 52, 16), item('Steamed fish with vegetables & rice', 540, 36, 42, 16), item('Fruit', 100, 1, 24, 0)),
  day('Fresh wok', item('Congee with vegetables', 380, 10, 52, 8), item('Stir-fry tofu with rice', 480, 22, 58, 14), item('Grilled chicken with kimchi', 500, 42, 18, 22), item('Green tea mochi (1)', 120, 2, 24, 2)),
  day('Home style', item('Rice with natto & egg', 420, 18, 48, 14), item('Pad thai with shrimp', 540, 28, 58, 18), item('Hot pot balanced plate', 560, 32, 48, 22), item('Soy milk', 140, 8, 16, 4)),
  day('Quick prep', item('Onigiri with salmon', 360, 12, 48, 10), item('Pho with chicken', 500, 32, 52, 14), item('Vegetable curry with rice', 480, 14, 58, 16), item('Seaweed salad', 80, 2, 8, 4)),
  day('Family meal', item('Dim sum variety plate', 460, 18, 52, 18), item('Korean BBQ chicken with sides', 580, 42, 48, 22), item('Sushi & soup combo', 560, 32, 62, 16), item('Fruit tea', 120, 0, 30, 0)),
  day('Meal prep', item('Overnight oats Asian style', 410, 14, 52, 12), item('Beef bowl with vegetables', 540, 38, 48, 20), item('Steamed dumplings with greens', 500, 24, 48, 18), item('Mixed nuts', 180, 6, 8, 14)),
  day('Relaxed', item('Pancakes with fruit', 440, 12, 52, 16), item('Ramen with egg & pork', 580, 28, 62, 22), item('Grilled fish teriyaki rice', 540, 36, 48, 18), item('Ice cream scoop', 200, 4, 24, 10)),
];

const AMERICAS_LOSE = [
  day('Light start', item('Oatmeal with berries', 260, 10, 42, 6), item('Grilled chicken salad', 380, 42, 18, 14), item('Baked salmon with broccoli', 400, 38, 12, 18), item('Greek yogurt', 150, 14, 12, 4)),
  day('Protein focus', item('Egg scramble with whole-grain toast', 290, 22, 28, 10), item('Turkey wrap with avocado', 390, 40, 24, 14), item('Lean beef with sweet potato', 400, 42, 28, 12), item('Apple with peanut butter', 160, 4, 18, 8)),
  day('Salad day', item('Smoothie bowl', 270, 12, 38, 8), item('Quinoa bowl with black beans', 360, 18, 48, 10), item('Grilled fish tacos (corn tortilla)', 380, 36, 22, 14), item('Hummus with veggies', 140, 6, 12, 8)),
  day('Lean grill', item('Whole-grain toast with eggs', 280, 18, 28, 10), item('Chicken Caesar salad (light dressing)', 370, 38, 14, 16), item('Turkey chili with vegetables', 390, 34, 28, 12), item('Cottage cheese', 120, 14, 6, 4)),
  day('Meal prep', item('Protein pancakes', 300, 22, 32, 8), item('Tuna salad plate', 360, 38, 12, 16), item('Grilled chicken with greens', 380, 42, 10, 14), item('Mixed berries', 100, 2, 22, 0)),
  day('Weekend balance', item('Avocado toast with egg', 320, 16, 28, 16), item('Burrito bowl (light rice)', 410, 32, 38, 14), item('Baked cod with vegetables', 400, 36, 14, 16), item('Almonds', 130, 5, 4, 10)),
  day('Recovery', item('Overnight oats', 270, 12, 38, 8), item('Grilled shrimp salad', 360, 36, 12, 16), item('Chicken soup with vegetables', 380, 32, 24, 10), item('Protein bar', 180, 15, 18, 6)),
];

const AMERICAS_GAIN = [
  day('Power breakfast', item('Protein oats with banana & peanut butter', 520, 22, 58, 18), item('Beef burrito bowl with rice & beans', 680, 42, 72, 22), item('Sirloin steak with sweet potato', 720, 52, 48, 28), item('Trail mix & milk', 340, 12, 32, 16)),
  day('Mass lunch', item('Pancakes with eggs & bacon', 560, 28, 52, 24), item('Double chicken sandwich with fries', 740, 48, 68, 26), item('BBQ ribs with cornbread', 780, 46, 58, 32), item('Protein shake', 320, 24, 28, 8)),
  day('Heavy dinner', item('Bagel with cream cheese & eggs', 580, 24, 58, 26), item('Pasta with meat sauce & garlic bread', 720, 38, 78, 24), item('Grilled ribeye with mashed potatoes', 820, 54, 48, 36), item('Peanut butter sandwich', 360, 14, 32, 18)),
  day('Snack load', item('French toast with syrup', 540, 16, 68, 18), item('Cheeseburger with sweet potato fries', 760, 44, 62, 32), item('Chicken alfredo pasta', 740, 42, 68, 28), item('Ice cream with nuts', 380, 8, 42, 18)),
  day('Post-workout', item('Eggs, toast & fruit smoothie', 580, 32, 58, 22), item('Steak bowl with rice & avocado', 720, 48, 58, 28), item('Salmon with rice & vegetables', 680, 44, 52, 22), item('Greek yogurt with honey', 280, 16, 32, 8)),
  day('Weekend bulk', item('Full breakfast platter', 620, 32, 58, 28), item('Pizza (2 slices) with chicken wings', 800, 48, 62, 36), item('Pulled pork with coleslaw & bun', 780, 46, 58, 32), item('Milkshake', 360, 10, 48, 14)),
  day('Refuel', item('Waffles with peanut butter', 560, 18, 62, 22), item('Loaded nachos with ground beef', 740, 38, 58, 38), item('Roast chicken with stuffing & gravy', 760, 48, 52, 28), item('Granola bar & banana', 340, 8, 48, 12)),
];

const AMERICAS_MAINTAIN = [
  day('Balanced plates', item('Avocado toast with poached eggs', 420, 18, 38, 20), item('Chicken quinoa bowl', 520, 38, 48, 18), item('Herb-roasted chicken with rice', 540, 42, 42, 18), item('Apple with almond butter', 200, 6, 22, 10)),
  day('Fresh bowls', item('Greek yogurt parfait', 380, 16, 48, 12), item('Turkey sandwich with salad', 480, 32, 42, 16), item('Grilled salmon with vegetables', 520, 40, 18, 22), item('Mixed nuts', 180, 6, 8, 14)),
  day('Home style', item('Omelette with toast', 400, 22, 32, 18), item('Taco plate with lean beef', 540, 34, 48, 20), item('Baked chicken with roasted carrots', 520, 38, 38, 18), item('Fruit cup', 120, 2, 28, 0)),
  day('Quick prep', item('Overnight oats', 360, 12, 48, 12), item('Caesar salad with grilled chicken', 480, 36, 22, 24), item('Pasta primavera with chicken', 500, 28, 52, 16), item('String cheese', 80, 7, 1, 6)),
  day('Family meal', item('Pancakes with fruit', 460, 14, 52, 16), item('Meatloaf with mashed potatoes', 580, 36, 48, 24), item('Fish and chips (baked)', 560, 32, 48, 22), item('Popcorn', 140, 4, 18, 6)),
  day('Meal prep', item('Egg muffins with vegetables', 410, 24, 18, 22), item('Chicken stir-fry with rice', 540, 38, 48, 18), item('Turkey chili with cornbread', 520, 34, 48, 16), item('Protein smoothie', 220, 18, 22, 6)),
  day('Relaxed', item('Bagel with lox & cream cheese', 430, 18, 42, 20), item('BBQ chicken with coleslaw', 560, 42, 38, 22), item('Vegetable lasagna', 540, 24, 52, 22), item('Dark chocolate square', 160, 2, 16, 10)),
];

const EUROPEAN_LOSE = [
  day('Light continental', item('Greek yogurt with honey & nuts', 260, 14, 28, 8), item('Grilled chicken with mixed salad', 380, 40, 14, 16), item('Baked white fish with steamed vegetables', 400, 36, 12, 14), item('Fresh berries', 100, 2, 20, 0)),
  day('Protein focus', item('Boiled eggs with rye bread', 290, 22, 24, 12), item('Turkey breast with roasted vegetables', 390, 42, 16, 14), item('Lentil soup with whole-grain bread', 360, 18, 42, 8), item('Cottage cheese', 120, 14, 6, 4)),
  day('Mediterranean lean', item('Oats with cinnamon', 270, 10, 40, 8), item('Tuna niçoise salad', 370, 36, 14, 18), item('Grilled salmon with greens', 400, 38, 6, 22), item('Olives (small portion)', 80, 1, 2, 8)),
  day('Low-carb day', item('Scrambled eggs with spinach', 280, 20, 6, 18), item('Chicken soup with vegetables', 340, 32, 18, 10), item('Beef stew (lean) with salad', 390, 36, 14, 18), item('Herbal tea & almonds', 140, 5, 4, 12)),
  day('Fresh market', item('Smoothie with protein powder', 260, 24, 22, 8), item('Grilled halloumi salad', 360, 22, 12, 24), item('Ratatouille with grilled chicken', 380, 34, 18, 16), item('Pear', 100, 1, 24, 0)),
  day('Weekend balance', item('Whole-grain toast with avocado', 320, 10, 28, 18), item('Minestrone with grilled fish', 400, 32, 32, 12), item('Chicken piccata with vegetables', 410, 38, 12, 18), item('Dark chocolate (1 square)', 60, 1, 6, 4)),
  day('Recovery', item('Poridge with berries', 270, 10, 38, 8), item('Shrimp salad with lemon dressing', 360, 34, 10, 18), item('Vegetable soup with lean beef', 380, 30, 22, 16), item('Kefir', 100, 8, 10, 2)),
];

const EUROPEAN_GAIN = [
  day('Hearty breakfast', item('Full English style eggs, toast & beans', 560, 28, 52, 24), item('Pasta carbonara with garlic bread', 720, 32, 78, 28), item('Roast beef with potatoes & gravy', 780, 48, 52, 32), item('Cheese & crackers', 340, 14, 18, 24)),
  day('Mass lunch', item('Croissant with ham & cheese', 540, 22, 48, 26), item('Schnitzel with potato salad', 740, 42, 58, 32), item('Lamb stew with bread', 760, 46, 48, 28), item('Protein shake', 320, 24, 22, 10)),
  day('Heavy dinner', item('Pancakes with Nutella & milk', 580, 16, 68, 22), item('Beef goulash with dumplings', 780, 42, 68, 28), item('Pizza margherita (2 slices) with chicken', 760, 38, 72, 26), item('Trail mix', 360, 12, 32, 20)),
  day('Snack load', item('Baguette with butter & jam', 520, 12, 72, 16), item('Fish and chips (regular)', 780, 32, 68, 36), item('Pork roast with sauerkraut', 740, 44, 38, 32), item('Yogurt with granola', 340, 12, 42, 12)),
  day('Post-workout', item('Oats with whole milk & banana', 560, 20, 68, 16), item('Chicken schnitzel with rice', 700, 46, 58, 26), item('Steak frites', 820, 48, 52, 36), item('Milk with cookies', 320, 10, 42, 12)),
  day('Weekend bulk', item('Waffles with syrup & whipped cream', 620, 14, 78, 24), item('Paella with seafood & chicken', 800, 42, 72, 32), item('Shepherd pie with extra mash', 760, 38, 58, 32), item('Hot chocolate', 280, 8, 38, 10)),
  day('Refuel', item('Eggs Benedict', 580, 26, 32, 36), item('Lasagne with garlic bread', 780, 36, 68, 32), item('Duck confit with potatoes', 820, 44, 48, 38), item('Cheesecake slice', 360, 6, 42, 18)),
];

const EUROPEAN_MAINTAIN = [
  day('Balanced continental', item('Yogurt with muesli', 400, 14, 48, 14), item('Grilled chicken with rice & salad', 520, 40, 42, 18), item('Baked fish with roasted vegetables', 540, 36, 28, 20), item('Fresh fruit', 120, 2, 28, 0)),
  day('Mediterranean', item('Avocado toast', 420, 12, 38, 22), item('Greek salad with grilled chicken', 500, 36, 18, 28), item('Pasta with tomato sauce & vegetables', 540, 18, 68, 14), item('Hummus with pita', 180, 6, 22, 8)),
  day('Home style', item('Poridge with honey', 380, 12, 52, 10), item('Beef stew with bread', 560, 34, 42, 22), item('Roast chicken with potatoes', 560, 42, 38, 20), item('Cheese slice', 120, 8, 1, 10)),
  day('Quick prep', item('Boiled eggs with toast', 360, 22, 28, 14), item('Tuna sandwich with salad', 480, 28, 42, 16), item('Vegetable curry with rice', 500, 14, 58, 16), item('Yogurt', 120, 10, 10, 4)),
  day('Family meal', item('Croissant with coffee', 420, 8, 48, 18), item('Schnitzel with salad', 580, 38, 32, 28), item('Fish soup with bread', 520, 32, 42, 16), item('Apple strudel (small)', 220, 3, 32, 8)),
  day('Meal prep', item('Overnight oats', 410, 14, 52, 12), item('Chicken wrap with vegetables', 540, 36, 48, 18), item('Beef stir-fry with noodles', 560, 38, 48, 20), item('Mixed nuts', 200, 6, 8, 16)),
  day('Relaxed', item('French toast', 440, 12, 52, 16), item('Margherita pizza (2 slices)', 580, 24, 62, 22), item('Grilled salmon with dill sauce', 540, 38, 18, 28), item('Espresso & biscuit', 120, 2, 18, 4)),
];

const AFRICAN_LOSE = [
  day('Light start', item('Pap with vegetables (small portion)', 260, 8, 42, 6), item('Grilled chicken with salad', 380, 42, 12, 14), item('Fish stew with greens', 400, 36, 18, 14), item('Roasted groundnuts', 150, 6, 8, 12)),
  day('Protein focus', item('Boiled eggs with millet porridge', 290, 20, 28, 10), item('Suya-style grilled chicken (lean)', 390, 44, 8, 18), item('Lentil stew with vegetables', 360, 16, 42, 8), item('Seasonal fruit', 120, 2, 28, 0)),
  day('Fiber day', item('Oats with cinnamon', 270, 10, 40, 8), item('Chickpea stew with salad', 360, 16, 38, 10), item('Grilled tilapia with ugali (small)', 390, 34, 28, 12), item('Fresh mango slices', 100, 1, 24, 0)),
  day('Lean plates', item('Vegetable omelette', 280, 18, 8, 18), item('Grilled kebab with kachumbari', 370, 38, 10, 16), item('Okra soup with small fufu portion', 380, 14, 42, 10), item('Herbal tea', 5, 0, 1, 0)),
  day('Stew day', item('Millet porridge', 300, 8, 46, 6), item('Groundnut soup with chicken (light)', 400, 36, 18, 18), item('Grilled fish with steamed vegetables', 380, 34, 12, 16), item('Roasted cashews', 140, 5, 6, 12)),
  day('Weekend balance', item('Sweet potato with eggs', 320, 16, 32, 12), item('Jollof rice (moderate) with grilled chicken', 410, 34, 42, 14), item('Vegetable tagine with couscous', 390, 12, 48, 10), item('Yogurt', 100, 8, 10, 2)),
  day('Recovery', item('Smoothie with yogurt', 260, 12, 32, 8), item('Grilled chicken with salad', 360, 38, 10, 16), item('Fish pepper soup (light oil)', 380, 32, 12, 18), item('Banana', 100, 1, 26, 0)),
];

const AFRICAN_GAIN = [
  day('Power breakfast', item('Pap with milk, peanut butter & banana', 520, 16, 62, 18), item('Jollof rice with grilled chicken & plantain', 720, 38, 78, 22), item('Beef stew with fufu', 760, 44, 58, 32), item('Groundnut snack mix', 340, 12, 28, 22)),
  day('Mass lunch', item('Eggs with fried plantain', 560, 20, 48, 28), item('Suya platter with rice', 740, 46, 62, 28), item('Goat meat pepper soup with yam', 780, 42, 52, 32), item('Protein shake', 320, 24, 22, 10)),
  day('Heavy dinner', item('Omelette with bread & butter', 580, 24, 48, 28), item('Egusi soup with pounded yam', 760, 32, 58, 38), item('Grilled lamb with jollof rice', 800, 48, 62, 32), item('Milk with dates', 300, 10, 38, 10)),
  day('Snack load', item('Porridge with honey & nuts', 540, 14, 62, 18), item('Chicken yassa with rice', 700, 42, 68, 24), item('Fish stew with banku', 740, 38, 62, 28), item('Trail mix', 360, 10, 32, 20)),
  day('Post-workout', item('Oats with milk & fruit', 560, 18, 68, 16), item('Grilled chicken with plantain & rice', 720, 48, 58, 24), item('Beef suya with fried rice', 780, 46, 62, 32), item('Yogurt with honey', 280, 12, 36, 8)),
  day('Weekend bulk', item('Full breakfast with sausages & eggs', 620, 32, 48, 32), item('Mixed grill with jollof & sides', 820, 52, 68, 36), item('Pounded yam with egusi & meat', 780, 38, 58, 38), item('Smoothie', 340, 8, 52, 8)),
  day('Refuel', item('Bread with peanut butter & banana', 540, 16, 58, 22), item('Waakye with grilled fish', 740, 40, 72, 24), item('Lamb tagine with couscous', 760, 44, 58, 28), item('Fruit juice', 280, 2, 68, 0)),
];

const AFRICAN_MAINTAIN = [
  day('Balanced staples', item('Millet porridge with fruit', 400, 10, 52, 10), item('Grilled chicken with rice & salad', 520, 40, 42, 18), item('Fish stew with vegetables', 540, 34, 38, 18), item('Fresh fruit', 120, 2, 28, 0)),
  day('Home style', item('Eggs with sweet potato', 380, 18, 32, 16), item('Jollof rice with chicken', 560, 32, 58, 18), item('Groundnut soup with rice', 520, 18, 52, 18), item('Roasted nuts', 180, 6, 8, 14)),
  day('Coastal', item('Oats with coconut milk', 420, 12, 48, 16), item('Grilled fish with plantain', 540, 36, 42, 20), item('Vegetable stew with ugali', 500, 14, 58, 14), item('Mango', 100, 1, 24, 0)),
  day('Quick prep', item('Boiled eggs with bread', 360, 22, 32, 14), item('Chicken stew with rice', 480, 34, 48, 16), item('Grilled tilapia with salad', 460, 38, 12, 22), item('Yogurt', 120, 10, 10, 4)),
  day('Family meal', item('Pap with stew & vegetables', 460, 12, 58, 14), item('Suya chicken with jollof', 580, 40, 48, 22), item('Okra soup with fufu', 540, 16, 62, 16), item('Chin chin (small)', 180, 3, 24, 8)),
  day('Meal prep', item('Overnight oats', 410, 12, 52, 12), item('Beef stew with rice', 560, 36, 48, 22), item('Grilled chicken with vegetables', 520, 42, 18, 20), item('Mixed nuts', 200, 6, 8, 16)),
  day('Relaxed', item('Pancakes with syrup', 430, 10, 52, 16), item('Fish pepper soup with bread', 560, 32, 42, 22), item('Lamb stew with couscous', 540, 36, 48, 20), item('Fresh juice', 140, 2, 32, 0)),
];

const OCEANIA_LOSE = AMERICAS_LOSE;
const OCEANIA_GAIN = AMERICAS_GAIN;
const OCEANIA_MAINTAIN = AMERICAS_MAINTAIN;

const REGION_WEEKS = {
  southAsian: { lose: SOUTH_ASIAN_LOSE, gain: SOUTH_ASIAN_GAIN, maintain: SOUTH_ASIAN_MAINTAIN },
  middleEast: { lose: MIDDLE_EAST_LOSE, gain: MIDDLE_EAST_GAIN, maintain: MIDDLE_EAST_MAINTAIN },
  eastAsian: { lose: EAST_ASIAN_LOSE, gain: EAST_ASIAN_GAIN, maintain: EAST_ASIAN_MAINTAIN },
  americas: { lose: AMERICAS_LOSE, gain: AMERICAS_GAIN, maintain: AMERICAS_MAINTAIN },
  european: { lose: EUROPEAN_LOSE, gain: EUROPEAN_GAIN, maintain: EUROPEAN_MAINTAIN },
  african: { lose: AFRICAN_LOSE, gain: AFRICAN_GAIN, maintain: AFRICAN_MAINTAIN },
  oceania: { lose: OCEANIA_LOSE, gain: OCEANIA_GAIN, maintain: OCEANIA_MAINTAIN },
};

const GOAL_ADVICE = {
  lose: 'Deficit plan: lean protein, fiber, and local dishes with moderate portions.',
  gain: 'Surplus plan: protein every meal, complex carbs, and calorie-dense local staples.',
  maintain: 'Balanced local plates — vegetables, lean protein, and whole grains in moderation.',
};

const HEALTH_ADVICE = {
  hypertension: 'Low-sodium prep: grilled or steamed dishes, minimal added salt.',
  diabetes: 'Diabetes-friendly portions: controlled rice/bread, more vegetables and lean protein.',
  both: 'Heart & blood-sugar aware: low salt, controlled carbs, grilled dishes preferred.',
};

function resolveRegion(countryCode) {
  const code = (countryCode || 'PK').toUpperCase();
  if (CODE_TO_REGION[code]) return CODE_TO_REGION[code];
  return 'southAsian';
}

function applyHealthModifiers(meals, hypertension, diabetes) {
  const hyper = hypertension === 'Yes';
  const diab = diabetes === 'Yes';
  if (!hyper && !diab) return meals;

  return meals.map((meal) => ({
    ...meal,
    items: meal.items.map((entry) => {
      let { food, kcal, protein, carbs, fat } = entry;
      if (hyper) {
        food = food
          .replace(/\bfried\b/gi, 'grilled')
          .replace(/\bdeep-fried\b/gi, 'grilled')
          .replace(/\bfry\b/gi, 'grill');
        if (!/low-sodium|steamed|grilled/i.test(food)) {
          food = `${food} (low-sodium)`;
        }
        fat = Math.max(1, Math.round(fat * 0.88));
      }
      if (diab) {
        if (/rice|biryani|bread|naan|roti|chapati|pita|sugar|honey|sweet|plantain|fufu|ugali|pap\b/i.test(food)) {
          carbs = Math.max(1, Math.round(carbs * 0.78));
          kcal = Math.round(kcal * 0.94);
        }
        if (!/diabetes-friendly|small portion|moderate/i.test(food)) {
          food = `${food} (diabetes-friendly portion)`;
        }
      }
      return { food, kcal, protein, carbs, fat };
    }),
  }));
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

const LOW_BUDGET_FOOD_SWAPS = [
  [/grilled salmon|baked salmon|smoked salmon|miso salmon|teriyaki salmon|salmon with|lox/i, 'Grilled fish with vegetables'],
  [/sirloin steak|filet mignon|grilled steak|côte de boeuf|cote de boeuf|beef wellington/i, 'Grilled chicken with rice'],
  [/lobster/i, 'Grilled fish with lemon'],
];

function applyBudgetFoodSwaps(meals, budget) {
  if (String(budget || 'medium').toLowerCase() !== 'low') return meals;
  return meals.map((meal) => ({
    ...meal,
    items: meal.items.map((entry) => {
      let food = entry.food;
      for (const [re, replacement] of LOW_BUDGET_FOOD_SWAPS) {
        if (re.test(food)) {
          food = replacement;
          break;
        }
      }
      return { ...entry, food };
    }),
  }));
}

/** Build 7-day country-aware fallback diet */
export function buildCountryWeekDiet(profile) {
  const libraryDiet = buildCountryLibraryWeekDiet(profile);
  if (libraryDiet) return libraryDiet;

  const goal = profile.fitnessGoal === 'lose' || profile.fitnessGoal === 'gain'
    ? profile.fitnessGoal
    : 'maintain';
  const region = resolveRegion(profile.countryCode);
  const weekDays = REGION_WEEKS[region]?.[goal] || REGION_WEEKS.southAsian[goal];
  const target = profile.calorieTarget || 2200;
  const countryName = profile.countryName || 'your country';
  const budget = profile.dietBudget || 'medium';

  const days = DAY_NAMES.map((dayName, i) => {
    const tpl = weekDays[i] || weekDays[0];
    const baseMeals = applyHealthModifiers(tpl.meals, profile.hypertension, profile.diabetes);
    const meals = scaleMeals(applyBudgetFoodSwaps(baseMeals, budget), target);
    return {
      day: i + 1,
      dayName,
      theme: tpl.theme,
      meals,
      totalKcal: target,
    };
  });

  let advice = `${GOAL_ADVICE[goal]} ${countryName} regional plan (offline template).`;
  if (profile.hypertension === 'Yes' && profile.diabetes === 'Yes') {
    advice += ` ${HEALTH_ADVICE.both}`;
  } else if (profile.hypertension === 'Yes') {
    advice += ` ${HEALTH_ADVICE.hypertension}`;
  } else if (profile.diabetes === 'Yes') {
    advice += ` ${HEALTH_ADVICE.diabetes}`;
  }

  return {
    days,
    totalKcal: target,
    advice,
    goal,
    source: 'country-fallback',
    countryCode: profile.countryCode,
    countryName,
  };
}
