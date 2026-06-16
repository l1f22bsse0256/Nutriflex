import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { clearDietCacheForUser } from '../services/openaiService.js';
import { buildDietProfile } from '../services/dietProfile.js';
import { findUserById, publicUser, updateUser } from '../services/usersRepo.js';
import { getSubscription } from '../services/subscriptionsRepo.js';
import { getDailyState, patchDailyState } from '../services/dailyStateService.js';
import {
  calculateBMI,
  calculateBMR,
  calculateTDEE,
  getCalorieTarget,
} from '../services/healthCalculator.js';

const router = Router();
router.use(requireMongo);

router.get('/daily-state', authRequired, async (req, res) => {
  try {
    const state = await getDailyState(req.userId);
    if (!state) return res.status(404).json({ error: 'User not found' });
    res.json(state);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/daily-state', authRequired, async (req, res) => {
  try {
    const state = await patchDailyState(req.userId, req.body);
    res.json(state);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/profile', authRequired, async (req, res) => {
  try {
    const user = await findUserById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const subscription = await getSubscription(user.id);
    res.json({
      ...publicUser(user),
      subscription,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function refreshPlanHealth(existingPlan, profile) {
  if (!existingPlan?.health || !profile) return existingPlan;
  const heightCm = Number(profile.height);
  const weightKg = Number(profile.weight);
  const sex = profile.gender === 'Female' ? 'Female' : 'Male';
  const goal = profile.goal || 'maintain';
  const activityLevel = profile.activityLevel || 'moderate';
  const bmi = Number(profile.bmi) || calculateBMI(weightKg, heightCm);
  const bmr = calculateBMR({ sex, weightKg, heightCm, age: Number(profile.age) });
  const tdee = calculateTDEE(bmr, activityLevel);
  const calorieTarget = getCalorieTarget(tdee, goal);
  return {
    ...existingPlan,
    health: {
      ...existingPlan.health,
      bmr,
      tdee,
      calorieTarget,
      targetWeight: Number(profile.targetWeight) || weightKg,
    },
  };
}

router.put('/profile', authRequired, async (req, res) => {
  try {
    const { profile, plan, name, aiDiet, aiDietMeta } = req.body;
    const patch = {};
    if (name) patch.name = name;
    if (profile !== undefined) patch.profile = profile;
    if (plan !== undefined) patch.plan = plan;
    if (aiDiet !== undefined) patch.aiDiet = aiDiet;
    if (aiDietMeta !== undefined) patch.aiDietMeta = aiDietMeta;

    const existing = await findUserById(req.userId);
    if (!existing) return res.status(404).json({ error: 'User not found' });

    if (profile !== undefined) {
      clearDietCacheForUser(req.userId);
      if (!plan && existing.plan) {
        patch.plan = refreshPlanHealth(existing.plan, profile);
      }
      const dietMeta = buildDietProfile(profile);
      patch.profile = { ...profile, bmi: dietMeta.bmi, bmiLevel: dietMeta.bmiLevel };
    }

    const user = await updateUser(req.userId, patch);
    res.json(publicUser(user));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
