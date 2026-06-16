import { Router } from 'express';
import { authOptional } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { buildDietProfile, hasRequiredMetrics } from '../services/dietProfile.js';
import {
  assembleProductionPlan,
  PLAN_VALIDATION_FAILED,
  formatProductionError,
  formatProductionSuccess,
  resolveProductionMode,
} from '../services/planProductionService.js';

const router = Router();
router.use(requireMongo);

router.post('/assemble', authOptional, async (req, res) => {
  try {
    const { dietPlan, workoutPlan, profile: bodyProfile } = req.body;
    if (!dietPlan?.days?.length) {
      return res.status(400).json({ error: 'dietPlan.days (7-day structure) is required' });
    }

    const p = bodyProfile || req.body;
    if (!hasRequiredMetrics(p)) {
      return res.status(400).json({
        error: 'Complete profile metrics required (age, height, weight, gender, goal, country)',
      });
    }

    const profile = buildDietProfile(p);
    const mode = resolveProductionMode(req);
    const bundle = await assembleProductionPlan({
      dietPlan,
      workoutPlan: workoutPlan || null,
      profile,
      requireWorkout: Boolean(req.body.requireWorkout),
      mode,
    });

    res.json(formatProductionSuccess(bundle));
  } catch (e) {
    console.error('[plan/assemble]', e.message);
    if (e.code === PLAN_VALIDATION_FAILED) {
      return res.status(422).json(formatProductionError(e));
    }
    return res.status(500).json({ error: e.message });
  }
});

export default router;
