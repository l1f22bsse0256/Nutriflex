/**
 * Smoke test production plan assembly on country-library diets (all 7×3 scenarios).
 * Usage: node scripts/validate-production-plan.js
 */
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { enrichDietPlan } from '../src/services/mealEnrichmentService.js';
import { assembleProductionPlan } from '../src/services/planProductionService.js';
import { buildDietProfile } from '../src/services/dietProfile.js';

const COUNTRIES = [
  { code: 'PK', name: 'Pakistan' },
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'BE', name: 'Belgium' },
];
const BUDGETS = ['low', 'medium', 'high'];

const baseProfile = {
  age: 28,
  height: 175,
  weight: 72,
  gender: 'Male',
  goal: 'lose',
  activityLevel: 'moderate',
  targetWeight: 68,
};

let passed = 0;
let failed = 0;

for (const country of COUNTRIES) {
  for (const budget of BUDGETS) {
    const p = {
      ...baseProfile,
      countryCode: country.code,
      countryName: country.name,
      dietBudget: budget,
    };
    const profile = buildDietProfile(p);
    const raw = buildCountryLibraryWeekDiet(profile);
    if (!raw) {
      console.warn(`SKIP ${country.code}/${budget} — no library week`);
      continue;
    }
    const enriched = await enrichDietPlan(raw, profile);
    try {
      const bundle = await assembleProductionPlan({ dietPlan: enriched, profile, mode: 'strict' });
      const v = bundle.validation;
      if (v.productionReady && v.mediaIntegrity && v.budgetIntegrity && v.countryIntegrity) {
        passed += 1;
        console.log(
          `OK ${country.code}/${budget} alignmentScore=${v.alignmentScore} goalScore=${bundle.analytics.goalAlignmentScore}`,
        );
      } else {
        failed += 1;
        console.error(`FAIL ${country.code}/${budget}`, v);
      }
    } catch (e) {
      failed += 1;
      console.error(`FAIL ${country.code}/${budget}`, e.message, e.validation || e.audit?.failedStage);
    }
  }
}

console.log(`\nProduction plan validation: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
