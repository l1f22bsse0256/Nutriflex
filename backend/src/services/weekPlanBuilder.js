import { cleanExerciseName } from '../utils/exerciseMediaLookup.js';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function formatExerciseName(name) {
  const cleaned = cleanExerciseName(name);
  if (!cleaned) return 'Exercise';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function parseExercises(exerciseStr, fitnessType) {
  const raw = exerciseStr
    .replace(/\s+or\s+/gi, ',')
    .replace(/\s+and\s+/gi, ',')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const isCardio = fitnessType === 'Cardio Fitness';
  return raw.map((name, i) => ({
    id: i + 1,
    name: formatExerciseName(name),
    sets: isCardio ? '1 session' : '4 sets',
    reps: isCardio ? '20-30 min' : '8-12',
    level: 'Beginner',
    muscles: isCardio ? 'Cardio' : 'Strength',
    done: false,
  }));
}

const DIET_THEMES = {
  lose: [
    'Light cardio & protein',
    'Strength + deficit',
    'Active recovery meals',
    'HIIT fuel day',
    'High-fiber satiety',
    'Weekend balance',
    'Reset & hydrate',
  ],
  gain: [
    'Muscle-building surplus',
    'Push day nutrition',
    'Pull day nutrition',
    'Leg day fuel',
    'Recovery & carbs',
    'Strength surplus',
    'Refuel & grow',
  ],
  maintain: [
    'Balanced macros',
    'Strength maintenance',
    'Cardio balance',
    'Core & stability',
    'Mixed training',
    'Active lifestyle',
    'Recovery focus',
  ],
};

const WORKOUT_THEMES = {
  lose: [
    'Cardio walk / jog',
    'Full-body circuit',
    'Yoga & mobility',
    'Interval cardio',
    'Light strength',
    'Long steady cardio',
    'Stretch & core',
  ],
  gain: [
    'Push (chest/shoulders)',
    'Pull (back/biceps)',
    'Legs & glutes',
    'Active recovery',
    'Upper hypertrophy',
    'Lower power',
    'Mobility & abs',
  ],
  maintain: [
    'Full-body strength',
    'Cardio session',
    'Core & stability',
    'Upper body',
    'Lower body',
    'Mixed conditioning',
    'Recovery walk',
  ],
};

function rotateExercises(exercises, dayIndex) {
  if (exercises.length <= 1) return exercises;
  const offset = dayIndex % exercises.length;
  return exercises.map((ex, i) => ({
    ...ex,
    id: i + 1,
    name: exercises[(i + offset) % exercises.length].name,
    done: false,
  }));
}

/**
 * Build 7-day workout schedule from top ML candidates, aligned with diet week themes.
 */
export function buildWorkoutWeek(base, candidates, goal = 'maintain') {
  const g = goal === 'lose' || goal === 'gain' ? goal : 'maintain';
  const dietThemes = DIET_THEMES[g];
  const workoutThemes = WORKOUT_THEMES[g];
  const pool = candidates?.length ? candidates.slice(0, 7) : [base];

  const days = DAY_NAMES.map((dayName, i) => {
    const row = pool[i % pool.length];
    const fitnessType = row.fitnessType || base.profile?.fitnessType || 'Muscular Fitness';
    const raw = parseExercises(row.exercises, fitnessType);
    const exercises = rotateExercises(raw, i);
    const isCardio = fitnessType === 'Cardio Fitness';
    return {
      day: i + 1,
      dayName,
      theme: workoutThemes[i],
      dietTheme: dietThemes[i],
      subtitle: `Pairs with ${dayName} meals — ${dietThemes[i]}`,
      durationMin: isCardio ? 45 : 50,
      caloriesBurn: isCardio ? 350 : 280,
      difficulty: 'Beginner',
      exercises,
      equipment: row.equipment || base.workout?.equipment || 'Gym basics',
      rawExercises: row.exercises,
    };
  });

  return {
    title: base.workout?.title || '7-day NutriFlex program',
    subtitle: '7-day ML plan aligned with your weekly meals',
    days,
  };
}

export function syncWorkoutForDay(plan, dayIndex = 0) {
  const week = plan.workoutWeek;
  if (!week?.days?.length) return plan.workout;
  const day = week.days[Math.min(dayIndex, week.days.length - 1)];
  return {
    title: `${week.title} · ${day.dayName}`,
    subtitle: day.subtitle,
    durationMin: day.durationMin,
    caloriesBurn: day.caloriesBurn,
    difficulty: day.difficulty,
    exercises: day.exercises,
    equipment: day.equipment,
    rawExercises: day.rawExercises,
    dayIndex: day.day - 1,
    dayName: day.dayName,
    theme: day.theme,
  };
}
