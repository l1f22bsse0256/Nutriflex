/**
 * Stage-level targeted repair — max 2 retries per stage, fully audited.
 * Never regenerates full plan or touches ML/AI layers.
 */
import { enrichMeal } from './mealEnrichmentService.js';
import { rebuildFailingDietDays } from './planDayRebuildService.js';
import { scanPlanBudgetCountry, normalizeBudgetTier, normalizeCountryCode } from './planBudgetCountryValidator.js';
import { runMediaGate } from './planProductionValidators.js';
import { repairDailySchedule, shiftScheduleProfile } from './dailyScheduleService.js';

export const MAX_STAGE_RETRIES = 2;

export const REPAIRABLE_STAGES = new Set([
  'media',
  'media_post_rebuild',
  'budget',
  'country',
  'budget_country',
  'alignment',
  'schedule',
]);

function collectUsedMediaKeys(diet) {
  const keys = new Set();
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        if (item.imageUrl && item.youtubeVideoId) {
          keys.add(`${item.imageUrl}|${item.youtubeVideoId}`);
        }
      }
    }
  }
  return keys;
}

function failingItemKeys(gateResult) {
  const keys = new Set();
  for (const meal of gateResult?.production?.meals || []) {
    if (!meal.pass) keys.add(`${meal.day}:${meal.mealSlot}:${meal.food}`);
  }
  for (const v of gateResult?.uniqueness?.violations || []) {
    if (v.day) keys.add(`${v.day}:*:${v.food || v.dishB || ''}`);
  }
  return keys;
}

/**
 * Re-enrich ONLY failing meal items (enrichMeal per item — no full plan regen).
 */
export async function repairDietMedia(diet, profile, gateResult) {
  const countryCode = normalizeCountryCode(profile?.countryCode);
  const budget = normalizeBudgetTier(profile?.dietBudget);
  const failKeys = failingItemKeys(gateResult);
  const usedMediaKeys = collectUsedMediaKeys(diet);
  let slot = 0;
  const days = [];

  for (const day of diet.days || []) {
    const meals = [];
    for (const meal of day.meals || []) {
      const items = [];
      for (const item of meal.items || []) {
        const key = `${day.day}:${meal.name}:${item.food || item.name}`;
        const shouldRepair =
          failKeys.has(key) ||
          item.mediaMissing ||
          !item.verifiedDishId ||
          item.source !== 'verified-library' ||
          gateResult?.uniqueness?.violations?.some(
            (v) => v.day === day.day && (v.food === item.food || v.dishB === item.verifiedDishId),
          );

        if (shouldRepair) {
          const enriched = await enrichMeal(
            { ...item, mediaMissing: false },
            {
              countryCode,
              countryName: profile?.countryName || countryCode,
              dietBudget: budget,
              verifiedLibraryConstrained: true,
              skipNameAlign: true,
              usedMediaKeys,
              slotIndex: slot++,
              dayNumber: day.day,
              mealName: meal.name,
            },
          );
          if (enriched.imageUrl && enriched.youtubeVideoId) {
            usedMediaKeys.add(`${enriched.imageUrl}|${enriched.youtubeVideoId}`);
          }
          items.push(enriched);
        } else {
          items.push(item);
        }
      }
      meals.push({ ...meal, items });
    }
    days.push({ ...day, meals });
  }

  return { ...diet, days, mediaRepaired: true };
}

export async function repairBudgetCountry(diet, profile, gateResult) {
  const scan = gateResult?.scan || scanPlanBudgetCountry(diet, profile);
  const failingDays = scan.failingDayNumbers || [];
  if (!failingDays.length) return diet;

  return rebuildFailingDietDays(diet, profile, failingDays, {
    usedMediaKeys: collectUsedMediaKeys(diet),
    weekUsedIds: new Set(),
  });
}

/**
 * Downgrade workout intensity labels only — no ML regeneration.
 */
export function repairAlignmentWorkout(workoutPlan, alignmentResult) {
  if (!workoutPlan?.workoutWeek?.days) return workoutPlan;

  const downgradedDays = workoutPlan.workoutWeek.days.map((wDay, i) => {
    const report = alignmentResult?.dayReports?.[i];
    if (!report || report.status === 'optimal') return { ...wDay };

    let intensityLabel = wDay.intensityLabel || 'moderate';
    if (report.status === 'invalid' || report.isHeavyDay) {
      intensityLabel = intensityLabel === 'high' || intensityLabel === 'heavy' ? 'moderate' : 'rest';
    } else if (report.status === 'suboptimal') {
      intensityLabel = intensityLabel === 'high' ? 'moderate' : intensityLabel;
    }

    return {
      ...wDay,
      intensityLabel,
      intensityDowngradedForAlignment: true,
      alignmentRepairNotes: report.notes,
    };
  });

  return {
    ...workoutPlan,
    workoutWeek: { ...workoutPlan.workoutWeek, days: downgradedDays },
    alignmentRepaired: true,
  };
}

/**
 * Targeted stage repair entry point.
 */
export async function repairStage(stage, ctx) {
  const attempt = ctx.attempt ?? 1;
  const repairLog = {
    stage,
    attempt,
    at: new Date().toISOString(),
  };

  switch (stage) {
    case 'media':
    case 'media_post_rebuild': {
      repairLog.action = 're_enrich_meals';
      const diet = await repairDietMedia(ctx.diet, ctx.profile, ctx.gateResult);
      return { ...ctx, diet, repairLog };
    }
    case 'budget':
    case 'country':
    case 'budget_country': {
      repairLog.action = 'rebuild_failing_days';
      const diet = await repairBudgetCountry(ctx.diet, ctx.profile, ctx.gateResult);
      return { ...ctx, diet, repairLog };
    }
    case 'alignment': {
      repairLog.action =
        attempt === 1 ? 'downgrade_intensity_labels' : 'shift_workout_preference_evening';
      let workoutPlan = ctx.workoutPlan;
      let profile = ctx.profile;

      if (attempt === 1) {
        workoutPlan = repairAlignmentWorkout(workoutPlan, ctx.alignmentResult);
      } else {
        profile = shiftScheduleProfile(profile, { workoutTimePreference: 'evening' });
      }

      return { ...ctx, diet: ctx.diet, workoutPlan, profile, repairLog };
    }
    case 'schedule': {
      repairLog.action = 'shift_meal_workout_timing';
      const schedule = repairDailySchedule(
        ctx.schedule,
        ctx.gateResult?.violations || [],
        ctx.profile,
        attempt,
      );
      return { ...ctx, schedule, repairLog };
    }
    default:
      repairLog.action = 'none';
      return { ...ctx, repairLog };
  }
}

export function isStageRepairable(stage) {
  return REPAIRABLE_STAGES.has(stage);
}

/** Validate media after repair without mutating. */
export function validateMediaAfterRepair(diet, profile) {
  return runMediaGate(diet, profile);
}
