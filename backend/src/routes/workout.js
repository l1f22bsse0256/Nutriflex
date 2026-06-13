import { Router } from 'express';
import { authOptional } from '../middleware/auth.js';
import { recommendWorkout } from '../services/workoutRecommender.js';
import { enrichWorkoutPlan, flattenWorkoutExercises, warmExerciseMediaCache } from '../services/exerciseMediaService.js';
import { saveEnrichedWorkout } from '../services/exerciseMediaRepo.js';

const router = Router();

router.post('/recommend', authOptional, async (req, res) => {
  try {
    const result = recommendWorkout(req.body);
    if (result.error) {
      return res.status(404).json(result);
    }

    console.log('Enriching workout plan with exercise media…');
    const enriched = await enrichWorkoutPlan(result);
    const rows = flattenWorkoutExercises(enriched);
    const matched = rows.filter((r) => r.source === 'wger' || r.source === 'youtube').length;
    const fallback = rows.filter((r) => r.source === 'fallback').length;

    if (req.userId) {
      await saveEnrichedWorkout(req.userId, enriched, {
        matchQuality: enriched.matchQuality,
        goal: enriched.profile?.goal,
      }).catch((e) => console.warn('Workout save skipped:', e.message));
    }

    console.log(
      `[exercise-media] recommend complete exercises=${rows.length} matched=${matched} fallback=${fallback}`,
    );

    res.json({
      ...enriched,
      enrichment: { totalExercises: rows.length, matched, fallback },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

/** Re-enrich media on an existing plan without changing exercise selection */
router.post('/enrich-plan', authOptional, async (req, res) => {
  try {
    const { plan } = req.body;
    if (!plan?.workout) {
      return res.status(400).json({ error: 'plan.workout is required' });
    }
    console.log('Re-enriching existing workout plan with exercise media…');
    const enriched = await enrichWorkoutPlan(plan);
    const rows = flattenWorkoutExercises(enriched);
    const matched = rows.filter((r) => r.source === 'wger' || r.source === 'youtube').length;
    const fallback = rows.filter((r) => r.source === 'fallback').length;

    if (req.userId) {
      await saveEnrichedWorkout(req.userId, enriched, {
        matchQuality: enriched.matchQuality,
        goal: enriched.profile?.goal,
      }).catch((e) => console.warn('Workout save skipped:', e.message));
    }

    res.json({
      ...enriched,
      enrichment: { totalExercises: rows.length, matched, fallback },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/warm-media-cache', async (_req, res) => {
  try {
    console.log('Warming exercise_media cache for dataset exercises…');
    const result = await warmExerciseMediaCache();
    res.json({ ok: true, ...result });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

router.get('/dataset-stats', (_req, res) => {
  import('../services/datasetLoader.js')
    .then(({ loadDataset }) => {
      const data = loadDataset();
      res.json({ totalRecords: data.length, goals: [...new Set(data.map((r) => r.fitnessGoal))] });
    })
    .catch((e) => res.status(500).json({ error: e.message }));
});

export default router;
