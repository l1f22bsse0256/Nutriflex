/**
 * Production gate orchestrator — strict validation + targeted recovery (max 2 retries/stage).
 * Does NOT modify ML workout model or AI prompt generation.
 */
import { assessWorkoutDietAlignment, validateProductionWorkoutPlan } from './planAlignmentService.js';
import { generateDailySchedule, validateDailySchedule } from './dailyScheduleService.js';
import { computePlanAnalytics } from './planAnalyticsService.js';
import { runMediaGate, runBudgetCountryGate } from './planProductionValidators.js';
import {
  repairStage,
  isStageRepairable,
  MAX_STAGE_RETRIES,
} from './planStageRepairService.js';
import { explainFailure, buildAuditSummary } from './planFailureExplainer.js';
import {
  PLAN_VALIDATION_FAILED,
  failProductionGate,
  buildValidationReport,
  computeProductionReady,
  normalizeProductionMode,
  traceStage,
} from './planProductionGate.js';
import { normalizeBudgetTier, normalizeCountryCode } from './planBudgetCountryValidator.js';

export { PLAN_VALIDATION_FAILED };

function emptyBundle() {
  return {
    dietPlan: null,
    workoutPlan: null,
    dailySchedule: { days: [], timezone: 'UTC' },
    analytics: {
      calorieBalance: { daily: [], weeklyNetKcal: 0, averageIntakeKcal: 0, calorieTarget: 0 },
      weightProjection: { startKg: 0, targetKg: 0, predictedWeeklyChangeKg: 0, weeks: [] },
      goalAlignmentScore: 0,
      status: 'behind',
      simulationOnly: true,
    },
    validation: buildValidationReport(),
    audit: { pipelineTrace: [], productionReady: false },
  };
}

/**
 * Run a validation stage with up to MAX_STAGE_RETRIES targeted repairs.
 */
async function runStageWithRecovery({
  stage,
  validateFn,
  ctx,
  pipelineTrace,
  repairAttempts,
  mode,
}) {
  let attempt = 0;
  let gateResult = await validateFn(ctx);

  while (true) {
    if (gateResult.pass) {
      const status = attempt > 0 ? 'repaired' : 'passed';
      traceStage(pipelineTrace, stage, status, { attempts: attempt });
      return { pass: true, gateResult, ctx };
    }

    if (!isStageRepairable(stage) || attempt >= MAX_STAGE_RETRIES) {
      traceStage(pipelineTrace, stage, 'failed', { attempts: attempt });
      return { pass: false, gateResult, ctx };
    }

    attempt += 1;
    const repaired = await repairStage(stage, {
      ...ctx,
      gateResult,
      alignmentResult: ctx.alignmentResult,
      attempt,
    });
    if (repaired.repairLog) {
      repairAttempts.push(repaired.repairLog);
    }
    ctx = repaired;
    traceStage(pipelineTrace, stage, 'repaired', { attempt });

    gateResult = await validateFn(ctx);
  }
}

function alignmentAcceptance(alignment, mode) {
  if (alignment.status === 'invalid') return false;
  if (mode === 'relaxed') return true;
  return alignment.status === 'optimal';
}

function throwStageFailure({ stage, message, ctx, gateResult, mode }) {
  const partial = {
    alignmentScore: ctx.alignmentResult?.alignmentScore,
    alignmentStatus: ctx.alignmentResult?.status,
  };

  if (stage === 'media' || stage === 'media_post_rebuild') partial.mediaIntegrity = false;
  if (stage === 'budget_country') {
    partial.budgetIntegrity = false;
    partial.countryIntegrity = false;
  }
  if (stage === 'alignment') partial.workoutDietAlignment = false;
  if (stage === 'schedule') partial.scheduleIntegrity = false;

  throw failProductionGate({
    stage,
    message,
    validation: buildValidationReport(partial, mode),
    audit: {
      mode,
      pipelineTrace: ctx.pipelineTrace,
      repairAttempts: ctx.repairAttempts,
    },
    details: {
      production: gateResult?.production?.summary,
      failedMeals: gateResult?.production?.meals?.filter((m) => !m.pass),
      uniqueness: gateResult?.uniqueness?.violations,
      scan: gateResult?.scan,
      alignment: ctx.alignmentResult?.dayReports,
      schedule: gateResult?.violations,
      workout: gateResult?.issues,
    },
    mode,
  });
}

/**
 * Full production pipeline with hybrid failure strategy.
 */
