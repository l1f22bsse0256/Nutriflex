import { loadDataset } from './datasetLoader.js';
import { buildWorkoutWeek, syncWorkoutForDay } from './weekPlanBuilder.js';
import {
  calculateBMI,
  getBMILevel,
  calculateBMR,
  calculateTDEE,
  mapGoalToDataset,
  inferFitnessType,
  estimateDaysToGoal,
  buildWeightProjection,
  getCalorieTarget,
} from './healthCalculator.js';

/** Parse exercise string into structured list */
function sanitizeExerciseName(raw) {
  const cleaned = String(raw || '')
    .replace(/^or\s+/i, '')
    .replace(/[.,;:!?()[\]"']+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned.length < 2) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function parseExercises(exerciseStr, fitnessType) {
  const raw = exerciseStr
    .replace(/\s+or\s+/gi, ',')
    .replace(/\s+and\s+/gi, ',')
    .split(',')
    .map((s) => sanitizeExerciseName(s))
    .filter(Boolean);

  const defaults =
    fitnessType === 'Cardio Fitness'
      ? { sets: '1', reps: '20-30 min', level: 'Beginner', muscles: 'Cardio' }
      : { sets: '4', reps: '8-12', level: 'Beginner', muscles: 'Strength' };

  return raw.map((name, i) => ({
    id: i + 1,
    name,
    sets: fitnessType === 'Cardio Fitness' ? '1 session' : `${defaults.sets} sets`,
    reps: defaults.reps,
    level: defaults.level,
    muscles: defaults.muscles,
    done: false,
  }));
}

/** Score row by proximity to user metrics */
function scoreRow(row, profile) {
  let score = 0;
  score += Math.abs(row.age - profile.age) * 2;
  score += Math.abs(row.height - profile.heightCm) * 3;
  score += Math.abs(row.weight - profile.weightKg) * 2;
  score += Math.abs(row.bmi - profile.bmi) * 5;
  return score;
}

export function recommendWorkout(input) {
  const dataset = loadDataset();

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
  const fitnessType = inferFitnessType(fitnessGoal, bmiLevel, input.fitnessTypePreference);

  const bmr = calculateBMR({ sex, weightKg, heightCm, age });
  const tdee = calculateTDEE(bmr, activityLevel);
  const calorieTarget = getCalorieTarget(tdee, input.goal);
  const targetWeight = input.targetWeight ? Number(input.targetWeight) : weightKg;
  const daysToGoal = estimateDaysToGoal(weightKg, targetWeight, tdee, input.goal, bmr);

  // Primary filter: categorical match on normalized dataset
  let candidates = dataset.filter(
    (r) =>
      r.sex === sex &&
      r.level === bmiLevel &&
      r.fitnessGoal === fitnessGoal &&
      r.fitnessType === fitnessType &&
      r.hypertension === hypertension &&
      r.diabetes === diabetes
  );

  // Relax fitness type if no match
  if (candidates.length === 0) {
    candidates = dataset.filter(
      (r) =>
        r.sex === sex &&
        r.level === bmiLevel &&
        r.fitnessGoal === fitnessGoal &&
        r.hypertension === hypertension &&
        r.diabetes === diabetes
    );
  }

  // Relax level
  if (candidates.length === 0) {
    candidates = dataset.filter(
      (r) => r.sex === sex && r.fitnessGoal === fitnessGoal && r.hypertension === hypertension && r.diabetes === diabetes
    );
  }

  if (candidates.length === 0) {
    candidates = dataset.filter((r) => r.sex === sex && r.fitnessGoal === fitnessGoal);
  }

  const profile = { age, heightCm, weightKg, bmi };
  candidates.sort((a, b) => scoreRow(a, profile) - scoreRow(b, profile));
  const best = candidates[0];

  if (!best) {
    return { error: 'No matching plan found in dataset' };
  }

  const topCandidates = candidates.slice(0, 7);
  const exercises = parseExercises(best.exercises, best.fitnessType);
  const durationMin = best.fitnessType === 'Cardio Fitness' ? 45 : 50;
  const caloriesBurn = best.fitnessType === 'Cardio Fitness' ? 350 : 280;

  const planTitle =
    fitnessGoal === 'Weight Gain'
      ? 'Muscle Building Program'
      : fitnessGoal === 'Weight Loss'
        ? 'Fat Loss & Cardio Program'
        : 'Balanced Fitness Program';

  const goalKey = input.goal === 'lose' || input.goal === 'gain' ? input.goal : 'maintain';
  const basePayload = {
    matchQuality: candidates.length > 100 ? 'high' : 'medium',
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
      fitnessType: best.fitnessType,
    },
    health: {
      bmr,
      tdee,
      calorieTarget,
      daysToGoal,
      targetWeight,
    },
    workout: {
      title: planTitle,
      subtitle: 'Generated from gym recommendation dataset (ML lookup)',
      durationMin,
      caloriesBurn,
      difficulty: 'Beginner',
      exercises,
      equipment: best.equipment,
      rawExercises: best.exercises,
    },
    diet: {
      plan: best.diet,
      recommendation: best.recommendation,
    },
    weightProjection: buildWeightProjection(weightKg, targetWeight, input.goal, 12, tdee, bmr),
  };

  basePayload.workoutWeek = buildWorkoutWeek(basePayload, topCandidates, goalKey);
  basePayload.workout = syncWorkoutForDay(basePayload, 0);
  return basePayload;
}
