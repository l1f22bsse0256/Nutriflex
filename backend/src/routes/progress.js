import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import {
  insertProgressEntry,
  listProgressByUser,
  listProgressSummary,
  upsertWaterEntryForDay,
} from '../services/progressRepo.js';

const router = Router();
router.use(requireMongo);

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function weekStartKey(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

router.get('/history', authRequired, async (req, res) => {
  try {
    const entries = await listProgressByUser(req.userId);
    res.json({ entries });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/entry', authRequired, async (req, res) => {
  try {
    const {
      weight,
      bodyFat,
      note,
      type,
      workoutTitle,
      exercisesCompleted,
      exercisesTotal,
      durationMin,
      caloriesBurn,
      glasses,
    } = req.body;

    const entryType = type === 'workout' ? 'workout' : type === 'water' ? 'water' : 'weight';

    if (entryType === 'workout') {
      if (!workoutTitle?.trim()) {
        return res.status(400).json({ error: 'workoutTitle is required for workout entries' });
      }
      const entry = {
        id: uuidv4(),
        userId: req.userId,
        type: 'workout',
        weight: weight != null && weight !== '' ? Number(weight) : null,
        bodyFat: bodyFat != null ? Number(bodyFat) : null,
        note: note || '',
        workoutTitle: workoutTitle.trim(),
        exercisesCompleted: exercisesCompleted != null ? Number(exercisesCompleted) : null,
        exercisesTotal: exercisesTotal != null ? Number(exercisesTotal) : null,
        durationMin: durationMin != null ? Number(durationMin) : null,
        caloriesBurn: caloriesBurn != null ? Number(caloriesBurn) : null,
        date: new Date().toISOString(),
      };
      await insertProgressEntry(entry);
      return res.status(201).json({ entry });
    }

    if (entryType === 'water') {
      const count = Number(glasses);
      if (!Number.isFinite(count) || count < 0 || count > 24) {
        return res.status(400).json({ error: 'glasses must be a number between 0 and 24' });
      }
      const entry = await upsertWaterEntryForDay(req.userId, todayKey(), count);
      return res.status(201).json({ entry });
    }

    if (weight === undefined || weight === null || weight === '') {
      return res.status(400).json({ error: 'Weight is required for weight entries' });
    }

    const entry = {
      id: uuidv4(),
      userId: req.userId,
      type: 'weight',
      weight: Number(weight),
      bodyFat: bodyFat != null ? Number(bodyFat) : null,
      note: note || '',
      workoutTitle: null,
      exercisesCompleted: null,
      exercisesTotal: null,
      durationMin: null,
      caloriesBurn: null,
      date: new Date().toISOString(),
    };
    await insertProgressEntry(entry);
    res.status(201).json({ entry });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/summary', authRequired, async (req, res) => {
  try {
    const entries = await listProgressSummary(req.userId);
    const weightEntries = entries.filter((e) => e.type !== 'workout' && e.type !== 'water');
    const latest = weightEntries[weightEntries.length - 1] || entries[entries.length - 1];
    const first = weightEntries[0] || entries[0];
    const change =
      latest && first && weightEntries.length > 1
        ? Math.round((latest.weight - first.weight) * 10) / 10
        : 0;

    const workouts = entries.filter((e) => e.type === 'workout');
    const weekStart = weekStartKey();
    const workoutsThisWeek = workouts.filter((e) => String(e.date).slice(0, 10) >= weekStart).length;

    const waterEntries = entries.filter((e) => e.type === 'water');
    const today = todayKey();
    const todayWater = waterEntries.filter((e) => String(e.date).slice(0, 10) === today);
    const waterToday = todayWater.length ? todayWater[todayWater.length - 1].glasses ?? 0 : 0;

    res.json({
      totalEntries: entries.length,
      latestWeight: latest?.weight ?? null,
      changeKg: change,
      workoutsCompleted: workouts.length,
      workoutsThisWeek,
      waterToday,
      entries: entries.slice(-20),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
