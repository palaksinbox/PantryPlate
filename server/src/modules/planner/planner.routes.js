import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/validate.js';
import * as plannerService from './planner.service.js';

const mealSchema = z.object({
  recipeId: z.string('Choose a recipe.').min(1, 'Choose a recipe.'),
  servings: z
    .number('Enter the servings.')
    .int('Use a whole number.')
    .min(1, 'Must be at least 1.')
    .max(20, 'Must be 20 or less.'),
});

export function createPlannerRouter() {
  const router = Router();
  const slot = '/:weekStart/meals/:day/:slot';

  router.get('/:weekStart', async (req, res) => {
    res.json({ plan: await plannerService.getPlan(req.userId, req.params.weekStart) });
  });
  router.put(slot, validateBody(mealSchema), async (req, res) => {
    const { weekStart, day, slot: name } = req.params;
    res.json({ plan: await plannerService.setMeal(req.userId, weekStart, day, name, req.body) });
  });
  router.delete(slot, async (req, res) => {
    const { weekStart, day, slot: name } = req.params;
    res.json({ plan: await plannerService.removeMeal(req.userId, weekStart, day, name) });
  });
  router.post(`${slot}/cook`, async (req, res) => {
    const { weekStart, day, slot: name } = req.params;
    res.json({ plan: await plannerService.cookMeal(req.userId, weekStart, day, name) });
  });

  return router;
}
