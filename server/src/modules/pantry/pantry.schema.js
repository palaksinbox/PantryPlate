import { z } from 'zod';
import { ingredientByKey } from './pantry.ingredients.js';
import { isValidExpiryDate } from './pantry.dates.js';

const expiryDate = z
  .string()
  .nullable()
  .optional()
  .refine((value) => value === undefined || isValidExpiryDate(value), 'Enter a real date in YYYY-MM-DD format.');

const quantity = z.number().finite().positive('Quantity must be above 0.');
const unit = z.enum(['g', 'kg', 'ml', 'l', 'piece']);

const quantityInput = z.object({ quantity, unit });

export const addPantryEntrySchema = z
  .object({
    ingredientKey: z.string().refine((key) => ingredientByKey.has(key), 'Choose an ingredient from the list.'),
    ...quantityInput.shape,
    expiryDate,
  });

export const editPantryEntrySchema = z
  .object({
    ...quantityInput.shape,
    expiryDate,
  });
