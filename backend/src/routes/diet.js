import { Router } from 'express';
import { authOptional } from '../middleware/auth.js';
import { requireMongo } from '../middleware/requireMongo.js';
import { findUserById } from '../services/usersRepo.js';
import { generateDietPlan, clearDietCacheForUser, clearDietCacheKey } from '../services/openaiService.js';
import {
  alignDietToCountry,
  enrichDietPlan,
  flattenDietMeals,
  dietNeedsEnrichment,
} from '../services/mealEnrichmentService.js';
import { saveEnrichedDiet } from '../services/dietsRepo.js';
import { buildDietProfile, dietCacheKey, hasRequiredMetrics } from '../services/dietProfile.js';

const router = Router();
router.use(requireMongo);

router.post('/generate', authOptional, async (req, res) => {
  try {
    const user = req.userId ? await findUserById(req.userId) : null;
    const p = { ...user?.profile, ...req.body.profile };
    if (!hasRequiredMetrics(p)) {
      return res.status(400).json({
        error: 'Complete input metrics first (age, height, weight, gender, goal, country)',
      });
    }

    const refresh = req.body.refresh === true || req.query.refresh === 'true';
    const cacheKey = dietCacheKey(req.userId, p);
    if (refresh) {
      if (req.userId) clearDietCacheForUser(req.userId);
      else clearDietCacheKey(cacheKey);
    }

    const profile = buildDietProfile(p);
    let diet = await generateDietPlan(profile, null, cacheKey, refresh);
    diet = alignDietToCountry(diet, profile);

    console.log(`Enriching ${profile.countryName} diet via TheMealDB for all 7 days…`);
    if (dietNeedsEnrichment(diet)) {
      diet = await enrichDietPlan(diet, profile);
    }

    const mealRows = flattenDietMeals(diet);
    const themealdbCount = mealRows.filter((m) => m.source === 'themealdb').length;
    const fallbackCount = mealRows.filter((m) => m.source === 'fallback').length;

    if (req.userId) {
      await saveEnrichedDiet(req.userId, cacheKey, diet, {
        goal: profile.fitnessGoal,
        calorieTarget: profile.calorieTarget,
        countryCode: profile.countryCode,
        countryName: profile.countryName,
        source: diet.source,
      });
    }

    console.log(
      `Diet ${profile.fitnessGoal} | ${profile.calorieTarget} kcal | days=${diet.days?.length} | themealdb=${themealdbCount} fallback=${fallbackCount}`,
    );

    res.json({
      diet,
      source: diet.source,
      cacheKey,
      cached: Boolean(diet.cached),
      calorieTarget: profile.calorieTarget,
      goal: profile.fitnessGoal,
      enrichment: {
        totalMeals: mealRows.length,
        themealdb: themealdbCount,
        fallback: fallbackCount,
      },
      warning: diet.source === 'dataset' ? 'ai_unavailable' : null,
    });
  } catch (e) {
    console.error(e);
    if (e.code === 'OPENAI_QUOTA_EXCEEDED' || e.code === 'GROQ_NOT_CONFIGURED') {
      return res.status(402).json({
        error: e.message,
        code: e.code,
        hint:
          e.code === 'GROQ_NOT_CONFIGURED'
            ? 'Add GROQ_API_KEY=gsk_... to backend/.env from console.groq.com'
            : 'Add OpenAI billing OR set GROQ_API_KEY and AI_DIET_PROVIDER=groq',
      });
    }
    res.status(500).json({ error: e.message });
  }
});

export default router;
