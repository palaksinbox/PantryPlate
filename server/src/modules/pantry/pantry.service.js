import mongoose from 'mongoose';
import { AppError } from '../../shared/app-error.js';
import { expiryStatus } from './pantry.dates.js';
import { INGREDIENTS, ingredientByKey } from './pantry.ingredients.js';
import { PantryEntry } from './pantry.model.js';

const DUPLICATE_KEY = 11000;
const toPublicEntry = (entry, now) => ({
  id: entry._id.toString(),
  ingredientKey: entry.ingredientKey,
  quantity: entry.quantity,
  unit: ingredientByKey.get(entry.ingredientKey).unit,
  expiryDate: entry.expiryDate,
  expiryStatus: expiryStatus(entry.expiryDate, now),
});

function convertQuantity(ingredientKey, quantity, unit) {
  const ingredient = ingredientByKey.get(ingredientKey);
  if (!ingredient) throw new AppError(400, 'INVALID_INGREDIENT', 'Choose an ingredient from the list.');
  const conversion = {
    g: { g: 1, kg: 1000 },
    ml: { ml: 1, l: 1000 },
    piece: { piece: 1 },
  }[ingredient.unit];
  const factor = conversion[unit];
  if (!factor) throw new AppError(400, 'INVALID_UNIT', `Use ${ingredient.unit === 'g' ? 'g or kg' : ingredient.unit === 'ml' ? 'ml or l' : 'piece'} for this ingredient.`);
  if (ingredient.unit === 'piece') {
    // Half an onion is a real amount. Rounding it would record stock the user does not have.
    if (!Number.isInteger(quantity * 2)) {
      throw new AppError(400, 'INVALID_QUANTITY', 'Count pieces in whole or half numbers, such as 1 or 1.5.');
    }
    return quantity;
  }
  const normalized = Math.round(quantity * factor);
  if (normalized <= 0) throw new AppError(400, 'INVALID_QUANTITY', 'Quantity must be at least one whole canonical unit.');
  return normalized;
}

export const listIngredients = () => INGREDIENTS;

export async function listEntries(userId, now) {
  const entries = await PantryEntry.find({ userId }).sort({ ingredientKey: 1, expiryDate: 1 }).lean();
  return entries.map((entry) => toPublicEntry(entry, now));
}

export async function addEntry(userId, { ingredientKey, quantity, unit, expiryDate }) {
  const normalizedQuantity = convertQuantity(ingredientKey, quantity, unit);
  const key = { userId, ingredientKey, expiryDate: expiryDate ?? null };
  let entry;
  try {
    entry = await PantryEntry.findOneAndUpdate(
      key,
      { $inc: { quantity: normalizedQuantity }, $setOnInsert: key },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    ).lean();
  } catch (error) {
    if (error.code !== DUPLICATE_KEY) throw error;
    entry = await PantryEntry.findOneAndUpdate(key, { $inc: { quantity: normalizedQuantity } }, { returnDocument: 'after' }).lean();
    if (!entry) throw error;
  }
  return toPublicEntry(entry);
}

function validEntryId(entryId) {
  return typeof entryId === 'string' && /^[a-f\d]{24}$/i.test(entryId) && mongoose.isValidObjectId(entryId);
}

export async function editEntry(userId, entryId, { quantity, unit, expiryDate }) {
  if (!validEntryId(entryId)) throw new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');
  const existing = await PantryEntry.findOne({ _id: entryId, userId }).lean();
  if (!existing) throw new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');
  const normalizedQuantity = convertQuantity(existing.ingredientKey, quantity, unit);
  try {
    const updated = await PantryEntry.findOneAndUpdate(
      { _id: entryId, userId },
      { $set: { quantity: normalizedQuantity, expiryDate: expiryDate ?? null } },
      { returnDocument: 'after', runValidators: true },
    ).lean();
    if (!updated) throw new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');
    return toPublicEntry(updated);
  } catch (error) {
    if (error.code === DUPLICATE_KEY) {
      throw new AppError(409, 'ENTRY_ALREADY_EXISTS', 'An entry for this ingredient and expiry date already exists.');
    }
    throw error;
  }
}

export async function deleteEntry(userId, entryId) {
  if (!validEntryId(entryId)) throw new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');
  const result = await PantryEntry.deleteOne({ _id: entryId, userId });
  if (!result.deletedCount) throw new AppError(404, 'NOT_FOUND', 'Pantry entry not found.');
}
