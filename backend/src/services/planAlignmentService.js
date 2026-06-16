/**
 * Workout plan media + workout↔diet alignment (read-only — no silent corrections).
 */
import { flattenWorkoutExercises, validateExerciseMedia } from './exerciseMediaService.js';

function extractYoutubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] || null;
}

function normalizeKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Validate enriched workout plan for production output.
 */
export function validateProductionWorkoutPlan(workoutPlan) {
  const rows = flattenWorkoutExercises(workoutPlan);
  const issues = [];
  const youtubeByExercise = new Map();

  for (const row of rows) {
    const name = row.exerciseName || row.name;
    const media = {
      ...row,
      name,
      exerciseName: name,
      source: row.source,
    };

    if (row.source === 'fallback') {
      issues.push({ type: 'fallback_media', exercise: name, day: row.day });
    }

    const validation = validateExerciseMedia(name, media);
    if (!validation.valid) {
      issues.push({ type: 'media_validation', exercise: name, day: row.day, details: validation.issues });
    }

    const yt = row.youtubeVideoId || extractYoutubeId(row.youtubeUrl);
    if (!yt) {
      issues.push({ type: 'missing_youtube', exercise: name, day: row.day });
      continue;
    }

    const key = normalizeKey(name);
    const prev = youtubeByExercise.get(yt);
    if (prev && prev !== key) {
      issues.push({
        type: 'duplicate_youtube_across_exercises',
        youtubeVideoId: yt,
        exerciseA: prev,
        exerciseB: name,
        day: row.day,
      });
    } else {
      youtubeByExercise.set(yt, key);
    }

    if (String(row.imageUrl || '').includes('picsum.photos')) {
      issues.push({ type: 'picsum_image', exercise: name, day: row.day });
    }
  }

  return {
    pass: issues.length === 0,
    exerciseCount: rows.length,
    issues,
  };
}

/**
 * Estimate kcal burn for a workout day (heuristic, auditable).
 */
export function estimateWorkoutDayBurn(day, weightKg = 70) {
  const exercises = day?.exercises || [];
  let burn = 0;
  let muscularLoad = 0;

  for (const ex of exercises) {
    const sets = Number(ex.sets) || 3;
    const reps = Number(ex.reps) || 10;
    const minutes = Number(ex.durationMinutes) || Math.max(5, sets * 2);
    const met = ex.workoutType === 'cardio' || /run|walk|cycle|jump/i.test(ex.name) ? 6 : 4.5;
    burn += met * 3.5 * weightKg * (minutes / 60) / 200 * 60;
    if (/squat|press|deadlift|row|curl|lunge|pull|push|bench/i.test(ex.name)) {
      muscularLoad += sets * reps;
    }
  }

  return {
    estimatedBurnKcal: Math.round(burn),
    muscularLoad,
    isRestDay: exercises.length === 0 || day.restDay === true,
    isHeavyDay: muscularLoad >= 120 || burn >= 350,
  };
}

function classifyDayAlignment({ burnInfo, protein, intake, calorieTarget, goal, netBalance }) {
  const notes = [];
  let severity = 0;

  if (burnInfo.isHeavyDay && protein < 50) {
    notes.push('critical_low_protein_on_training_day');
    severity += 3;
  } else if (burnInfo.isHeavyDay && protein < 80) {
    notes.push('low_protein_on_training_day');
    severity += 1;
  }

  if (burnInfo.isRestDay && goal === 'lose' && netBalance > 350) {
    notes.push('critical_surplus_on_rest_day_while_losing');
    severity += 3;
  } else if (burnInfo.isRestDay && goal === 'lose' && netBalance > 200) {
    notes.push('surplus_on_rest_day_while_losing');
    severity += 1;
  }

  if (burnInfo.isHeavyDay && goal === 'lose' && intake > calorieTarget + 250) {
    notes.push('critical_high_intake_on_training_day_while_losing');
    severity += 3;
  } else if (burnInfo.isHeavyDay && goal === 'lose' && intake > calorieTarget + 150) {
    notes.push('high_intake_on_heavy_training_day');
    severity += 1;
  }

  if (burnInfo.isRestDay && goal === 'gain' && netBalance < -400) {
    notes.push('critical_deficit_on_rest_day_while_gaining');
    severity += 3;
  } else if (burnInfo.isRestDay && goal === 'gain' && netBalance < -300) {
    notes.push('deficit_on_rest_day_while_gaining');
    severity += 1;
  }

  if (Math.abs(netBalance) > 700) {
    notes.push('extreme_daily_calorie_imbalance');
    severity += 2;
  }

  let dayStatus = 'optimal';
  if (severity >= 3) dayStatus = 'invalid';
  else if (severity >= 1) dayStatus = 'suboptimal';

  return { notes, severity, dayStatus };
}

