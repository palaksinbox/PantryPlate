const AVAILABILITY_WEIGHT = 0.6;
const EXPIRY_WEIGHT = 0.4;

/** Adds up stock per ingredient. Expired food never counts, because it should not be cooked. */
export function summariseStock(entries) {
  const available = new Map();
  const expiring = new Set();
  for (const { ingredientKey, quantity, expiryStatus } of entries) {
    if (expiryStatus === 'expired') continue;
    available.set(ingredientKey, (available.get(ingredientKey) ?? 0) + quantity);
    if (expiryStatus === 'expiring-soon') expiring.add(ingredientKey);
  }
  return { available, expiring };
}

/**
 * score = 0.6 * M + 0.4 * E
 * M: share of the recipe's ingredients we have enough of.
 * E: share of our soon-to-expire ingredients that the recipe uses.
 */
export function matchRecipe(recipe, { available, expiring }) {
  const total = recipe.ingredients.length;
  const enough = recipe.ingredients.filter((item) => (available.get(item.ingredientKey) ?? 0) >= item.quantity);
  const used = recipe.ingredients.filter((item) => expiring.has(item.ingredientKey));
  const availability = (enough.length / total) * 100;
  const expiry = expiring.size ? (used.length / expiring.size) * 100 : 0;
  return {
    score: Math.round(AVAILABILITY_WEIGHT * availability + EXPIRY_WEIGHT * expiry),
    availability: Math.round(availability),
    available: enough.length,
    total,
    usesExpiring: used.map((item) => item.ingredientKey),
  };
}
