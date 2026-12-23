import { missingItems, totalNeeds } from '../../domain/meals.js';
import { summariseStock } from '../../domain/matching.js';
import { AppError } from '../../shared/app-error.js';
import { getIngredientMap } from '../pantry/ingredient.service.js';
import { isMonday } from '../pantry/pantry.dates.js';
import { listEntries, takeStock } from '../pantry/pantry.service.js';
import { findRecipes, getVisibleRecipe } from '../recipes/recipe.service.js';
import { MealPlan } from './meal-plan.model.js';

export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];
const DUPLICATE_KEY = 11000;

const alreadyCooked = () => new AppError(409, 'ALREADY_COOKED', 'This meal is already cooked.');
const notFound = () => new AppError(404, 'NOT_FOUND', 'There is no meal in this slot.');

export function requireWeek(weekStart) {
  if (!isMonday(weekStart)) throw new AppError(400, 'INVALID_WEEK', 'The week must start on a Monday (YYYY-MM-DD).');
  return weekStart;
}

function slotPath(day, slot) {
  if (!/^[0-6]$/.test(day) || !SLOTS.includes(slot)) throw new AppError(404, 'NOT_FOUND', 'No such meal slot.');
  return `meals.${day}-${slot}`;
}

export async function getPlan(userId, weekStart) {
  const plan = await MealPlan.findOne({ userId, weekStart: requireWeek(weekStart) }).lean();
  const meals = Object.entries(plan?.meals ?? {}).map(([key, meal]) => {
    const [day, slot] = key.split('-');
    return {
      day: Number(day),
      slot,
      recipeId: meal.recipeId.toString(),
      recipeName: meal.recipeName,
      servings: meal.servings,
      cooked: Boolean(meal.cookedAt),
    };
  });
  return { weekStart, meals };
}

/** Puts a meal in a slot, replacing an uncooked one. */
export async function setMeal(userId, weekStart, day, slot, { recipeId, servings }) {
  const path = slotPath(day, slot);
  const recipe = await getVisibleRecipe(userId, recipeId);
  const filter = { userId, weekStart: requireWeek(weekStart), [`${path}.cookedAt`]: null };
  const change = { $set: { [path]: { recipeId: recipe._id, recipeName: recipe.name, servings, cookedAt: null } } };
  try {
    await MealPlan.updateOne(filter, change, { upsert: true });
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    // The plan exists: either another request just created it, or this meal is already cooked.
    const result = await MealPlan.updateOne(filter, change);
    if (!result.matchedCount) throw alreadyCooked();
  }
  return getPlan(userId, weekStart);
}

export async function removeMeal(userId, weekStart, day, slot) {
  await MealPlan.updateOne({ userId, weekStart: requireWeek(weekStart) }, { $unset: { [slotPath(day, slot)]: 1 } });
  return getPlan(userId, weekStart);
}

/** Uncooked meals together with their recipes. */
export async function getUncookedMeals(userId, weekStart) {
  const meals = (await getPlan(userId, weekStart)).meals.filter((meal) => !meal.cooked);
  const recipes = await findRecipes(userId, meals.map((meal) => meal.recipeId));
  const byId = new Map(recipes.map((recipe) => [recipe._id.toString(), recipe]));
  return meals.map(({ recipeId, servings }) => ({ recipe: byId.get(recipeId), servings })).filter((meal) => meal.recipe);
}

export async function cookMeal(userId, weekStart, day, slot) {
  const path = slotPath(day, slot);
  const meal = (await getPlan(userId, weekStart)).meals.find((item) => item.day === Number(day) && item.slot === slot);
  if (!meal) throw notFound();
  if (meal.cooked) throw alreadyCooked();

  const [recipe, ingredients, entries] = await Promise.all([
    getVisibleRecipe(userId, meal.recipeId),
    getIngredientMap(userId),
    listEntries(userId),
  ]);
  const needs = totalNeeds([{ recipe, servings: meal.servings }], (key) => ingredients.get(key).unit);
  const missing = missingItems(needs, summariseStock(entries).available);
  if (missing.length) {
    const list = missing
      .map(({ ingredientKey, quantity }) => {
        const { name, unit } = ingredients.get(ingredientKey);
        return `${name} (${quantity} ${unit})`;
      })
      .join(', ');
    throw new AppError(409, 'NOT_ENOUGH_STOCK', `You still need: ${list}.`);
  }

  // Claim the meal first. A second click finds it already cooked and takes nothing.
  const filter = { userId, weekStart, [`${path}.recipeId`]: recipe._id, [`${path}.servings`]: meal.servings };
  const claimed = await MealPlan.updateOne(
    { ...filter, [`${path}.cookedAt`]: null },
    { $set: { [`${path}.cookedAt`]: new Date() } },
  );
  if (!claimed.modifiedCount) throw alreadyCooked();

  if (!(await takeStock(userId, needs))) {
    await MealPlan.updateOne(filter, { $set: { [`${path}.cookedAt`]: null } });
    throw new AppError(409, 'STOCK_CHANGED', 'Your pantry just changed. Please try again.');
  }
  return getPlan(userId, weekStart);
}
