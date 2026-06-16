/**
 * Production diet media QA — validates enriched weekly plans + simulated UI render.
 * Run: node scripts/validate-diet-production-media.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildCountryLibraryWeekDiet } from '../src/data/countryMealLibrary.js';
import { buildCountryWeekDiet } from '../src/services/countryFallbackTemplates.js';
import { buildDietProfile } from '../src/services/dietProfile.js';
import { enrichDietPlan } from '../src/services/mealEnrichmentService.js';
import {
  validateProductionDietPlan,
  aggregateValidationResults,
} from '../src/services/dietProductionMediaValidator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPORT_PATH = path.join(__dirname, '..', 'reports', 'diet-production-media-report.json');

const COUNTRIES = [
  { code: 'PK', name: 'Pakistan' },
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'USA' },
  { code: 'GB', name: 'UK' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'BE', name: 'Belgium' },
];
const BUDGETS = ['low', 'medium', 'high'];

function buildDiet(country, budget) {
  const profile = buildDietProfile({
    age: 30,
    gender: 'Male',
    height: 175,
    weight: 75,
    goal: 'maintain',
    countryCode: country.code,
    countryName: country.name,
    dietBudget: budget,
    activityLevel: 'moderate',
  });
  return buildCountryLibraryWeekDiet(profile) || buildCountryWeekDiet(profile);
}

async function main() {
  const scenarioResults = [];

  for (const country of COUNTRIES) {
    for (const budget of BUDGETS) {
      const raw = buildDiet(country, budget);
      if (!raw?.days?.length) continue;

      const profile = buildDietProfile({
        age: 30,
        gender: 'Male',
        height: 175,
        weight: 75,
        goal: 'maintain',
        countryCode: country.code,
        countryName: country.name,
        dietBudget: budget,
      });

      const diet = await enrichDietPlan(raw, profile);
      const result = validateProductionDietPlan(diet, profile);
      scenarioResults.push(result);
    }
  }

  const aggregate = aggregateValidationResults(scenarioResults);
  const uiSamples = scenarioResults
    .flatMap((r) => r.meals)
    .slice(0, 12)
    .map((m) => ({
      food: m.food,
      ui: m.ui,
      pass: m.pass,
    }));

  const report = {
    generatedAt: new Date().toISOString(),
    productionReady: aggregate.pass,
    pipeline: [
      'backend: constrainDietToVerifiedLibrary → enrichDietPlan (verified-library only v12)',
      'api: POST /api/diet/generate → full diet JSON',
      'storage: users.aiDiet + diets collection (unchanged blob)',
      'frontend: UserContext.aiDiet → diet-plan.tsx → MealDishCard / RecipeModal',
      'ui render: simulateFrontendMealRender() mirrors mealMediaHelpers.ts v12',
    ],
    ...aggregate,
    uiSamples,
    duplicateMediaDetails: scenarioResults.flatMap((r) =>
      (r.duplicateMedia || []).map((d) => ({ countryCode: r.countryCode, budget: r.budget, ...d })),
    ),
    failedMeals: scenarioResults.flatMap((r) =>
      (r.failedMeals || []).map((f) => ({ countryCode: r.countryCode, budget: r.budget, ...f })),
    ),
  };

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log('\n=== Diet Production Media QA ===');
  console.log(`Production ready: ${aggregate.pass ? 'YES' : 'NO'}`);
  console.log(`Total meals: ${aggregate.totalMeals}`);
  console.log(`Meals with correct image (UI): ${aggregate.mealsWithCorrectImage}`);
  console.log(`Meals with correct video (UI): ${aggregate.mealsWithCorrectVideo}`);
  console.log(`Meals with exact media match: ${aggregate.mealsWithExactMediaMatch}`);
  console.log(`Duplicate-media groups: ${aggregate.duplicateMediaCount}`);
  console.log(`Missing-media count: ${aggregate.missingMediaCount}`);
  console.log(`Report: ${REPORT_PATH}`);

  if (!aggregate.pass) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
