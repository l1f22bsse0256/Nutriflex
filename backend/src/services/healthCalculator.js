/** BMR (Mifflin-St Jeor), BMI, TDEE, time-to-goal estimates */

export function calculateBMI(weightKg, heightCm) {
  const h = heightCm / 100;
  if (!h || !weightKg) return 0;
  return Math.round((weightKg / (h * h)) * 10) / 10;
}

export function getBMILevel(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

/** Dataset uses "Obuse" typo — map for matching */
export function getDatasetLevel(bmiLevel) {
  return bmiLevel === 'Obese' ? 'Obuse' : bmiLevel;
}

export function calculateBMR({ sex, weightKg, heightCm, age }) {
  const w = Number(weightKg);
  const h = Number(heightCm);
  const a = Number(age);
  if (sex === 'Female') {
    return Math.round(10 * w + 6.25 * h - 5 * a - 161);
  }
  return Math.round(10 * w + 6.25 * h - 5 * a + 5);
}

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export function calculateTDEE(bmr, activityLevel = 'moderate') {
  const mult = ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55;
  return Math.round(bmr * mult);
}

export function mapGoalToDataset(goal, bmiLevel) {
  if (goal === 'lose') return 'Weight Loss';
  if (goal === 'gain') return 'Weight Gain';
  // maintain: steer by BMI
  if (bmiLevel === 'Underweight') return 'Weight Gain';
  if (bmiLevel === 'Overweight' || bmiLevel === 'Obese') return 'Weight Loss';
  return 'Weight Gain';
}

export function inferFitnessType(fitnessGoal, bmiLevel, preference) {
  if (preference === 'cardio' || preference === 'muscular') {
    return preference === 'cardio' ? 'Cardio Fitness' : 'Muscular Fitness';
  }
  if (fitnessGoal === 'Weight Loss') return 'Cardio Fitness';
  if (fitnessGoal === 'Weight Gain') return 'Muscular Fitness';
  return bmiLevel === 'Overweight' || bmiLevel === 'Obese' ? 'Cardio Fitness' : 'Muscular Fitness';
}

const KCAL_PER_KG = 7700;

/** Days to goal from BMR-safe calorie target vs TDEE (7700 kcal ≈ 1 kg). */
export function estimateDaysToGoal(currentKg, targetKg, tdee, goal, bmr = 0) {
  const current = Number(currentKg);
  const target = Number(targetKg);
  const diff = target - current;
  if (Math.abs(diff) < 0.5) return 14;

  const direction =
    goal === 'lose' || goal === 'gain' ? goal : diff < 0 ? 'lose' : diff > 0 ? 'gain' : 'maintain';
  if (direction === 'maintain') return 14;

  const safeFloor = bmr > 0 ? Math.max(1200, Math.round(bmr * 1.2)) : 1200;
  const calorieTarget =
    direction === 'lose' ? Math.max(safeFloor, tdee - 500) : tdee + 300;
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

/** Weekly weight projection aligned with BMR/TDEE-based timeline. */
export function buildWeightProjection(startKg, targetKg, goal, maxWeeks = 12, tdee = 0, bmr = 0) {
  const start = Number(startKg);
  const target = Number(targetKg);
  const diff = target - start;
  if (Math.abs(diff) < 0.5) {
    return [{ week: 0, weight: start, pct: 100 }];
  }

  const days = estimateDaysToGoal(start, target, tdee, goal, bmr);
  const weeks = Math.min(maxWeeks, Math.max(1, Math.ceil(days / 7)));
  const weeklyStep = diff / weeks;

  return Array.from({ length: weeks + 1 }, (_, i) => ({
    week: i,
    weight: Math.round((start + weeklyStep * i) * 10) / 10,
    pct: Math.min(100, ((i + 1) / weeks) * 100),
  }));
}

/** Progress toward target weight (0–1) using plan start weight or current weight. */
export function goalWeightProgress(currentKg, targetKg, startKg) {
  const current = Number(currentKg);
  const target = Number(targetKg);
  const start = Number(startKg);
  const total = Math.abs(target - start);
  if (total < 0.5) return 1;
  const done = Math.abs(current - start);
  return Math.min(1, Math.max(0, done / total));
}

export function getCalorieTarget(tdee, goal) {
  if (goal === 'lose') return Math.max(1200, tdee - 500);
  if (goal === 'gain') return tdee + 300;
  return tdee;
}
