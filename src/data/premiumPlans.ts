export type PlanTier = 'free' | 'premium';

export type PremiumFeatureId =
  | 'bmi_calculator'
  | 'bmr_calculator'
  | 'tdee_calculator'
  | 'calorie_targets'
  | 'macro_calculations'
  | 'water_intake_recommendations'
  | 'basic_ai_meal_plans'
  | 'basic_ai_workout_plans'
  | 'weight_tracking'
  | 'water_tracking'
  | 'progress_history'
  | 'dashboard_analytics'
  | 'goal_setting'
  | 'workout_completion_tracking'
  | 'limited_chat'
  | 'unlimited_chat'
  | 'country_meals'
  | 'allergy_meals'
  | 'budget_meals'
  | 'advanced_ai_diet'
  | 'advanced_workout'
  | 'integrated_plans'
  | 'detailed_analytics'
  | 'goal_predictions'
  | 'weight_trend_analytics'
  | 'bmi_trend_analytics'
  | 'calorie_adherence'
  | 'workout_consistency'
  | 'pdf_reports'
  | 'priority_ai'
  | 'premium_badge';

export const FREE_FEATURES: { id: PremiumFeatureId; label: string }[] = [
  { id: 'bmi_calculator', label: 'BMI Calculator' },
  { id: 'bmr_calculator', label: 'BMR Calculator' },
  { id: 'tdee_calculator', label: 'TDEE Calculator' },
  { id: 'calorie_targets', label: 'Calorie Targets' },
  { id: 'macro_calculations', label: 'Macro Calculations' },
  { id: 'water_intake_recommendations', label: 'Water Intake Recommendations' },
  { id: 'basic_ai_meal_plans', label: 'Basic Meal Plans' },
  { id: 'basic_ai_workout_plans', label: 'Basic Workout Plans' },
  { id: 'weight_tracking', label: 'Weight Tracking' },
  { id: 'water_tracking', label: 'Water Tracking' },
  { id: 'progress_history', label: 'Progress History' },
  { id: 'dashboard_analytics', label: 'Dashboard Analytics' },
  { id: 'goal_setting', label: 'Goal Setting' },
  { id: 'workout_completion_tracking', label: 'Workout Completion Tracking' },
  { id: 'limited_chat', label: '5 Coach Messages Per Day' },
];

export const PREMIUM_FEATURES: { id: PremiumFeatureId; label: string }[] = [
  { id: 'unlimited_chat', label: 'Unlimited Fitness Coach' },
  { id: 'country_meals', label: 'Personalized Country-Based Meal Plans' },
  { id: 'allergy_meals', label: 'Allergy-Aware Meal Plans' },
  { id: 'budget_meals', label: 'Budget-Based Meal Plans' },
  { id: 'advanced_ai_diet', label: 'Weekly Meal Regeneration' },
  { id: 'advanced_workout', label: 'Adaptive Workout Recommendations' },
  { id: 'integrated_plans', label: 'Workout + Diet Integrated Plans' },
  { id: 'detailed_analytics', label: 'Advanced Analytics' },
  { id: 'goal_predictions', label: 'Goal Achievement Predictions' },
  { id: 'weight_trend_analytics', label: 'Weight Trend Analytics' },
  { id: 'bmi_trend_analytics', label: 'BMI Trend Analytics' },
  { id: 'calorie_adherence', label: 'Calorie Adherence Insights' },
  { id: 'workout_consistency', label: 'Workout Consistency Insights' },
  { id: 'pdf_reports', label: 'PDF Progress Reports' },
  { id: 'priority_ai', label: 'Priority Processing' },
  { id: 'premium_badge', label: 'Premium Badge' },
];

export const PREMIUM_ONLY_FEATURES = new Set<PremiumFeatureId>(PREMIUM_FEATURES.map((f) => f.id));

export const FREE_CHAT_DAILY_LIMIT = 5;

export const PREMIUM_MONTHLY_PRICE = 9.99;
export const PREMIUM_CURRENCY = 'USD';

export function hasPremiumAccess(isPremium: boolean, featureId: PremiumFeatureId): boolean {
  if (!PREMIUM_ONLY_FEATURES.has(featureId)) return true;
  return isPremium;
}
