import type { UserProfile } from '../context/UserContext';

/** Full metrics payload sent to POST /api/diet/generate (matches input-metrics screen) */
export function profileToDietPayload(profile: UserProfile) {
  return {
    name: profile.name,
    age: profile.age,
    gender: profile.gender,
    height: profile.height,
    weight: profile.weight,
    targetWeight: profile.targetWeight,
    bmi: profile.bmi,
    bmiLevel: profile.bmiLevel,
    goal: profile.goal,
    hypertension: profile.hypertension,
    diabetes: profile.diabetes,
    activityLevel: profile.activityLevel,
    fitnessTypePreference: profile.fitnessTypePreference,
    countryCode: profile.countryCode,
    country: profile.countryName,
    countryName: profile.countryName,
    dietBudget: profile.dietBudget,
  };
}

/** Mirrors backend dietCacheKey — used to detect stale cached plans on the client. */
export function dietCacheKeyFromProfile(
  profile: UserProfile | Record<string, unknown>,
  userId = 'guest',
) {
  const p = profile as Record<string, unknown>;
  const uid = userId || 'guest';
  const country = p.countryCode || p.country || 'PK';
  const hyper = p.hypertension === 'Yes' ? 'Y' : 'N';
  const diab = p.diabetes === 'Yes' ? 'Y' : 'N';
  const target = p.targetWeight ?? p.weight ?? '';
  const fitness = p.fitnessTypePreference || 'auto';
  const budget = p.dietBudget || 'medium';
  return `${uid}-${country}-${p.goal}-${p.age}-${p.weight}-${p.height}-${p.gender}-${p.activityLevel || 'moderate'}-t${target}-h${hyper}-d${diab}-f${fitness}-b${budget}`;
}
