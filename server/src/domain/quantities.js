import { AppError } from '../shared/app-error.js';

const FACTORS = {
  g: { g: 1, kg: 1000 },
  ml: { ml: 1, l: 1000 },
  piece: { piece: 1 },
};
const invalid = (message) => new AppError(400, 'INVALID_QUANTITY', message, { quantity: message });

/** Turns user input into the ingredient's own unit: whole g or ml, and whole or half pieces. */
export function toStoredQuantity(ingredient, quantity, unit) {
  const factor = FACTORS[ingredient.unit][unit];
  if (!factor) {
    const allowed = Object.keys(FACTORS[ingredient.unit]).join(' or ');
    throw new AppError(400, 'INVALID_UNIT', `Use ${allowed} for ${ingredient.name}.`);
  }
  if (ingredient.unit === 'piece') {
    // Half an onion is a real amount. Rounding it would record stock the user does not have.
    if (!Number.isInteger(quantity * 2)) throw invalid('Count pieces in whole or half numbers, such as 1 or 1.5.');
    return quantity;
  }
  const stored = Math.round(quantity * factor);
  if (stored <= 0) throw invalid(`Quantity must be at least 1 ${ingredient.unit}.`);
  return stored;
}

/** Rounds up after scaling, so a plan never asks for too little. */
export function roundUp(quantity, unit) {
  const steps = unit === 'piece' ? 2 : 1;
  return Math.ceil(quantity * steps - 1e-9) / steps; // the tiny amount absorbs decimal error
}
