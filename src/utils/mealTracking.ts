import type { DietDay, DietFoodItem, GeneratedDiet } from '../services/api';
import { getDietDays, sumDayMacros } from './dietHelpers';
import { todayDietDayIndex } from './dateUtils';

export type MacroTotals = { protein: number; carbs: number; fat: number; kcal: number };

export { todayDateKey } from './dateUtils';

function simpleHash(value: string) {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Stable id for tracking completion across sessions */
export function ensureMealItemId(
  item: DietFoodItem,
  ctx: { countryCode?: string; day: number; mealName: string; index: number },
): string {
  if (item.itemId) return item.itemId;
  const cc = (ctx.countryCode || 'XX').toUpperCase();
  const meal = ctx.mealName.toLowerCase().replace(/\s+/g, '-').slice(0, 12);
  const food = String(item.food || item.name || 'dish');
  return `${cc}-d${ctx.day}-${meal}-s${ctx.index}-${simpleHash(food)}`;
}

export function assignMealItemIds(diet: GeneratedDiet, countryCode = 'PK'): GeneratedDiet {
  if (!diet.days?.length) return diet;
  return {
    ...diet,
    days: diet.days.map((day) => ({
      ...day,
      meals: day.meals.map((meal) => ({
        ...meal,
        items: meal.items.map((item, index) => ({
          ...item,
          itemId: ensureMealItemId(item, {
            countryCode,
            day: day.day,
            mealName: meal.name,
            index,
          }),
        })),
      })),
    })),
  };
}

export function getDietDayAtIndex(
  diet: GeneratedDiet | null | undefined,
  dayIndex: number,
): DietDay | null {
  const days = getDietDays(diet);
  return days[dayIndex] ?? null;
}

function itemIsDone(item: DietFoodItem, doneIds: Set<string>): boolean {
  if (!item.itemId) return false;
  return doneIds.has(item.itemId);
}

/** Sum macros for a diet day using only the provided done-id set (daily SSOT). */
export function sumConsumedMacrosForDayFromIds(day: DietDay, doneIds: Set<string>): MacroTotals {
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let kcal = 0;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) {
      if (!itemIsDone(item, doneIds)) continue;
      protein += item.protein || 0;
      carbs += item.carbs || 0;
      fat += item.fat || 0;
      kcal += item.kcal || 0;
    }
  }
  return { protein, carbs, fat, kcal };
}

export function sumConsumedMacrosForDay(day: DietDay): MacroTotals {
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let kcal = 0;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) {
      if (!item.done) continue;
      protein += item.protein || 0;
      carbs += item.carbs || 0;
      fat += item.fat || 0;
      kcal += item.kcal || 0;
    }
  }
  return { protein, carbs, fat, kcal };
}

export function countCompletedMeals(day: DietDay) {
  let completed = 0;
  let total = 0;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) {
      total += 1;
      if (item.done) completed += 1;
    }
  }
  return { completed, total };
}

/** Meal slots (Breakfast/Lunch/…) where every dish is marked done */
export function countCompletedMealSlots(day: DietDay) {
  const meals = day.meals || [];
  let completed = 0;
  for (const meal of meals) {
    const items = meal.items || [];
    if (items.length > 0 && items.every((i) => i.done)) completed += 1;
  }
  return { completed, total: meals.length };
}

/** Meal slots completed using only today's done-id set (no cross-day bleed). */
export function countCompletedMealSlotsFromIds(day: DietDay, doneIds: Set<string>) {
  const meals = day.meals || [];
  let completed = 0;
  for (const meal of meals) {
    const items = meal.items || [];
    if (items.length > 0 && items.every((i) => itemIsDone(i, doneIds))) completed += 1;
  }
  return { completed, total: meals.length };
}

/** Apply done flags for one diet day only — other weekdays are untouched. */
export function applyMealDoneForDayIndex(
  diet: GeneratedDiet,
  dayIndex: number,
  doneIds: Set<string>,
): GeneratedDiet {
  if (!diet.days?.length || dayIndex < 0 || dayIndex >= diet.days.length) return diet;
  return {
    ...diet,
    days: diet.days.map((day, di) => {
      if (di !== dayIndex) return day;
      return {
        ...day,
        meals: day.meals.map((meal) => ({
          ...meal,
          items: meal.items.map((item) => {
            if (!item.itemId) return item;
            const done = doneIds.has(item.itemId);
            return {
              ...item,
              done,
              eatenAt: done ? item.eatenAt || new Date().toISOString() : undefined,
            };
          }),
        })),
      };
    }),
  };
}

/** @deprecated Prefer applyMealDoneForDayIndex for daily dashboard sync. */
export function applyMealDoneFromLocalIds(diet: GeneratedDiet, doneIds: Set<string>): GeneratedDiet {
  if (!diet.days?.length) return diet;
  return {
    ...diet,
    days: diet.days.map((day) => ({
      ...day,
      meals: day.meals.map((meal) => ({
        ...meal,
        items: meal.items.map((item) => {
          if (!item.itemId) return item;
          const done = doneIds.has(item.itemId);
          return {
            ...item,
            done,
            eatenAt: done ? item.eatenAt || new Date().toISOString() : undefined,
          };
        }),
      })),
    })),
  };
}

export function getTodayConsumedMacros(
  aiDiet: GeneratedDiet | null | undefined,
  todayDoneIds?: Set<string>,
): MacroTotals {
  const dayIndex = todayDietDayIndex();
  const day = getDietDayAtIndex(aiDiet, dayIndex);
  if (!day) return { protein: 0, carbs: 0, fat: 0, kcal: 0 };
  if (todayDoneIds) return sumConsumedMacrosForDayFromIds(day, todayDoneIds);
  return sumConsumedMacrosForDay(day);
}

export function getDayPlannedMacros(aiDiet: GeneratedDiet | null | undefined, dayIndex: number): MacroTotals | null {
  const days = getDietDays(aiDiet);
  const day = days[dayIndex];
  if (!day) return null;
  return sumDayMacros(day);
}

/** Collect done itemIds for one diet day (used when hydrating today's dashboard). */
export function collectDoneIdsForDay(
  diet: GeneratedDiet | null | undefined,
  dayIndex: number,
): Set<string> {
  const ids = new Set<string>();
  const day = getDietDayAtIndex(diet, dayIndex);
  if (!day) return ids;
  for (const meal of day.meals || []) {
    for (const item of meal.items || []) {
      if (item.itemId && item.done) ids.add(item.itemId);
    }
  }
  return ids;
}

/** @deprecated Weekly aggregation — do not use for Home dashboard. */
export function collectDoneIdsFromDiet(diet: GeneratedDiet | null | undefined): Set<string> {
  const ids = new Set<string>();
  if (!diet?.days?.length) return ids;
  for (const day of diet.days) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if (item.itemId && item.done) ids.add(item.itemId);
      }
    }
  }
  return ids;
}

export function findItemDayIndex(diet: GeneratedDiet, itemId: string): number | null {
  const days = getDietDays(diet);
  for (let di = 0; di < days.length; di++) {
    for (const meal of days[di].meals || []) {
      for (const item of meal.items || []) {
        if (item.itemId === itemId) return di;
      }
    }
  }
  return null;
}

export function setMealDoneInDiet(
  diet: GeneratedDiet,
  itemId: string,
  done: boolean,
): GeneratedDiet {
  if (!diet.days?.length) return diet;
  const eatenAt = done ? new Date().toISOString() : undefined;
  return {
    ...diet,
    days: diet.days.map((day) => ({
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
