/** Deterministic, goal-specific meals — clearly different from generic LLM defaults */

import { buildCountryWeekDiet } from './countryFallbackTemplates.js';

const PLANS = {
  lose: {
    advice:
      'Deficit plan: prioritize lean protein, fiber, and volume. Limit refined carbs and liquid calories.',
    meals: [
      {
        name: 'Breakfast',
        items: [
          {
            food: 'Egg-white omelette with spinach, tomato & feta',
            kcal: 280,
            protein: 28,
            carbs: 8,
            fat: 14,
          },
        ],
      },
      {
        name: 'Lunch',
        items: [
          {
            food: 'Grilled chicken lettuce wraps with hummus & cucumber',
            kcal: 380,
            protein: 42,
            carbs: 22,
            fat: 12,
          },
        ],
      },
      {
        name: 'Dinner',
        items: [
          {
            food: 'Baked cod with roasted broccoli & lemon quinoa',
            kcal: 420,
            protein: 38,
            carbs: 35,
            fat: 12,
          },
        ],
      },
      {
        name: 'Snack',
        items: [
          {
            food: 'Greek yogurt with berries & chia seeds',
            kcal: 180,
            protein: 18,
            carbs: 20,
            fat: 4,
          },
        ],
      },
    ],
  },
  gain: {
    advice:
      'Surplus plan: eat protein every meal, add complex carbs post-workout, and healthy fats for calories.',
    meals: [
      {
        name: 'Breakfast',
        items: [
          {
            food: 'Protein oats with banana, peanut butter & whole milk',
            kcal: 520,
            protein: 28,
            carbs: 62,
            fat: 18,
          },
        ],
      },
      {
        name: 'Lunch',
        items: [
          {
            food: 'Beef & brown rice burrito bowl with black beans & avocado',
            kcal: 680,
            protein: 45,
            carbs: 72,
            fat: 22,
          },
        ],
      },
      {
        name: 'Dinner',
        items: [
          {
            food: 'Sirloin steak with sweet potato mash & sautéed greens',
            kcal: 720,
            protein: 52,
            carbs: 48,
            fat: 28,
          },
        ],
      },
      {
        name: 'Snack',
        items: [
          {
            food: 'Cottage cheese with trail mix & honey',
            kcal: 340,
            protein: 24,
            carbs: 32,
            fat: 14,
          },
        ],
      },
    ],
  },
  maintain: {
    advice:
      'Maintenance: balanced plates — half vegetables, quarter protein, quarter whole grains.',
    meals: [
      {
        name: 'Breakfast',
        items: [
          {
            food: 'Avocado toast on sourdough with poached eggs',
            kcal: 420,
            protein: 22,
            carbs: 38,
            fat: 20,
          },
        ],
      },
      {
        name: 'Lunch',
        items: [
          {
            food: 'Mediterranean quinoa bowl with chickpeas, feta & olive oil',
            kcal: 480,
            protein: 20,
            carbs: 55,
            fat: 18,
          },
        ],
      },
      {
        name: 'Dinner',
        items: [
          {
            food: 'Herb-roasted chicken thigh with wild rice & roasted carrots',
            kcal: 520,
            protein: 40,
            carbs: 42,
            fat: 18,
          },
        ],
      },
      {
        name: 'Snack',
        items: [
          {
            food: 'Apple with almond butter',
            kcal: 220,
            protein: 6,
            carbs: 28,
            fat: 10,
          },
        ],
      },
    ],
  },
};

function scaleMeals(meals, targetKcal) {
  const current = meals.reduce(
    (s, m) => s + m.items.reduce((a, i) => a + i.kcal, 0),
    0,
  );
  if (!current || !targetKcal) return meals;
  const ratio = targetKcal / current;
  return meals.map((meal) => ({
    ...meal,
    items: meal.items.map((item) => ({
      ...item,
      food: item.food,
      kcal: Math.round(item.kcal * ratio),
      protein: Math.round(item.protein * ratio),
      carbs: Math.round(item.carbs * ratio),
      fat: Math.max(1, Math.round(item.fat * ratio)),
    })),
  }));
}

export function buildGoalBasedDiet(profile) {
  const goal = profile.fitnessGoal === 'lose' || profile.fitnessGoal === 'gain'
    ? profile.fitnessGoal
    : 'maintain';
  const template = PLANS[goal];
  const target = profile.calorieTarget || 2200;
  const meals = scaleMeals(
    template.meals.map((m) => ({
      name: m.name,
      items: m.items.map((i) => ({ ...i })),
    })),
    target,
  );
  return {
    meals,
    totalKcal: target,
    advice: template.advice,
    goal,
    source: 'goal-personalized',
  };
}

/** 7-day fallback when AI is unavailable — country + goal + health aware */
export function buildGoalBasedWeekDiet(profile) {
  return buildCountryWeekDiet(profile);
}
