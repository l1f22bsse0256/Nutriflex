import type { FitnessGoal, UserProfile } from '../context/UserContext';
import type { ActivityLevel, GeneratedDiet } from '../services/api';
import { todayDietDayIndex } from './dateUtils';
import { getDietDays, sumDayMacros } from './dietHelpers';
import { getTodayConsumedMacros } from './mealTracking';

const KCAL_PER_KG = 7700;

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateBMI(weightKg: number, heightCm: number) {
  const h = heightCm / 100;
  if (!h || !weightKg) return 0;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export function calculateBMR(profile: Pick<UserProfile, 'gender' | 'weight' | 'height' | 'age'>) {
  const w = parseFloat(profile.weight);
  const h = parseFloat(profile.height);
  const a = parseInt(profile.age, 10);
  if (profile.gender === 'Female') {
    return Math.round(10 * w + 6.25 * h - 5 * a - 161);
  }
  return Math.round(10 * w + 6.25 * h - 5 * a + 5);
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel = 'moderate') {
  const mult = ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55;
  return Math.round(bmr * mult);
}

export function getCalorieTarget(tdee: number, goal: FitnessGoal) {
  if (goal === 'lose') return Math.max(1200, tdee - 500);
  if (goal === 'gain') return tdee + 300;
  return tdee;
}

/** Mirrors backend estimateDaysToGoal — uses BMR floor + TDEE deficit/surplus. */
export function estimateDaysToGoal(
  currentKg: number,
  targetKg: number,
  tdee: number,
  goal: FitnessGoal,
  bmr = 0,
) {
  const diff = targetKg - currentKg;
  if (Math.abs(diff) < 0.5) return 14;

  const direction =
    goal === 'lose' || goal === 'gain' ? goal : diff < 0 ? 'lose' : diff > 0 ? 'gain' : 'maintain';
  if (direction === 'maintain') return 14;

  const safeFloor = bmr > 0 ? Math.max(1200, Math.round(bmr * 1.2)) : 1200;
  const calorieTarget = direction === 'lose' ? Math.max(safeFloor, tdee - 500) : tdee + 300;
  const dailyDelta = calorieTarget - tdee;
  const totalKcal = Math.abs(diff) * KCAL_PER_KG;
  const dailyChange = Math.abs(dailyDelta);

  if (dailyChange >= 50) {
    const days = Math.round(totalKcal / dailyChange);
    return Math.max(14, Math.min(365, days));
  }

  const weeklyKg = direction === 'gain' ? 0.35 : 0.5;
  return Math.max(14, Math.min(365, Math.round((Math.abs(diff) / weeklyKg) * 7)));
}

export function goalWeightProgress(currentKg: number, targetKg: number, startKg: number) {
  const total = Math.abs(targetKg - startKg);
  if (total < 0.5) return 1;
  const done = Math.abs(currentKg - startKg);
  return Math.min(1, Math.max(0, done / total));
}

export function macroGoalsFromCalories(calorieTarget: number) {
  return {
    protein: Math.round((calorieTarget * 0.3) / 4),
    carbs: Math.round((calorieTarget * 0.45) / 4),
    fat: Math.round((calorieTarget * 0.25) / 9),
  };
}

/** Monday = 0 … Sunday = 6 (matches WeekDayPicker). @deprecated import from dateUtils */
export { todayDietDayIndex } from './dateUtils';

export function resolveHealthFromProfile(profile: UserProfile, planHealth?: {
  bmr?: number;
  tdee?: number;
  calorieTarget?: number;
  daysToGoal?: number;
  targetWeight?: number;
}) {
  const bmr = planHealth?.bmr ?? calculateBMR(profile);
  const tdee = planHealth?.tdee ?? calculateTDEE(bmr, profile.activityLevel);
  const calorieTarget = planHealth?.calorieTarget ?? getCalorieTarget(tdee, profile.goal);
  const current = parseFloat(profile.weight) || 0;
  const target = parseFloat(profile.targetWeight) || planHealth?.targetWeight || current;
  const daysToGoal = estimateDaysToGoal(current, target, tdee, profile.goal, bmr);

  return { bmr, tdee, calorieTarget, daysToGoal, targetWeight: target };
}

export function getTodayDietMacros(aiDiet: GeneratedDiet | null | undefined) {
  const days = getDietDays(aiDiet);
  if (!days.length) return null;
  const day = days[todayDietDayIndex()] ?? days[0];
  return sumDayMacros(day);
}

/** Live consumed macros from meals marked "done eating" today */
export function getTodayEatenMacros(aiDiet: GeneratedDiet | null | undefined) {
  if (!aiDiet) return null;
  return getTodayConsumedMacros(aiDiet);
}