export async function assembleProductionPlan({
  dietPlan,
  workoutPlan = null,
  profile,
  requireWorkout = false,
  mode: rawMode = 'strict',
}) {
  const mode = normalizeProductionMode(rawMode);
  const pipelineTrace = [];
  const repairAttempts = [];

  const audit = {
    mode,
    startedAt: new Date().toISOString(),
    pipelineTrace,
    repairAttempts,
  };

  const normalizedProfile = {
    ...profile,
    countryCode: normalizeCountryCode(profile?.countryCode),
    dietBudget: normalizeBudgetTier(profile?.dietBudget),
  };

  let ctx = {
    diet: dietPlan,
    workoutPlan,
    profile: normalizedProfile,
    pipelineTrace,
    repairAttempts,
    schedule: null,
    alignmentResult: null,
  };

  if (!dietPlan?.days?.length || dietPlan.days.length < 7) {
    traceStage(pipelineTrace, 'structure', 'failed');
    throw failProductionGate({
      stage: 'structure',
      message: 'Diet plan must contain 7 structured days',
      validation: buildValidationReport({}, mode),
      audit,
      details: { daysReceived: dietPlan?.days?.length || 0, required: 7 },
      mode,
    });
  }
  traceStage(pipelineTrace, 'structure', 'passed', { dayCount: dietPlan.days.length });

  // Stage: media
  let mediaRun = await runStageWithRecovery({
    stage: 'media',
    validateFn: async (c) => runMediaGate(c.diet, c.profile),
    ctx,
    pipelineTrace,
    repairAttempts,
    mode,
  });
  if (!mediaRun.pass) {
    throwStageFailure({
      stage: 'media',
      message: 'Media integrity validation failed after repair attempts',
      ctx: mediaRun.ctx,
      gateResult: mediaRun.gateResult,
      mode,
    });
  }
  ctx = mediaRun.ctx;

  // Stage: budget + country
  let budgetRun = await runStageWithRecovery({
    stage: 'budget_country',
    validateFn: async (c) => runBudgetCountryGate(c.diet, c.profile),
    ctx,
    pipelineTrace,
    repairAttempts,
    mode,
  });
  if (!budgetRun.pass) {
    throwStageFailure({
      stage: 'budget_country',
      message: 'Budget/country validation failed after repair attempts',
      ctx: budgetRun.ctx,
      gateResult: budgetRun.gateResult,
      mode,
    });
  }
  ctx = budgetRun.ctx;

  // Stage: media post-rebuild
  let mediaPostRun = await runStageWithRecovery({
    stage: 'media_post_rebuild',
    validateFn: async (c) => runMediaGate(c.diet, c.profile),
    ctx,
    pipelineTrace,
    repairAttempts,
    mode,
  });
  if (!mediaPostRun.pass) {
    throwStageFailure({
      stage: 'media_post_rebuild',
      message: 'Media integrity failed after budget/country repair',
      ctx: mediaPostRun.ctx,
      gateResult: mediaPostRun.gateResult,
      mode,
    });
  }
  ctx = mediaPostRun.ctx;

  // Workout media — no repair (zero tolerance)
  if (ctx.workoutPlan) {
    const workoutValidation = validateProductionWorkoutPlan(ctx.workoutPlan);
    if (!workoutValidation.pass) {
      traceStage(pipelineTrace, 'workout_media', 'failed');
      throw failProductionGate({
        stage: 'workout_media',
        message: 'Workout media validation failed',
        validation: buildValidationReport(
          { mediaIntegrity: true, budgetIntegrity: true, countryIntegrity: true },
          mode,
        ),
        audit: { ...audit, pipelineTrace },
        details: { workout: workoutValidation.issues },
        mode,
      });
    }
    traceStage(pipelineTrace, 'workout_media', 'passed');
  } else if (requireWorkout) {
    traceStage(pipelineTrace, 'workout_media', 'failed');
    throw failProductionGate({
      stage: 'workout_media',
      message: 'Workout plan required but not provided',
      audit: { ...audit, pipelineTrace },
      mode,
    });
  } else {
    traceStage(pipelineTrace, 'workout_media', 'passed', { skipped: true });
  }

  // Stage: alignment
  ctx.alignmentResult = assessWorkoutDietAlignment(ctx.diet, ctx.workoutPlan, ctx.profile);
  let alignmentPass = alignmentAcceptance(ctx.alignmentResult, mode);

  if (!alignmentPass && ctx.workoutPlan) {
    const alignRun = await runStageWithRecovery({
      stage: 'alignment',
      validateFn: async (c) => {
        const result = assessWorkoutDietAlignment(c.diet, c.workoutPlan, c.profile);
        c.alignmentResult = result;
        return { pass: alignmentAcceptance(result, mode), ...result };
      },
      ctx,
      pipelineTrace,
      repairAttempts,
      mode,
    });
    ctx = alignRun.ctx;
    alignmentPass = alignRun.pass;
  } else {
    traceStage(pipelineTrace, 'alignment', alignmentPass ? 'passed' : 'failed', {
      status: ctx.alignmentResult.status,
      score: ctx.alignmentResult.alignmentScore,
    });
  }

  if (!alignmentPass) {
    throwStageFailure({
      stage: 'alignment',
      message: 'Workout/diet alignment failed after repair attempts',
      ctx,
      gateResult: { violations: ctx.alignmentResult?.dayReports },
      mode,
    });
  }

  // Stage: schedule
  ctx.schedule = generateDailySchedule(ctx.diet, ctx.workoutPlan, ctx.profile);
  let scheduleRun = await runStageWithRecovery({
    stage: 'schedule',
    validateFn: async (c) => {
      const result = validateDailySchedule(c.schedule, c.profile);
      return { pass: result.pass, violations: result.violations, ...result };
    },
    ctx,
    pipelineTrace,
    repairAttempts,
    mode,
  });

  if (!scheduleRun.pass) {
    throwStageFailure({
      stage: 'schedule',
      message: 'Daily schedule validation failed after repair attempts',
      ctx: scheduleRun.ctx,
      gateResult: scheduleRun.gateResult,
      mode,
    });
  }
  ctx = scheduleRun.ctx;

  traceStage(pipelineTrace, 'analytics', 'passed');
  const analytics = computePlanAnalytics(ctx.diet, ctx.workoutPlan, ctx.profile, ctx.alignmentResult);

  const validation = buildValidationReport(
    {
      mediaIntegrity: true,
      budgetIntegrity: true,
      countryIntegrity: true,
      workoutDietAlignment: ctx.alignmentResult.workoutDietAlignment || mode === 'relaxed',
      scheduleIntegrity: true,
      alignmentScore: ctx.alignmentResult.alignmentScore,
      alignmentStatus: ctx.alignmentResult.status,
      productionReady: true,
    },
    mode,
  );
  validation.productionReady = computeProductionReady(validation, mode);

  traceStage(
    pipelineTrace,
    'final_gate',
    validation.productionReady ? 'passed' : 'failed',
    { productionReady: validation.productionReady },
  );

  if (!validation.productionReady) {
    throw failProductionGate({
      stage: 'final_gate',
      message: 'Final production gate check failed',
      validation,
      audit: { ...audit, pipelineTrace, repairAttempts },
      mode,
    });
  }

  audit.completedAt = new Date().toISOString();
  audit.productionReady = true;

  return {
    dietPlan: ctx.diet,
    workoutPlan: ctx.workoutPlan || null,
    dailySchedule: ctx.schedule,
    analytics,
    validation,
    audit: {
      ...audit,
      auditSummary: buildAuditSummary({ ...audit, productionReady: true }),
    },
  };
}