/**
 * Assess workout vs diet alignment — NO mutation of workout plan.
 * @returns {{ status: 'optimal'|'suboptimal'|'invalid', alignmentScore: number, dayReports: array, workoutDietAlignment: boolean }}
 */
export function assessWorkoutDietAlignment(dietPlan, workoutPlan, profile) {
  if (!workoutPlan) {
    return {
      status: 'optimal',
      alignmentScore: 100,
      workoutDietAlignment: true,
      dayReports: [],
    };
  }

  const days = dietPlan?.days || [];
  const workoutDays = workoutPlan?.workoutWeek?.days || [];
  const weightKg = Number(profile?.weightKg || profile?.weight || 70);
  const calorieTarget = Number(profile?.calorieTarget || dietPlan?.totalKcal || 2200);
  const goal = profile?.fitnessGoal || profile?.goal || 'maintain';

  const dayReports = [];
  let totalSeverity = 0;
  let worstStatus = 'optimal';

  const rank = { optimal: 0, suboptimal: 1, invalid: 2 };

  for (let i = 0; i < Math.max(days.length, workoutDays.length); i++) {
    const dietDay = days[i];
    const wDay = workoutDays[i] || { day: i + 1, exercises: [] };
    const intake =
      dietDay?.totalKcal ||
      (dietDay?.meals || []).reduce(
        (s, m) => s + (m.items || []).reduce((a, it) => a + (it.kcal || 0), 0),
        0,
      );
    const protein =
      (dietDay?.meals || []).reduce(
        (s, m) => s + (m.items || []).reduce((a, it) => a + (it.protein || 0), 0),
        0,
      ) || 0;

    const burnInfo = estimateWorkoutDayBurn(wDay, weightKg);
    const netBalance = intake - calorieTarget - burnInfo.estimatedBurnKcal;
    const classified = classifyDayAlignment({
      burnInfo,
      protein,
      intake,
      calorieTarget,
      goal,
      netBalance,
    });

    totalSeverity += classified.severity;
    if (rank[classified.dayStatus] > rank[worstStatus]) worstStatus = classified.dayStatus;

    dayReports.push({
      day: dietDay?.day || wDay.day || i + 1,
      intakeKcal: intake,
      proteinG: protein,
      estimatedBurnKcal: burnInfo.estimatedBurnKcal,
      netBalanceKcal: Math.round(netBalance),
      isRestDay: burnInfo.isRestDay,
      isHeavyDay: burnInfo.isHeavyDay,
      status: classified.dayStatus,
      notes: classified.notes,
    });
  }

  let alignmentScore = Math.max(0, Math.min(100, 100 - totalSeverity * 8));
  if (worstStatus === 'invalid') alignmentScore = Math.min(alignmentScore, 40);
  else if (worstStatus === 'suboptimal') alignmentScore = Math.min(alignmentScore, 75);

  return {
    status: worstStatus,
    alignmentScore,
    workoutDietAlignment: worstStatus === 'optimal',
    dayReports,
  };
}
