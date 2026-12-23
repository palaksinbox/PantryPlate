import { matchRecipe, summariseStock } from '../../domain/matching.js';
import { toStoredQuantity } from '../../domain/quantities.js';
import { AppError } from '../../shared/app-error.js';
import { isObjectId } from '../../shared/ids.js';
import { getIngredientMap, requireIngredient } from '../pantry/ingredient.service.js';
import { listEntries } from '../pantry/pantry.service.js';
import { isRecipePlanned } from '../planner/planned-recipes.js';
import { Recipe } from './recipe.model.js';

const notFound = () => new AppError(404, 'NOT_FOUND', 'Recipe not found.');
const visibleTo = (userId) => ({ ownerId: { $in: [null, userId] } });
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toPublicRecipe = (recipe, ingredients, stock) => ({
  id: recipe._id.toString(),
  isOwn: recipe.ownerId !== null,
  name: recipe.name,
  description: recipe.description,
  servings: recipe.servings,
  minutes: recipe.minutes,
  steps: recipe.steps,
  ingredients: recipe.ingredients.map(({ ingredientKey, quantity }) => {
    const { name, unit } = ingredients.get(ingredientKey);
    const have = stock.available.get(ingredientKey) ?? 0;
    return { ingredientKey, name, unit, quantity, have, missing: Math.max(0, quantity - have) };
  }),
  match: matchRecipe(recipe, stock),
});

/** Every recipe the user can see, best match with their pantry first. */
export async function listRecipes(userId, search = '') {
  const filter = visibleTo(userId);
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };
  const [recipes, ingredients, entries] = await Promise.all([
    Recipe.find(filter).lean(),
    getIngredientMap(userId),
    listEntries(userId),
  ]);
  const stock = summariseStock(entries);
  return recipes
    .map((recipe) => toPublicRecipe(recipe, ingredients, stock))
    .sort((a, b) => b.match.score - a.match.score || a.name.localeCompare(b.name));
}

export async function getVisibleRecipe(userId, recipeId) {
  const recipe = isObjectId(recipeId) && (await Recipe.findOne({ _id: recipeId, ...visibleTo(userId) }).lean());
  if (!recipe) throw notFound();
  return recipe;
}

export const findRecipes = (userId, ids) => Recipe.find({ _id: { $in: ids }, ...visibleTo(userId) }).lean();

async function withStoredQuantities(userId, input) {
  const ingredients = await getIngredientMap(userId);
  return {
    ...input,
    ingredients: input.ingredients.map(({ ingredientKey, quantity }) => {
      const ingredient = requireIngredient(ingredients, ingredientKey);
      return { ingredientKey, quantity: toStoredQuantity(ingredient, quantity, ingredient.unit) };
    }),
  };
}

export async function createRecipe(userId, input) {
  const recipe = await Recipe.create({ ...(await withStoredQuantities(userId, input)), ownerId: userId });
  return { id: recipe.id };
}

export async function updateRecipe(userId, recipeId, input) {
  if (!isObjectId(recipeId)) throw notFound();
  const changes = await withStoredQuantities(userId, input);
  const result = await Recipe.updateOne({ _id: recipeId, ownerId: userId }, { $set: changes });
  if (!result.matchedCount) throw notFound();
  return { id: recipeId };
}

export async function deleteRecipe(userId, recipeId) {
  if (!isObjectId(recipeId) || !(await Recipe.exists({ _id: recipeId, ownerId: userId }))) throw notFound();
  if (await isRecipePlanned(userId, recipeId)) {
    throw new AppError(409, 'RECIPE_IN_PLAN', 'This recipe is in your meal plan. Remove it from the plan first.');
  }
  await Recipe.deleteOne({ _id: recipeId, ownerId: userId });
}
