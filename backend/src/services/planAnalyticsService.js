/**
 * Deterministic progress simulation — no ML retraining.
 */
import {
  buildWeightProjection,
  getCalorieTarget,
  calculateTDEE,
  calculateBMR,
} from './healthCalculator.js';
import { estimateWorkoutDayBurn } from './planAlignmentService.js';

function sumDayIntake(day) {
  let kcal = 0;
  let protein = 0;
  for (const meal of day?.meals || []) {
    for (const item of meal?.items || []) {
      kcal += Number(item.kcal || 0);
      protein += Number(item.protein || 0);
    }
  }
  return { kcal, protein };
}

function goalStatus(netWeeklyKcal, goal) {
  if (goal === 'lose') {
    if (netWeeklyKcal <= -2500) return 'ahead';
    if (netWeeklyKcal >= -700) return 'behind';
    return 'on_track';
  }
  if (goal === 'gain') {
    if (netWeeklyKcal >= 1500) return 'ahead';
    if (netWeeklyKcal <= 300) return 'behind';
    return 'on_track';
  }
  if (Math.abs(netWeeklyKcal) <= 700) return 'on_track';
  return netWeeklyKcal > 0 ? 'ahead' : 'behind';
}

function alignmentScore({ goal, dailyReports, proteinAdequacy }) {
  let score = 100;
  for (const d of dailyReports) {
    if (Math.abs(d.netBalanceKcal) > 600) score -= 8;
    if (d.notes?.length) score -= 5 * d.notes.length;
  }
  if (proteinAdequacy < 0.7) score -= 15;
  if (proteinAdequacy < 0.5) score -= 20;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Simulate weekly calorie balance, weight trend, and goal alignment.
 */
export function computePlanAnalytics(dietPlan, workoutPlan, profile, alignmentReport = null) {
  const weightKg = Number(profile?.weightKg || profile?.weight || 70);
  const targetKg = Number(profile?.targetWeightKg || profile?.targetWeight || weightKg);
  const goal = profile?.fitnessGoal || profile?.goal || 'maintain';
  const sex = profile?.sex || (profile?.gender === 'Female' ? 'Female' : 'Male');
  const bmr =
    profile?.bmr ||
    calculateBMR({
      sex,
      weightKg,
      heightCm: Number(profile?.heightCm || profile?.height || 170),
      age: Number(profile?.age || 30),
    });
  const tdee = profile?.tdee || calculateTDEE(bmr, profile?.activityLevel || 'moderate');
  const calorieTarget = profile?.calorieTarget || getCalorieTarget(tdee, goal);

  const workoutDays = workoutPlan?.workoutWeek?.days || [];
  const dietDays = dietPlan?.days || [];

  const daily = dietDays.map((day, i) => {
    const intake = sumDayIntake(day);
    const burnInfo = estimateWorkoutDayBurn(workoutDays[i] || {}, weightKg);
    const balance = intake.kcal - calorieTarget - burnInfo.estimatedBurnKcal;
    return {
      day: day.day,
      dayName: day.dayName,
      intakeKcal: intake.kcal,
      targetKcal: calorieTarget,
      burnKcal: burnInfo.estimatedBurnKcal,
      calorieBalance: Math.round(balance),
      proteinG: intake.protein,
    };
  });

  const weeklyNet = daily.reduce((s, d) => s + d.calorieBalance, 0);
  const avgProtein = daily.length ? daily.reduce((s, d) => s + d.proteinG, 0) / daily.length : 0;
  const proteinTarget = goal === 'gain' ? 120 : goal === 'lose' ? 90 : 80;
  const proteinAdequacy = Math.min(1, avgProtein / proteinTarget);

  const KCAL_PER_KG = 7700;
  const predictedWeeklyWeightChangeKg = Math.round((weeklyNet / KCAL_PER_KG) * 100) / 100;
  const weightProjection = buildWeightProjection(weightKg, targetKg, goal, 4, tdee, bmr);

  const status = goalStatus(weeklyNet, goal);
  const goalAlignmentScore = alignmentScore({
    goal,
    dailyReports: alignmentReport?.dayReports || daily.map((d) => ({ netBalanceKcal: d.calorieBalance, notes: [] })),
    proteinAdequacy,
  });

  return {
    calorieBalance: {
      daily,
      weeklyNetKcal: Math.round(weeklyNet),
      averageIntakeKcal: daily.length
        ? Math.round(daily.reduce((s, d) => s + d.intakeKcal, 0) / daily.length)
        : 0,
      calorieTarget,
    },
    weightProjection: {
      startKg: weightKg,
      targetKg,
      predictedWeeklyChangeKg: predictedWeeklyWeightChangeKg,
      weeks: weightProjection,
    },
    goalAlignmentScore,
    status,
    simulationOnly: true,
  };
}
