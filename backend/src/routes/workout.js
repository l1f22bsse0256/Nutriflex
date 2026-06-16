import { Router } from 'express';
import { authOptional } from '../middleware/auth.js';
import { recommendWorkout } from '../services/workoutRecommender.js';
import { enrichWorkoutPlan, flattenWorkoutExercises, warmExerciseMediaCache } from '../services/exerciseMediaService.js';
import { saveEnrichedWorkout } from '../services/exerciseMediaRepo.js';
import { validateProductionWorkoutPlan } from '../services/planAlignmentService.js';
import {
  PLAN_VALIDATION_FAILED,
  formatProductionError,
} from '../services/planProductionService.js';
import { buildValidationReport } from '../services/planProductionGate.js';

const router = Router();

router.post('/recommend', authOptional, async (req, res) => {
  try {
    const result = await recommendWorkout(req.body);
    if (result.error) {
      return res.status(404).json(result);
    }

    console.log('Enriching workout plan with exercise media…');
    const enriched = await enrichWorkoutPlan(result);
    const rows = flattenWorkoutExercises(enriched);
    const matched = rows.filter((r) => r.source === 'wger' || r.source === 'youtube').length;
    const fallback = rows.filter((r) => r.source === 'fallback').length;

    const workoutValidation = validateProductionWorkoutPlan(enriched);
    if (!workoutValidation.pass) {
      return res.status(422).json(
        formatProductionError({
          code: PLAN_VALIDATION_FAILED,
          stage: 'workout_media',
          message: 'Workout plan failed production media validation',
          validation: buildValidationReport({ mediaIntegrity: false }, 'strict'),
          audit: {
            failedStage: 'workout_media',
            productionReady: false,
            mode: 'strict',
            pipelineTrace: [{ stage: 'workout_media', status: 'failed', at: new Date().toISOString() }],
            repairAttempts: [],
          },
          details: { workout: workoutValidation.issues },
        }),
      );
    }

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
      validation: { workoutMediaIntegrity: true },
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

    const workoutValidation = validateProductionWorkoutPlan(enriched);
    if (!workoutValidation.pass) {
      return res.status(422).json(
        formatProductionError({
          code: PLAN_VALIDATION_FAILED,
          stage: 'workout_media',
          message: 'Workout plan failed production media validation',
          validation: buildValidationReport({ mediaIntegrity: false }, 'strict'),
          audit: {
            failedStage: 'workout_media',
            productionReady: false,
            mode: 'strict',
            pipelineTrace: [{ stage: 'workout_media', status: 'failed', at: new Date().toISOString() }],
            repairAttempts: [],
          },
          details: { workout: workoutValidation.issues },
        }),
      );
    }

    if (req.userId) {
      await saveEnrichedWorkout(req.userId, enriched, {
        matchQuality: enriched.matchQuality,
        goal: enriched.profile?.goal,
      }).catch((e) => console.warn('Workout save skipped:', e.message));
    }

    res.json({
      ...enriched,
      validation: { workoutMediaIntegrity: true },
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
