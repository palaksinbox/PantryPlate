import { roundUp } from './quantities.js';

/** Total needed across meals, scaled to the planned servings. Rounds once, after adding everything up. */
export function totalNeeds(meals, unitOf) {
  const needs = new Map();
  for (const { recipe, servings } of meals) {
    for (const { ingredientKey, quantity } of recipe.ingredients) {
      const scaled = (quantity * servings) / recipe.servings;
      needs.set(ingredientKey, (needs.get(ingredientKey) ?? 0) + scaled);
    }
  }
  return new Map([...needs].map(([key, quantity]) => [key, roundUp(quantity, unitOf(key))]));
}

/** What to buy: max(0, needed - available). */
export function missingItems(needs, available) {
  return [...needs]
    .map(([ingredientKey, needed]) => ({
      ingredientKey,
      quantity: Math.max(0, needed - (available.get(ingredientKey) ?? 0)),
    }))
    .filter((item) => item.quantity > 0);
}

/** Decides which entries to use, earliest expiry first. Expired food is skipped. */
export function chooseStock(needs, entries) {
  const usable = entries
    .filter((entry) => entry.expiryStatus !== 'expired')
    .sort((a, b) => (a.expiryDate ?? '9999').localeCompare(b.expiryDate ?? '9999'));
  const uses = [];
  for (const [ingredientKey, needed] of needs) {
    let left = needed;
    for (const entry of usable) {
      if (left <= 0) break;
      if (entry.ingredientKey !== ingredientKey) continue;
      const quantity = Math.min(left, entry.quantity);
      uses.push({ id: entry.id, quantity });
      left -= quantity;
    }
  }
  return uses;
}