export async function enforceProductionDiet(dietPlan, profile, options = {}) {
  return assembleProductionPlan({ dietPlan, profile, requireWorkout: false, ...options });
}

export function formatProductionError(err) {
  const stage = err.stage || err.audit?.failedStage || 'final_gate';
  const explanation = explainFailure({
    stage,
    message: err.message,
    validation: err.validation || buildValidationReport(),
    audit: err.audit || {},
    details: err.details || {},
  });

  const audit = {
    mode: err.audit?.mode || 'strict',
    productionReady: false,
    pipelineTrace: err.audit?.pipelineTrace || [],
    repairAttempts: err.audit?.repairAttempts || [],
    failedStage: stage,
    auditSummary: explanation.auditSummary,
    startedAt: err.audit?.startedAt || null,
  };

  return {
    error: PLAN_VALIDATION_FAILED,
    friendlyMessage: explanation.friendlyMessage,
    technicalReason: explanation.technicalReason,
    failedStage: explanation.failedStage,
    fixSuggestion: explanation.fixSuggestion,
    validation: err.validation || buildValidationReport(),
    audit,
    details: err.details || {},
  };
}

export function formatProductionSuccess(bundle) {
  const base = emptyBundle();
  const dietPlan = bundle.dietPlan ?? base.dietPlan;
  return {
    dietPlan,
    /** Frontend legacy alias — diet-plan.tsx / input-metrics read `diet` */
    diet: dietPlan,
    source: dietPlan?.source || '',
    goal: dietPlan?.goal || null,
    calorieTarget:
      bundle.analytics?.calorieBalance?.calorieTarget ||
      dietPlan?.totalKcal ||
      null,
    cached: Boolean(dietPlan?.cached),
    workoutPlan: bundle.workoutPlan ?? null,
    dailySchedule: bundle.dailySchedule ?? base.dailySchedule,
    analytics: bundle.analytics ?? base.analytics,
    validation: bundle.validation ?? base.validation,
    audit: {
      mode: bundle.audit?.mode || 'strict',
      productionReady: true,
      pipelineTrace: bundle.audit?.pipelineTrace || [],
      repairAttempts: bundle.audit?.repairAttempts || [],
      auditSummary: bundle.audit?.auditSummary || buildAuditSummary(bundle.audit || {}),
      startedAt: bundle.audit?.startedAt || null,
      completedAt: bundle.audit?.completedAt || null,
    },
  };
}

export function resolveProductionMode(req) {
  return normalizeProductionMode(req.query?.mode || req.body?.mode || 'strict');
}
