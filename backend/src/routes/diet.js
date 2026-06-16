import { Router } from 'express';
import { authOptional } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById } from '../services/usersRepo.js';
import {
  generateDietPlan,
  clearDietCacheForUser,
  clearDietCacheKey,
  aiDietConfigured,
  AI_DIET_SERVICE_UNAVAILABLE,
} from '../services/openaiService.js';
import { saveEnrichedDiet } from '../services/dietsRepo.js';
import { buildDietProfile, dietCacheKey, hasRequiredMetrics } from '../services/dietProfile.js';
import { assertPremiumFeature } from '../services/premiumService.js';
import {
  assembleProductionPlan,
  enforceProductionDiet,
  PLAN_VALIDATION_FAILED,
  formatProductionError,
  formatProductionSuccess,
  resolveProductionMode,
} from '../services/planProductionService.js';

const router = Router();
router.use(requireMongo);

router.post('/generate', authOptional, async (req, res) => {
  try {
    if (!aiDietConfigured()) {
      return res.status(503).json({ error: AI_DIET_SERVICE_UNAVAILABLE });
    }

    const user = req.userId ? await findUserById(req.userId) : null;
    const p = { ...user?.profile, ...req.body.profile };
    if (!hasRequiredMetrics(p)) {
      return res.status(400).json({
        error: 'Complete input metrics first (age, height, weight, gender, goal, country)',
      });
    }

    const refresh = req.body.refresh === true || req.query.refresh === 'true';
    const mode = resolveProductionMode(req);

    if (refresh) {
      if (!req.userId) {
        return res.status(403).json({
          error: 'Premium required to regenerate diet plan. Sign in and upgrade to Premium.',
          code: 'PREMIUM_REQUIRED',
        });
      }
      try {
        await assertPremiumFeature(req.userId, 'Advanced AI diet plan regeneration');
      } catch (e) {
        return res.status(e.status || 403).json({
          error: e.message,
          code: e.code || 'PREMIUM_REQUIRED',
        });
      }
    }
    const cacheKey = dietCacheKey(req.userId, p);
    if (refresh) {
      if (req.userId) clearDietCacheForUser(req.userId);
      else clearDietCacheKey(cacheKey);
    }

    const profile = buildDietProfile(p);
    const workoutWeek = req.body.workoutWeek || null;
    const workoutPlan = req.body.workoutPlan || (workoutWeek ? { workoutWeek } : null);
    const diet = await generateDietPlan(profile, cacheKey, refresh, { workoutWeek });

    let bundle;
    try {
      bundle = workoutPlan
        ? await assembleProductionPlan({ dietPlan: diet, workoutPlan, profile, mode })
        : await enforceProductionDiet(diet, profile, { mode });
    } catch (validationErr) {
      if (validationErr.code === PLAN_VALIDATION_FAILED) {
        return res.status(422).json(formatProductionError(validationErr));
      }
      throw validationErr;
    }

    if (req.userId) {
      await saveEnrichedDiet(req.userId, cacheKey, bundle.dietPlan, {
        goal: profile.fitnessGoal,
        calorieTarget: profile.calorieTarget,
        countryCode: profile.countryCode,
        countryName: profile.countryName,
        source: bundle.dietPlan.source,
      });
    }

    console.log(
      `[production-gate] PASS mode=${mode} diet ${profile.fitnessGoal} | ${profile.calorieTarget} kcal | repairs=${bundle.audit?.repairAttempts?.length || 0}`,
    );

    res.json(formatProductionSuccess(bundle));
  } catch (e) {
    console.error(e);
    if (e.code === 'PREMIUM_REQUIRED') {
      return res.status(403).json({ error: e.message, code: e.code });
    }
    if (e.code === PLAN_VALIDATION_FAILED) {
      return res.status(422).json(formatProductionError(e));
    }
    if (e.message === AI_DIET_SERVICE_UNAVAILABLE || e.code === AI_DIET_SERVICE_UNAVAILABLE) {
      return res.status(503).json({ error: AI_DIET_SERVICE_UNAVAILABLE });
    }
    return res.status(503).json({ error: AI_DIET_SERVICE_UNAVAILABLE });
  }
});

export default router;
