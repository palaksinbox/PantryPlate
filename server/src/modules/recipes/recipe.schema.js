import { z } from 'zod';

const wholeNumber = (label, max) =>
  z.number(`Enter ${label}.`).int('Use a whole number.').min(1, 'Must be at least 1.').max(max, `Must be ${max} or less.`);

export const recipeSchema = z.object({
  name: z.string('Enter a name.').trim().min(1, 'Enter a name.').max(80, 'Use 80 characters or fewer.'),
  description: z.string().trim().max(300, 'Use 300 characters or fewer.').default(''),
  servings: wholeNumber('the servings', 20),
  minutes: wholeNumber('the time in minutes', 600),
  ingredients: z
    .array(
      z.object({
        ingredientKey: z.string().min(1, 'Choose an ingredient.'),
        quantity: z.number('Enter a quantity.').positive('Quantity must be above 0.').max(1_000_000, 'Too large.'),
      }),
    )
    .min(1, 'Add at least one ingredient.')
    .max(30, 'Use 30 ingredients or fewer.')
    .refine(
      (items) => new Set(items.map((item) => item.ingredientKey)).size === items.length,
      'List each ingredient once.',
    ),
  steps: z
    .array(z.string().trim().min(1).max(500, 'Keep each step under 500 characters.'))
    .min(1, 'Add at least one step.')
    .max(30, 'Use 30 steps or fewer.'),
});
