import { chooseStock } from '../../domain/meals.js';
import { toStoredQuantity } from '../../domain/quantities.js';
import { AppError } from '../../shared/app-error.js';
import { isObjectId } from '../../shared/ids.js';
import { getIngredientMap, requireIngredient } from './ingredient.service.js';
import { expiryStatus } from './pantry.dates.js';
import { PantryEntry } from './pantry.model.js';

const DUPLICATE_KEY = 11000;
const notFound = () => new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');

const toPublicEntry = (entry, ingredient, now) => ({
  id: entry._id.toString(),
  ingredientKey: entry.ingredientKey,
  name: ingredient.name,
  quantity: entry.quantity,
  unit: ingredient.unit,
  expiryDate: entry.expiryDate,
  expiryStatus: expiryStatus(entry.expiryDate, now),
});

export async function listEntries(userId, now) {
  const [entries, ingredients] = await Promise.all([
    PantryEntry.find({ userId, quantity: { $gt: 0 } }).sort({ ingredientKey: 1, expiryDate: 1 }).lean(),
    getIngredientMap(userId),
  ]);
  return entries.map((entry) => toPublicEntry(entry, ingredients.get(entry.ingredientKey), now));
}

/** Adds to the matching entry, or creates it. $inc keeps both amounts when two adds arrive at once. */
export async function addStock(userId, { ingredientKey, quantity, expiryDate = null }) {
  const key = { userId, ingredientKey, expiryDate };
  const change = { $inc: { quantity } };
  try {
    return await PantryEntry.findOneAndUpdate(
      key,
      { ...change, $setOnInsert: key },
      { returnDocument: 'after', upsert: true },
    ).lean();
  } catch (error) {
    // Two first adds raced and the other one created the entry, so add to that one.
    if (error.code !== DUPLICATE_KEY) throw error;
    return PantryEntry.findOneAndUpdate(key, change, { returnDocument: 'after' }).lean();
  }
}

export async function addEntry(userId, { ingredientKey, quantity, unit, expiryDate }) {
  const ingredient = requireIngredient(await getIngredientMap(userId), ingredientKey);
  const stored = toStoredQuantity(ingredient, quantity, unit);
  return toPublicEntry(await addStock(userId, { ingredientKey, quantity: stored, expiryDate }), ingredient);
}

export async function editEntry(userId, entryId, { quantity, unit, expiryDate }) {
  if (!isObjectId(entryId)) throw notFound();
  const existing = await PantryEntry.findOne({ _id: entryId, userId }).lean();
  if (!existing) throw notFound();
  const ingredient = requireIngredient(await getIngredientMap(userId), existing.ingredientKey);
  const stored = toStoredQuantity(ingredient, quantity, unit);
  try {
    const updated = await PantryEntry.findOneAndUpdate(
      { _id: entryId, userId },
      { $set: { quantity: stored, expiryDate: expiryDate ?? null } },
      { returnDocument: 'after' },
    ).lean();
    if (!updated) throw notFound();
    return toPublicEntry(updated, ingredient);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      throw new AppError(409, 'ENTRY_ALREADY_EXISTS', 'An entry for this ingredient and expiry date already exists.');
    }
    throw error;
  }
}

export async function deleteEntry(userId, entryId) {
  if (!isObjectId(entryId)) throw notFound();
  const result = await PantryEntry.deleteOne({ _id: entryId, userId });
  if (!result.deletedCount) throw notFound();
}

/** Removes what a meal used, earliest expiry first. Returns false, with nothing changed, if stock ran short. */
export async function takeStock(userId, needs) {
  const taken = [];
  for (const { id, quantity } of chooseStock(needs, await listEntries(userId))) {
    // The quantity check is part of the update, so stock can never go below zero.
    const result = await PantryEntry.updateOne(
      { _id: id, userId, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
    );
    if (!result.modifiedCount) {
      await Promise.all(
        taken.map((item) => PantryEntry.updateOne({ _id: item.id, userId }, { $inc: { quantity: item.quantity } })),
      );
      return false;
    }
    taken.push({ id, quantity });
  }
  await PantryEntry.deleteMany({ userId, quantity: { $lte: 0 } });
  return true;
}
