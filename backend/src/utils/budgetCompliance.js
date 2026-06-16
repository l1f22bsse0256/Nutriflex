/**
 * Post-generation budget compliance checks for enriched diet meals.
 * Does not alter AI prompts — flags dishes that violate budget tiers.
 */

const LOW_FORBIDDEN = [
  { re: /\b(steak|sirloin|filet mignon|ribeye|t-bone|porterhouse|wagyu|prime rib)\b/i, reason: 'premium red meat' },
  { re: /\b(lobster|langoustine|caviar|truffle|oyster|scallop)\b/i, reason: 'luxury seafood or ingredient' },
  { re: /\b(salmon|smoked salmon|sashimi)\b/i, reason: 'premium fish on low budget' },
  { re: /\b(crab legs|king crab|seafood platter)\b/i, reason: 'premium seafood platter' },
  { re: /\b(champagne|truffle oil|foie gras)\b/i, reason: 'luxury ingredient' },
  { re: /\b(côte de boeuf|cote de boeuf|beef wellington)\b/i, reason: 'luxury beef dish' },
  { re: /\b(mixed grill platter|lamb chops|mutton karahi|beef nihari)\b/i, reason: 'expensive meat-heavy dish' },
];

const MEDIUM_FORBIDDEN = [
  { re: /\b(caviar|truffle|foie gras|wagyu|champagne)\b/i, reason: 'ultra-premium ingredient on medium budget' },
  { re: /\b(lobster|côte de boeuf|cote de boeuf)\b/i, reason: 'luxury dish on medium budget' },
];

function tierRules(budget) {
  const b = String(budget || 'medium').toLowerCase();
  if (b === 'low') return LOW_FORBIDDEN;
  if (b === 'medium') return MEDIUM_FORBIDDEN;
  return [];
}

export function auditMealBudgetCompliance(mealName, country, budget) {
  const name = String(mealName || '').trim();
  const rules = tierRules(budget);
  for (const { re, reason } of rules) {
    if (re.test(name)) {
      return {
        country: country || '',
        budget: budget || 'medium',
        meal: name,
        compliant: false,
        reason,
      };
    }
  }
  return {
    country: country || '',
    budget: budget || 'medium',
    meal: name,
    compliant: true,
    reason: '',
  };
}

export function auditDietBudgetCompliance(diet, countryName, budget) {
  const rows = [];
  for (const day of diet?.days || []) {
    for (const meal of day.meals || []) {
      for (const item of meal.items || []) {
        rows.push(auditMealBudgetCompliance(item.food, countryName, budget));
      }
    }
  }
  return rows;
}
