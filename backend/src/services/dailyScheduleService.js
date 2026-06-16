/**
 * Daily meal + workout timeline — timezone/wake/sleep aware with post-gate validation.
 */
const MEAL_OFFSETS_MIN = {
  Breakfast: 30,
  Lunch: 300,
  Snack: 480,
  Dinner: 600,
};

export const POST_MEAL_BUFFER_MIN = 90;

function parseTime(timeStr, fallbackHour, fallbackMinute) {
  const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { hour: fallbackHour, minute: fallbackMinute };
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

function parseWakeTime(wakeTime) {
  return parseTime(wakeTime, 7, 0);
}

function parseSleepTime(sleepTime) {
  return parseTime(sleepTime, 22, 30);
}

function toOffsetMinutes(hour, minute) {
  return hour * 60 + minute;
}

function addMinutes(wakeHour, wakeMinute, delta) {
  let total = wakeHour * 60 + wakeMinute + delta;
  while (total < 0) total += 24 * 60;
  total %= 24 * 60;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return {
    time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    offsetMinutes: delta,
  };
}

function isHeavyWorkoutDay(workoutDay) {
  if (!workoutDay?.exercises?.length) return false;
  if (workoutDay.restDay) return false;
  const label = String(workoutDay.intensityLabel || '').toLowerCase();
  if (label === 'high' || label === 'heavy') return true;
  return workoutDay.exercises.some((ex) =>
    /squat|deadlift|bench|press|hiit|sprint|burpee/i.test(ex.name || ''),
  );
}

function mealTimesForDay(wake) {
  const entries = [];
  for (const [slot, offset] of Object.entries(MEAL_OFFSETS_MIN)) {
    const { time, offsetMinutes } = addMinutes(wake.hour, wake.minute, offset);
    entries.push({ type: 'meal', slot, time, offsetMinutes });
  }
  return entries.sort((a, b) => a.offsetMinutes - b.offsetMinutes);
}

function pickWorkoutWindow(wake, sleepOffset, preference, mealTimeline, heavy) {
  const preferMorning = preference !== 'evening';
  const candidates = preferMorning
    ? [120, 180, 240, 840]
    : [720, 780, 840, 900];

  const blockedRanges = mealTimeline.map((m) => ({
    start: m.offsetMinutes,
    end: m.offsetMinutes + POST_MEAL_BUFFER_MIN,
  }));

  const fits = (offset) => {
    if (offset < 30) return false;
    if (offset > sleepOffset - 45) return false;
    return !blockedRanges.some((r) => offset >= r.start && offset < r.end);
  };

  for (const offset of candidates) {
    if (fits(offset)) {
      const { time } = addMinutes(wake.hour, wake.minute, offset);
      return {
        type: 'workout',
        time,
        window: preferMorning ? 'morning' : 'evening',
        offsetMinutes: offset,
        heavy,
        postMealBufferMinutes: POST_MEAL_BUFFER_MIN,
        scheduleValid: true,
      };
    }
  }

  const fallbackOffset = candidates[candidates.length - 1];
  const { time } = addMinutes(wake.hour, wake.minute, fallbackOffset);
  return {
    type: 'workout',
    time,
    window: preferMorning ? 'morning' : 'evening',
    offsetMinutes: fallbackOffset,
    heavy,
    postMealBufferMinutes: POST_MEAL_BUFFER_MIN,
    scheduleValid: fits(fallbackOffset),
  };
}

/**
 * Build 7-day schedule aligned to diet meals + workout week.
 */
export function generateDailySchedule(dietPlan, workoutPlan, profile = {}) {
  const wake = parseWakeTime(profile.wakeTime || profile.dailyWakeTime);
  const sleep = parseSleepTime(profile.sleepTime || profile.bedtime || '22:30');
  const timezone = profile.timezone || profile.tz || 'UTC';
  const workoutPreference = profile.workoutTimePreference || profile.workoutWindow || 'morning';

  const wakeOffset = 0;
  let sleepOffset = toOffsetMinutes(sleep.hour, sleep.minute) - toOffsetMinutes(wake.hour, wake.minute);
  if (sleepOffset <= 0) sleepOffset += 24 * 60;

  const dietDays = dietPlan?.days || [];
  const workoutDays = workoutPlan?.workoutWeek?.days || [];

  const days = dietDays.map((dietDay, i) => {
    const wDay = workoutDays[i] || { day: dietDay.day, exercises: [], restDay: true };
    const meals = mealTimesForDay(wake);
    const heavy = isHeavyWorkoutDay(wDay);
    const hasWorkout = (wDay.exercises || []).length > 0 && !wDay.restDay;

    const timeline = [...meals];
    if (hasWorkout) {
      timeline.push(pickWorkoutWindow(wake, sleepOffset, workoutPreference, meals, heavy));
    } else if (wDay.restDay) {
      const rest = addMinutes(wake.hour, wake.minute, Math.min(600, sleepOffset - 60));
      timeline.push({
        type: 'rest',
        time: rest.time,
        offsetMinutes: rest.offsetMinutes,
        label: 'Active recovery / rest',
        scheduleValid: true,
      });
    }

    timeline.sort((a, b) => (a.offsetMinutes ?? 0) - (b.offsetMinutes ?? 0));

    return {
      day: dietDay.day,
      dayName: dietDay.dayName,
      timezone,
      wakeTime: `${String(wake.hour).padStart(2, '0')}:${String(wake.minute).padStart(2, '0')}`,
      sleepTime: `${String(sleep.hour).padStart(2, '0')}:${String(sleep.minute).padStart(2, '0')}`,
      timeline,
      guidance: buildDayGuidance(meals, wDay, heavy),
    };
  });

  return {
    timezone,
    wakeTime: `${String(wake.hour).padStart(2, '0')}:${String(wake.minute).padStart(2, '0')}`,
    sleepTime: `${String(sleep.hour).padStart(2, '0')}:${String(sleep.minute).padStart(2, '0')}`,
    postMealWorkoutBufferMinutes: POST_MEAL_BUFFER_MIN,
    days,
  };
}

function buildDayGuidance(meals, workoutDay, heavy) {
  const tips = [];
  if (heavy) tips.push('Allow 90+ minutes after meals before heavy training.');
  if (workoutDay.restDay) tips.push('Rest day — prioritize hydration and protein across meals.');
  const breakfast = meals.find((m) => m.slot === 'Breakfast');
  if (breakfast && !workoutDay.restDay) {
    tips.push(`Fuel with breakfast around ${breakfast.time} before training.`);
  }
  return tips;
}

/**
 * Validate schedule integrity — 90 min post-meal rule, wake/sleep bounds.
 */
export function validateDailySchedule(schedule, profile = {}) {
  const wake = parseWakeTime(profile.wakeTime || schedule.wakeTime);
  const sleep = parseSleepTime(profile.sleepTime || schedule.sleepTime || '22:30');
  let sleepOffset = toOffsetMinutes(sleep.hour, sleep.minute) - toOffsetMinutes(wake.hour, wake.minute);
  if (sleepOffset <= 0) sleepOffset += 24 * 60;

  const violations = [];

  for (const day of schedule?.days || []) {
    const meals = (day.timeline || []).filter((t) => t.type === 'meal');
    const workout = (day.timeline || []).find((t) => t.type === 'workout');

    for (const entry of day.timeline || []) {
      const offset = entry.offsetMinutes ?? 0;
      if (offset < 0 || offset > sleepOffset) {
        violations.push({
          day: day.day,
          type: 'outside_wake_sleep_window',
          entry: entry.type,
          offsetMinutes: offset,
          sleepOffsetMinutes: sleepOffset,
        });
      }
    }

    if (workout) {
      if (workout.scheduleValid === false) {
        violations.push({ day: day.day, type: 'no_valid_workout_window' });
      }
      for (const meal of meals) {
        const gap = workout.offsetMinutes - meal.offsetMinutes;
        if (gap >= 0 && gap < POST_MEAL_BUFFER_MIN) {
          violations.push({
            day: day.day,
            type: 'workout_within_meal_buffer',
            mealSlot: meal.slot,
            gapMinutes: gap,
            requiredMinutes: POST_MEAL_BUFFER_MIN,
          });
        }
      }
      if (workout.offsetMinutes > sleepOffset - 30) {
        violations.push({
          day: day.day,
          type: 'workout_too_close_to_sleep',
          workoutOffset: workout.offsetMinutes,
        });
      }
    }
  }

  return {
    pass: violations.length === 0,
    violations,
  };
}

function parseWakeFromSchedule(schedule, profile) {
  return parseWakeTime(profile.wakeTime || schedule?.wakeTime);
}

/**
 * Shift profile preferences for alignment/schedule repair attempts.
 */
export function shiftScheduleProfile(profile, overrides = {}) {
  return { ...profile, ...overrides, scheduleRepairGeneration: (profile.scheduleRepairGeneration || 0) + 1 };
}

/**
 * Repair schedule by shifting workout and optionally meal timing (audited, no ML).
 */
export function repairDailySchedule(schedule, violations, profile, attempt = 1) {
  if (!schedule?.days?.length) return schedule;

  const wake = parseWakeFromSchedule(schedule, profile);
  const workoutShift = attempt * 45;
  const mealShift = attempt > 1 ? -15 : 0;
  const cloned = JSON.parse(JSON.stringify(schedule));

  for (const day of cloned.days) {
    for (const entry of day.timeline || []) {
      if (entry.type === 'meal' && mealShift !== 0) {
        entry.offsetMinutes = Math.max(15, (entry.offsetMinutes ?? 0) + mealShift);
        entry.time = addMinutes(wake.hour, wake.minute, entry.offsetMinutes).time;
        entry.repaired = true;
      }
      if (entry.type === 'workout') {
        entry.offsetMinutes = (entry.offsetMinutes ?? 120) + workoutShift;
        entry.time = addMinutes(wake.hour, wake.minute, entry.offsetMinutes).time;
        entry.scheduleValid = true;
        entry.repaired = true;
        entry.repairShiftMinutes = workoutShift;
      }
    }
    day.timeline.sort((a, b) => (a.offsetMinutes ?? 0) - (b.offsetMinutes ?? 0));
  }

  cloned.scheduleRepaired = true;
  cloned.repairAttempt = attempt;
  cloned.repairActions = violations?.slice(0, 5).map((v) => v.type) || ['timing_shift'];

  return cloned;
}
