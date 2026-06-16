import { predictWorkoutMl, isWorkoutModelAvailable, isMlWorkerReady } from './workoutMlInference.js';
import {
  calculateBMI,
  getBMILevel,
  calculateBMR,
  calculateTDEE,
  mapGoalToDataset,
  estimateDaysToGoal,
  buildWeightProjection,
  getCalorieTarget,
} from './healthCalculator.js';

/**
 * Workout recommendation — health metrics + multi-output ML only.
 * Requires ML worker initialized at server startup.
 */
export async function recommendWorkout(input) {
  const heightCm = Number(input.height);
  const weightKg = Number(input.weight);
  const age = Number(input.age);
  const sex = input.sex === 'Female' ? 'Female' : 'Male';
  const hypertension = input.hypertension === 'Yes' ? 'Yes' : 'No';
  const diabetes = input.diabetes === 'Yes' ? 'Yes' : 'No';
  const activityLevel = input.activityLevel || 'moderate';

  const bmi = calculateBMI(weightKg, heightCm);
  const bmiLevel = getBMILevel(bmi);
  const fitnessGoal = mapGoalToDataset(input.goal, bmiLevel);

  const bmr = calculateBMR({ sex, weightKg, heightCm, age });
  const tdee = calculateTDEE(bmr, activityLevel);
  const calorieTarget = getCalorieTarget(tdee, input.goal);
  const targetWeight = input.targetWeight ? Number(input.targetWeight) : weightKg;
  const daysToGoal = estimateDaysToGoal(weightKg, targetWeight, tdee, input.goal, bmr);

  if (!isWorkoutModelAvailable()) {
    return { error: 'Workout ML model not trained. Run: cd backend && npm run train-ml' };
  }
  if (!isMlWorkerReady()) {
    return { error: 'ML inference worker not ready. Restart backend after training the model.' };
  }

  let mlResult;
  try {
    mlResult = await predictWorkoutMl({
      sex,
      age,
      height: heightCm,
      weight: weightKg,
      hypertension,
      diabetes,
      bmi,
      level: bmiLevel,
      fitnessGoal,
      dayIndex: 0,
    });
  } catch (err) {
    return { error: `ML inference failed: ${err.message}` };
  }

  const structure = mlResult.structure || {};
  const fitnessType =
    mlResult.nearestRow?.fitnessType ||
    (structure.workoutType === 'cardio' ? 'Cardio Fitness' : 'Muscular Fitness');

  return {
    matchQuality: mlResult.confidence >= 0.85 ? 'high' : 'medium',
    ml: {
      model: mlResult.model,
      confidence: mlResult.confidence,
      structure,
      fieldConfidence: mlResult.fieldConfidence,
    },
    profile: {
      sex,
      age,
      heightCm,
      weightKg,
      bmi,
      bmiLevel,
      hypertension,
      diabetes,
      activityLevel,
      goal: input.goal,
      fitnessGoal,
      fitnessType,
    },
    health: {
      bmr,
      tdee,
      calorieTarget,
      daysToGoal,
      targetWeight,
    },
    workout: mlResult.workout,
    workoutWeek: mlResult.workoutWeek,
    diet: mlResult.diet,
    weightProjection: buildWeightProjection(weightKg, targetWeight, input.goal, 12, tdee, bmr),
  };
}
