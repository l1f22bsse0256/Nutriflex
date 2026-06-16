import { findUserById, updateUser } from './usersRepo.js';
import { upsertWaterEntryForDay } from './progressRepo.js';
import {
  collectMealDoneIdsForDay,
  setMealDoneInDiet,
  todayDateKey,
  todayDietDayIndex,
} from '../utils/mealTracking.js';

function todayKey() {
  return todayDateKey();
}

async function getWaterForUser(userId) {
  const { listProgressSummary } = await import('./progressRepo.js');
  const entries = await listProgressSummary(userId);
  const today = todayKey();
  const waterEntries = entries.filter((e) => e.type === 'water');
  const todayRows = waterEntries.filter((e) => String(e.dayKey || e.date || '').slice(0, 10) === today);
  if (todayRows.length) {
    return Number(todayRows[todayRows.length - 1].glasses ?? 0);
  }
  return 0;
}

export async function buildDailyState(user) {
  if (!user) return null;
  const date = todayKey();
  const waterIntake = await getWaterForUser(user.id);
  const mealDoneIds = collectMealDoneIdsForDay(user.aiDiet, todayDietDayIndex());

  return {
    date,
    waterIntake,
    mealDoneIds,
    profile: user.profile ?? null,
    plan: user.plan ?? null,
    aiDiet: user.aiDiet ?? null,
    aiDietMeta: user.aiDietMeta ?? null,
    dayIndex: todayDietDayIndex(),
  };
}

export async function getDailyState(userId) {
  const user = await findUserById(userId);
  if (!user) return null;
  return buildDailyState(user);
}

export async function patchDailyState(userId, body) {
  const user = await findUserById(userId);
  if (!user) throw new Error('User not found');

  const patch = {};
  let aiDiet = user.aiDiet;
  let plan = user.plan;

  if (typeof body.waterIntake === 'number') {
    const glasses = Math.max(0, Math.min(24, body.waterIntake));
    await upsertWaterEntryForDay(userId, todayKey(), glasses);
  }

  if (body.mealDone?.itemId) {
    const { itemId, done } = body.mealDone;
    if (!aiDiet) throw new Error('No diet plan loaded');
    aiDiet = setMealDoneInDiet(aiDiet, itemId, Boolean(done));
    patch.aiDiet = aiDiet;
  }

  if (body.plan !== undefined) {
    plan = body.plan;
    patch.plan = plan;
  }

  if (body.aiDiet !== undefined) {
    aiDiet = body.aiDiet;
    patch.aiDiet = aiDiet;
  }

  let updated = user;
  if (Object.keys(patch).length) {
    updated = await updateUser(userId, patch);
  }

  return buildDailyState(updated);
}
