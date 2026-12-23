import mongoose from 'mongoose';
import { missingItems, totalNeeds } from '../../domain/meals.js';
import { summariseStock } from '../../domain/matching.js';
import { AppError } from '../../shared/app-error.js';
import { isObjectId } from '../../shared/ids.js';
import { getIngredientMap } from '../pantry/ingredient.service.js';
import { addStock, listEntries } from '../pantry/pantry.service.js';
import { getUncookedMeals, requireWeek } from '../planner/planner.service.js';
import { ShoppingList } from './shopping-list.model.js';

export async function getList(userId, weekStart) {
  const [list, ingredients] = await Promise.all([
    ShoppingList.findOne({ userId, weekStart: requireWeek(weekStart) }).lean(),
    getIngredientMap(userId),
  ]);
  if (!list) return null;
  return {
    weekStart,
    items: list.items.map(({ _id, ingredientKey, quantity, purchased }) => {
      const { name, unit } = ingredients.get(ingredientKey);
      return { id: _id.toString(), ingredientKey, name, unit, quantity, purchased };
    }),
  };
}

/** Rebuilds what is left to buy. Bought items stay, because their food is already in the pantry. */
export async function generateList(userId, weekStart) {
  requireWeek(weekStart);
  const [meals, ingredients, entries] = await Promise.all([
    getUncookedMeals(userId, weekStart),
    getIngredientMap(userId),
    listEntries(userId),
  ]);
  const needs = totalNeeds(meals, (key) => ingredients.get(key).unit);
  const items = missingItems(needs, summariseStock(entries).available).map((item) => ({
    _id: new mongoose.Types.ObjectId(),
    ...item,
    purchased: false,
  }));

  await ShoppingList.updateOne({ userId, weekStart }, { $setOnInsert: { items: [] } }, { upsert: true });
  // One atomic step, so an item ticked at the same moment is not lost.
  await ShoppingList.updateOne(
    { userId, weekStart },
    [{ $set: { items: { $concatArrays: [{ $filter: { input: '$items', cond: '$$this.purchased' } }, { $literal: items }] } } }],
    { updatePipeline: true },
  );
  return getList(userId, weekStart);
}

/** Ticks an item and moves it into the pantry. Only the first tick matches, so stock is added once. */
export async function buyItem(userId, weekStart, itemId, expiryDate = null) {
  requireWeek(weekStart);
  const filter = { userId, weekStart };
  const list =
    isObjectId(itemId) &&
    (await ShoppingList.findOneAndUpdate(
      { ...filter, items: { $elemMatch: { _id: itemId, purchased: false } } },
      { $set: { 'items.$.purchased': true } },
    ).lean());
  if (!list) {
    const exists = isObjectId(itemId) && (await ShoppingList.exists({ ...filter, 'items._id': itemId }));
    if (!exists) throw new AppError(404, 'NOT_FOUND', 'Shopping item not found.');
    throw new AppError(409, 'ALREADY_BOUGHT', 'This item is already in your pantry.');
  }

  const { ingredientKey, quantity } = list.items.find((item) => item._id.toString() === itemId.toLowerCase());
  try {
    await addStock(userId, { ingredientKey, quantity, expiryDate });
  } catch (error) {
    await ShoppingList.updateOne({ ...filter, 'items._id': itemId }, { $set: { 'items.$.purchased': false } });
    throw error;
  }
  return getList(userId, weekStart);
}
