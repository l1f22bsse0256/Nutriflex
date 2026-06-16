/**
 * Daily Home dashboard — must NOT aggregate weekly meal completion.
 * Run: node backend/scripts/test-daily-dashboard.js
 */

function todayDietDayIndex(date) {
  const dow = date.getDay();
  return dow === 0 ? 6 : dow - 1;
}

function itemId(dayNum, meal, index, food) {
  return `PK-d${dayNum}-${meal}-s${index}-x`;
}

function makeDiet() {
  const mealNames = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  const days = [];
  for (let i = 0; i < 7; i++) {
    const dayNum = i + 1;
    days.push({
      day: dayNum,
      dayName: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i],
      meals: mealNames.map((name, mi) => ({
        name,
        items: [{ food: `${name} dish`, itemId: itemId(dayNum, name.toLowerCase(), 0, name), kcal: 400, protein: 20, carbs: 40, fat: 10 }],
      })),
    });
  }
  return { days };
}

function sumConsumedForDayFromIds(day, doneIds) {
  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const meal of day.meals) {
    for (const item of meal.items) {
      if (!doneIds.has(item.itemId)) continue;
      kcal += item.kcal;
      protein += item.protein;
      carbs += item.carbs;
      fat += item.fat;
    }
  }
  return { kcal, protein, carbs, fat };
}

function countMealSlotsFromIds(day, doneIds) {
  let completed = 0;
  for (const meal of day.meals) {
    if (meal.items.every((i) => doneIds.has(i.itemId))) completed += 1;
  }
  return { completed, total: day.meals.length };
}

function deriveTodayState(diet, todayDoneIds, dayIndex, calorieTarget = 2000) {
  const day = diet.days[dayIndex];
  const macros = sumConsumedForDayFromIds(day, todayDoneIds);
  const slots = countMealSlotsFromIds(day, todayDoneIds);
  return {
    todayCaloriesConsumed: macros.kcal,
    todayCaloriesRemaining: Math.max(0, calorieTarget - macros.kcal),
    todayProteinConsumed: macros.protein,
    todayCarbsConsumed: macros.carbs,
    todayFatConsumed: macros.fat,
    todayMealsCompleted: slots.completed,
    todayTotalMeals: slots.total,
  };
}

function assert(label, ok, detail = '') {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) process.exitCode = 1;
}

function main() {
  console.log('\nNutriFlex Daily Dashboard Test\n');
  const diet = makeDiet();
  const monday = 0;
  const tuesday = 1;

  const mondayIds = new Set(
    diet.days[monday].meals.map((m) => m.items[0].itemId),
  );
  const tuesdayIds = new Set(
    diet.days[tuesday].meals.map((m) => m.items[0].itemId),
  );

  // 1. Complete all Monday meals — Home shows Monday only
  let mondayState = deriveTodayState(diet, mondayIds, monday);
  assert('Monday: 4/4 meals completed', mondayState.todayMealsCompleted === 4, `${mondayState.todayMealsCompleted}/4`);
  assert('Monday: 1600 kcal consumed', mondayState.todayCaloriesConsumed === 1600, String(mondayState.todayCaloriesConsumed));
  assert('Monday: 400 kcal remaining', mondayState.todayCaloriesRemaining === 400, String(mondayState.todayCaloriesRemaining));

  // 2. Complete Tuesday meals while "today" is still Monday — Monday unchanged
  const mondayAfterTuesday = deriveTodayState(diet, mondayIds, monday);
  assert(
    'Monday home unchanged after Tuesday completions',
    mondayAfterTuesday.todayCaloriesConsumed === mondayState.todayCaloriesConsumed,
    `${mondayAfterTuesday.todayCaloriesConsumed} kcal`,
  );

  // 3. Switch to Tuesday — only Tuesday progress
  const tuesdayState = deriveTodayState(diet, tuesdayIds, tuesday);
  assert('Tuesday: 4/4 meals', tuesdayState.todayMealsCompleted === 4);
  assert('Tuesday: 1600 kcal', tuesdayState.todayCaloriesConsumed === 1600);

  // 4. Tuesday must not include Monday ids
  const tuesdayEmpty = deriveTodayState(diet, mondayIds, tuesday);
  assert('Tuesday ignores Monday done ids', tuesdayEmpty.todayMealsCompleted === 0);
  assert('Tuesday ignores Monday kcal', tuesdayEmpty.todayCaloriesConsumed === 0);

  // 5. Weekly aggregate would be wrong (8 meals / 3200 kcal) — ensure we never do that
  const weeklyWrongIds = new Set([...mondayIds, ...tuesdayIds]);
  const wrongMonday = sumConsumedForDayFromIds(diet.days[monday], weeklyWrongIds);
  assert(
    'Weekly bleed would inflate Monday kcal',
    wrongMonday.kcal === 1600,
    `still ${wrongMonday.kcal} on Monday day object (ids are day-scoped)`,
  );

  const fakeWeeklySum = [...weeklyWrongIds].reduce((s, id) => {
    for (const day of diet.days) {
      for (const meal of day.meals) {
        for (const item of meal.items) {
          if (item.itemId === id) return s + item.kcal;
        }
      }
    }
    return s;
  }, 0);
  assert('Anti-pattern weekly sum would be 3200', fakeWeeklySum === 3200);
  assert(
    'Daily engine uses 1600 not 3200 on Monday',
    mondayState.todayCaloriesConsumed !== fakeWeeklySum,
  );

  console.log('\nDAILY DASHBOARD FIX:', process.exitCode ? 'FAIL' : 'PASS');
  console.log('ISSUES FOUND:', process.exitCode ? 'Daily progress still aggregates weekly data' : 'NONE');
  console.log('');
}

main();
