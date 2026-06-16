/**
 * Production gate helpers — validation report + mode-aware readiness.
 */
export const PLAN_VALIDATION_FAILED = 'PLAN_VALIDATION_FAILED';

export const PIPELINE_STAGES = [
  'structure',
  'media',
  'budget_country',
  'media_post_rebuild',
  'workout_media',
  'alignment',
  'schedule',
  'analytics',
  'final_gate',
];

export function normalizeProductionMode(mode) {
  const m = String(mode || 'strict').toLowerCase();
  return m === 'relaxed' ? 'relaxed' : 'strict';
}

export function buildValidationReport(partial = {}, mode = 'strict') {
  const report = {
    mediaIntegrity: false,
    budgetIntegrity: false,
    countryIntegrity: false,
    workoutDietAlignment: false,
    scheduleIntegrity: false,
    alignmentScore: 0,
    alignmentStatus: 'invalid',
    productionReady: false,
    mode: normalizeProductionMode(mode),
  };
  for (const [key, value] of Object.entries(partial)) {
    if (value !== undefined) report[key] = value;
  }
  return report;
}

/**
 * Strict: optimal alignment required.
 * Relaxed: suboptimal allowed; invalid still fails. Media always required.
 */
export function computeProductionReady(validation, mode = 'strict') {
  const m = normalizeProductionMode(mode);
  const core =
    validation.mediaIntegrity &&
    validation.budgetIntegrity &&
    validation.countryIntegrity &&
    validation.scheduleIntegrity;

  if (!core) return false;

  if (validation.alignmentStatus === 'invalid') return false;

  if (m === 'relaxed') {
    return validation.alignmentStatus === 'optimal' || validation.alignmentStatus === 'suboptimal';
  }

  return (
    validation.workoutDietAlignment &&
    validation.alignmentStatus === 'optimal' &&
    validation.productionReady !== false
  );
}

export function failProductionGate({
  stage,
  message = 'Plan failed production validation',
  validation = {},
  audit = {},
  details = {},
  mode = 'strict',
}) {
  const report = buildValidationReport({ ...validation, productionReady: false }, mode);
  const err = new Error(message);
  err.code = PLAN_VALIDATION_FAILED;
  err.stage = stage;
  err.validation = report;
  err.audit = {
    failedStage: stage,
    mode: normalizeProductionMode(mode),
    pipeline: PIPELINE_STAGES,
    productionReady: false,
    pipelineTrace: audit.pipelineTrace || [],
    repairAttempts: audit.repairAttempts || [],
    ...audit,
  };
  err.details = details;
  return err;
}

export function traceStage(pipelineTrace, stage, status, extra = {}) {
  pipelineTrace.push({
    stage,
    status,
    at: new Date().toISOString(),
    ...extra,
  });
}
