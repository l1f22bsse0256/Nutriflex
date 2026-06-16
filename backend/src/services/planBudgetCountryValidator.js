/**
 * Budget + country compliance for production diet plans.
 * Maps user tiers: low | moderate→medium | premium→high
 */
import { findVerifiedDishByName } from '../data/verifiedDishLibrary.js';
import { BUDGET_MAX_COST } from '../data/countryMealLibrary.js';

export const SUPPORTED_PLAN_COUNTRIES = ['PK', 'IN', 'US', 'GB', 'CA', 'AU', 'BE'];

const COUNTRY_ALIASES = {
  UK: 'GB',
  UNITEDKINGDOM: 'GB',
  BELGIUM: 'BE',
};

/** Tokens that must not appear in low-budget meal slots */
const LOW_BUDGET_BLOCKED_TOKENS = [
  'steak',
  'lobster',
  'wagyu',
  'truffle',
  'caviar',
  'premium',
  'nihari',
  'mutton',
  'lamb biryani',
  'seekh kebab',
  'butter chicken',
  'paneer tikka masala',
];

export function normalizeBudgetTier(budget) {
  const b = String(budget || 'medium').toLowerCase();
  if (b === 'moderate') return 'medium';
  if (b === 'premium') return 'high';
  if (b === 'low' || b === 'medium' || b === 'high') return b;
  return 'medium';
}

export function normalizeCountryCode(code) {
  const raw = String(code || 'PK').trim().toUpperCase();
  return COUNTRY_ALIASES[raw] || raw;
}

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lookupDish(food, countryCode, budget) {
  return findVerifiedDishByName(food, countryCode, budget);
}

/**
 * @returns {{ pass: boolean, violations: string[], dish: object|null }}
 */
export function budgetComplianceCheck(item, profile) {
  const budget = normalizeBudgetTier(profile?.dietBudget || profile?.budget);
  const countryCode = normalizeCountryCode(profile?.countryCode);
  const food = String(item?.food || item?.name || '').trim();
  const violations = [];

  if (!food) violations.push('empty_food');

  const dish = lookupDish(food, countryCode, budget);
  if (!dish) {
    violations.push('dish_not_in_library');
    return { pass: false, violations, dish: null, budget, countryCode };
  }

  const dishBudgets = dish.budgets || [];
  if (dishBudgets.length && !dishBudgets.includes(budget)) {
    violations.push('budget_tier_mismatch');
  }

  const maxCost = BUDGET_MAX_COST[budget] ?? BUDGET_MAX_COST.medium;
  const cost = Number(item?.estimatedCost ?? dish.estimatedCost ?? 0);
  if (cost > maxCost) violations.push('estimated_cost_exceeds_budget');

  if (budget === 'low') {
    const n = normalizeKey(food);
    for (const token of LOW_BUDGET_BLOCKED_TOKENS) {
      if (n.includes(token)) {
        violations.push(`low_budget_blocked_token:${token}`);
        break;
      }
    }
    if ((dish.budgets || []).length === 1 && dish.budgets[0] === 'high') {
      violations.push('high_only_dish_in_low_budget');
    }
  }

  if (budget === 'medium' && (dish.budgets || []).length === 1 && dish.budgets[0] === 'high') {
    violations.push('high_only_dish_in_medium_budget');
  }

  return { pass: violations.length === 0, violations, dish, budget, countryCode };
}

/**
 * @returns {{ pass: boolean, violations: string[], dish: object|null }}
 */
export function countryComplianceCheck(item, profile) {
  const budget = normalizeBudgetTier(profile?.dietBudget || profile?.budget);
  const countryCode = normalizeCountryCode(profile?.countryCode);
  const food = String(item?.food || item?.name || '').trim();
  const violations = [];

  if (!SUPPORTED_PLAN_COUNTRIES.includes(countryCode)) {
    violations.push(`unsupported_country:${countryCode}`);
  }

  const dish = lookupDish(food, countryCode, budget);
  if (!dish) {
    violations.push('dish_not_in_library');
    return { pass: false, violations, dish: null, countryCode };
  }

  const countries = dish.countries || [];
  if (countries.length && !countries.includes(countryCode)) {
    violations.push('country_not_allowed_for_dish');
  }

  return { pass: violations.length === 0, violations, dish, countryCode };
}

/** Scan one diet day for budget/country violations */
export function scanDayCompliance(day, profile) {
  const mealViolations = [];

  for (const meal of day?.meals || []) {
    for (const item of meal?.items || []) {
      const budget = budgetComplianceCheck(item, profile);
      const country = countryComplianceCheck(item, profile);
      const violations = [...budget.violations, ...country.violations];
      if (violations.length) {
        mealViolations.push({
          day: day.day,
          dayName: day.dayName,
          mealSlot: meal.name,
          food: item.food || item.name,
          violations,
          budgetPass: budget.pass,
          countryPass: country.pass,
        });
      }
    }
  }

  return {
    pass: mealViolations.length === 0,
    violations: mealViolations,
  };
}

/** Scan full week diet plan */
export function scanPlanBudgetCountry(diet, profile) {
  const days = diet?.days || [];
  const dayResults = days.map((day) => ({
    day: day.day,
    dayName: day.dayName,
    ...scanDayCompliance(day, profile),
  }));

  const failingDays = dayResults.filter((d) => !d.pass);
  return {
    pass: failingDays.length === 0,
    budgetIntegrity: failingDays.every((d) => d.violations.every((v) => v.budgetPass !== false)),
    countryIntegrity: failingDays.every((d) => d.violations.every((v) => v.countryPass !== false)),
    dayResults,
    failingDayNumbers: failingDays.map((d) => d.day),
  };
}
