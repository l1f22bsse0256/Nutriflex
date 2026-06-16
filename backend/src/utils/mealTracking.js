/** Shared meal-tracking helpers (backend daily-state SSOT). */

export function todayDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function todayDietDayIndex(date = new Date()) {
  const dow = date.getDay();
  return dow === 0 ? 6 : dow - 1;
}

export function getDietDays(aiDiet) {
  if (!aiDiet) return [];
  if (aiDiet.days?.length) return aiDiet.days;
  if (aiDiet.meals?.length) {
    return [{ day: 1, dayName: 'Monday', meals: aiDiet.meals }];
  }
  return [];
}

export function collectMealDoneIdsForDay(aiDiet, dayIndex = todayDietDayIndex()) {
  const days = getDietDays(aiDiet);
  const day = days[dayIndex] ?? days[0];
  const ids = [];
  if (!day) return ids;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) {
      if (item.itemId && item.done) ids.push(item.itemId);
    }
  }
  return ids;
}

export function findItemDayIndex(aiDiet, itemId) {
  const days = getDietDays(aiDiet);
  for (let di = 0; di < days.length; di++) {
    for (const meal of days[di].meals || []) {
      for (const item of meal.items || []) {
        if (item.itemId === itemId) return di;
      }
    }
  }
  return null;
}

export function setMealDoneInDiet(aiDiet, itemId, done) {
  if (!aiDiet?.days?.length) return aiDiet;
  const eatenAt = done ? new Date().toISOString() : undefined;
  return {
    ...aiDiet,
    days: aiDiet.days.map((day) => ({
      ...day,
      meals: day.meals.map((meal) => ({
        ...meal,
        items: meal.items.map((item) =>
          item.itemId === itemId ? { ...item, done, eatenAt: done ? eatenAt : undefined } : item,
        ),
      })),
    })),
  };
}
