import { z } from 'zod';
import { isValidExpiryDate } from './pantry.dates.js';

export const expiryDate = z
  .string()
  .nullable()
  .optional()
  .refine((value) => value === undefined || isValidExpiryDate(value), 'Enter a real date in YYYY-MM-DD format.');

const quantity = z
  .number('Enter a quantity.')
  .positive('Quantity must be above 0.')
  .max(1_000_000, 'That quantity is too large.');
const unit = z.enum(['g', 'kg', 'ml', 'l', 'piece'], 'Choose a unit.');

export const addPantryEntrySchema = z.object({
  ingredientKey: z.string('Choose an ingredient.').min(1, 'Choose an ingredient.'),
  quantity,
  unit,
  expiryDate,
});

export const editPantryEntrySchema = z.object({ quantity, unit, expiryDate });

export const addIngredientSchema = z.object({
  name: z.string('Enter a name.').trim().min(1, 'Enter a name.').max(40, 'Use 40 characters or fewer.'),
  unit: z.enum(['g', 'ml', 'piece'], 'Choose g, ml or piece.'),
});
