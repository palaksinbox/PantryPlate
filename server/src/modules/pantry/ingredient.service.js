import { AppError } from '../../shared/app-error.js';
import { Ingredient } from './ingredient.model.js';
import { INGREDIENTS } from './pantry.ingredients.js';

const DUPLICATE_KEY = 11000;
const toPublicIngredient = ({ _id, name, unit }) => ({ key: `own-${_id}`, name, unit, isOwn: true });

/** The shared ingredients plus the user's own, sorted by name. */
export async function listIngredients(userId) {
  const own = await Ingredient.find({ userId }).lean();
  return [...INGREDIENTS, ...own.map(toPublicIngredient)].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getIngredientMap(userId) {
  return new Map((await listIngredients(userId)).map((ingredient) => [ingredient.key, ingredient]));
}

export function requireIngredient(ingredients, key) {
  const ingredient = ingredients.get(key);
  if (!ingredient) {
    const message = 'Choose an ingredient from the list.';
    throw new AppError(400, 'INVALID_INGREDIENT', message, { ingredientKey: message });
  }
  return ingredient;
}

export async function addIngredient(userId, { name, unit }) {
  const taken = () =>
    new AppError(409, 'INGREDIENT_EXISTS', `${name} is already in the list.`, { name: 'Already in the list.' });
  const nameLower = name.toLowerCase();
  if (INGREDIENTS.some((ingredient) => ingredient.name.toLowerCase() === nameLower)) throw taken();
  try {
    return toPublicIngredient(await Ingredient.create({ userId, name, nameLower, unit }));
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw taken();
    throw error;
  }
}
