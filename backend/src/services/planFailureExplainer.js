/**
 * Explainable failure engine — human-readable 422 payloads.
 */

const STAGE_COPY = {
  structure: {
    friendlyMessage: 'Your plan could not be built because the weekly structure is incomplete.',
    fixSuggestion: 'Regenerate the plan and ensure all 7 days are included.',
  },
  media: {
    friendlyMessage: 'Some meals could not be matched to verified library media for your profile.',
    fixSuggestion: 'Try refreshing the plan or switching to a supported country and budget tier.',
  },
  media_post_rebuild: {
    friendlyMessage: 'Meal media became invalid after a budget or country correction.',
    fixSuggestion: 'Regenerate with a supported country (PK, IN, US, GB, CA, AU, BE) and budget tier.',
  },
  budget: {
    friendlyMessage: 'Some meals could not match verified library for your selected budget.',
    fixSuggestion: 'Adjust diet budget to low, medium, or high and regenerate.',
  },
  country: {
    friendlyMessage: 'Some meals are not available for your selected country.',
    fixSuggestion: 'Select a supported country and regenerate the plan.',
  },
  budget_country: {
    friendlyMessage: 'Some meals could not match verified library for your country and budget.',
    fixSuggestion: 'Verify country and budget settings, then regenerate.',
  },
  workout_media: {
    friendlyMessage: 'Workout exercise media could not be verified for production display.',
    fixSuggestion: 'Regenerate the workout plan or warm the exercise media cache.',
  },
  alignment: {
    friendlyMessage: 'Workout intensity does not match nutrition support level.',
    fixSuggestion: 'Adjust goal, calorie target, or workout schedule timing and try again.',
  },
  schedule: {
    friendlyMessage: 'Daily schedule violates recovery timing rules.',
    fixSuggestion: 'Update wake time, sleep time, or workout preference in your profile.',
  },
  final_gate: {
    friendlyMessage: 'The plan did not pass final production validation.',
    fixSuggestion: 'Review profile settings and regenerate the plan.',
  },
};

export function explainFailure({ stage, message, validation = {}, audit = {}, details = {} }) {
  const copy = STAGE_COPY[stage] || STAGE_COPY.final_gate;
  const repairAttempts = audit.repairAttempts || [];
  const lastRepair = repairAttempts[repairAttempts.length - 1];

  let technicalReason = message || 'Plan failed production validation';
  if (stage === 'media' && details.uniqueness?.length) {
    technicalReason = `Media uniqueness violation: ${details.uniqueness.length} conflict(s)`;
  } else if (stage === 'alignment' && validation.alignmentStatus) {
    technicalReason = `Alignment status: ${validation.alignmentStatus} (score ${validation.alignmentScore ?? 0})`;
  } else if (stage === 'schedule' && details.schedule?.length) {
    technicalReason = `Schedule violations: ${details.schedule.length}`;
  }

  const auditSummary = {
    failedStage: stage,
    mode: audit.mode || 'strict',
    repairAttempts: repairAttempts.length,
    lastRepairAction: lastRepair?.action || null,
    pipelineTrace: audit.pipelineTrace || [],
    productionReady: false,
  };

  return {
    friendlyMessage: copy.friendlyMessage,
    technicalReason,
    failedStage: stage,
    fixSuggestion: copy.fixSuggestion,
    auditSummary,
  };
}

export function buildAuditSummary(audit) {
  return {
    mode: audit.mode || 'strict',
    productionReady: audit.productionReady ?? false,
    repairAttempts: (audit.repairAttempts || []).length,
    pipelineTrace: audit.pipelineTrace || [],
    completedAt: audit.completedAt || null,
    failedStage: audit.failedStage || null,
  };
}
