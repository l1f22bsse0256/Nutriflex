import {
  calculateBMI,
  calculateBMR,
  calculateTDEE,
  getCalorieTarget,
  getBMILevel,
} from './healthCalculator.js';
import { getCuisineForCountry } from '../data/countryCuisine.js';
import isoCountries from '../data/isoCountries.json' with { type: 'json' };

/** Build live diet inputs from saved profile (not stale plan.health) */
export function buildDietProfile(p) {
  const heightCm = Number(p.height);
  const weightKg = Number(p.weight);
  const age = Number(p.age);
  const sex = p.gender === 'Female' ? 'Female' : 'Male';
  const goal = p.goal || 'maintain';
  const activityLevel = p.activityLevel || 'moderate';
  const bmi = Number(p.bmi) || calculateBMI(weightKg, heightCm);
  const bmr = calculateBMR({ sex, weightKg, heightCm, age });
  const tdee = calculateTDEE(bmr, activityLevel);
  const calorieTarget = getCalorieTarget(tdee, goal);

  const targetWeightKg = Number(p.targetWeight) || weightKg;
  const raw = (p.countryCode || p.country || 'PK').toString().trim();
  const countryCode = raw.length === 2 ? raw.toUpperCase() : '';
  const countryName =
    p.countryName ||
    isoCountries[countryCode || raw.toUpperCase()] ||
    (raw.length > 2 ? raw : null) ||
    'Pakistan';

  return {
    name: p.name || 'User',
    sex,
    age,
    weightKg,
    heightCm,
    targetWeightKg,
    bmi,
    bmiLevel: getBMILevel(bmi),
    activityLevel,
    fitnessTypePreference: p.fitnessTypePreference || 'auto',
    fitnessGoal: goal,
    fitnessGoalLabel:
      goal === 'lose' ? 'weight loss' : goal === 'gain' ? 'muscle gain' : 'maintain weight',
    hypertension: p.hypertension || 'No',
    diabetes: p.diabetes || 'No',
    calorieTarget,
    bmr,
    tdee,
    countryCode: countryCode || 'PK',
    countryName: countryName || 'Pakistan',
    cuisineGuide: getCuisineForCountry(p.countryCode || countryName || 'PK'),
    dietBudget: p.dietBudget || 'medium',
  };
}

export function hasRequiredMetrics(p) {
  if (!p) return false;
  const age = Number(p.age);
  const height = Number(p.height);
  const weight = Number(p.weight);
  return Boolean(p.gender && p.goal && (p.countryCode || p.country || p.countryName) && age > 0 && height > 0 && weight > 0);
}

export function dietCacheKey(userId, p) {
  const uid = userId || 'guest';
  const country = p.countryCode || p.country || 'PK';
  const hyper = p.hypertension === 'Yes' ? 'Y' : 'N';
  const diab = p.diabetes === 'Yes' ? 'Y' : 'N';
  const target = p.targetWeight ?? p.weight ?? '';
  const fitness = p.fitnessTypePreference || 'auto';
  const budget = p.dietBudget || 'medium';
  return `${uid}-${country}-${p.goal}-${p.age}-${p.weight}-${p.height}-${p.gender}-${p.activityLevel || 'moderate'}-t${target}-h${hyper}-d${diab}-f${fitness}-b${budget}`;
}
