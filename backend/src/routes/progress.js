import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import {
  insertProgressEntry,
  listProgressByUser,
  listProgressSummary,
} from '../services/progressRepo.js';

const router = Router();
router.use(requireMongo);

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
    const { weight, bodyFat, note, type, workoutTitle, exercisesCompleted, exercisesTotal, durationMin, caloriesBurn } =
      req.body;
    if (weight === undefined || weight === null) {
      return res.status(400).json({ error: 'Weight is required' });
    }
    const entry = {
      id: uuidv4(),
      userId: req.userId,
      type: type === 'workout' ? 'workout' : 'weight',
      weight: Number(weight),
      bodyFat: bodyFat != null ? Number(bodyFat) : null,
      note: note || '',
      workoutTitle: workoutTitle || null,
      exercisesCompleted: exercisesCompleted != null ? Number(exercisesCompleted) : null,
      exercisesTotal: exercisesTotal != null ? Number(exercisesTotal) : null,
      durationMin: durationMin != null ? Number(durationMin) : null,
      caloriesBurn: caloriesBurn != null ? Number(caloriesBurn) : null,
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
    const weightEntries = entries.filter((e) => e.type !== 'workout');
    const latest = weightEntries[weightEntries.length - 1] || entries[entries.length - 1];
    const first = weightEntries[0] || entries[0];
    const change =
      latest && first && weightEntries.length > 1
        ? Math.round((latest.weight - first.weight) * 10) / 10
        : 0;
    const workouts = entries.filter((e) => e.type === 'workout');
    res.json({
      totalEntries: entries.length,
      latestWeight: latest?.weight ?? null,
      changeKg: change,
      workoutsCompleted: workouts.length,
      entries: entries.slice(-20),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
