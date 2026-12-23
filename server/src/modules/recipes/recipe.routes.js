import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import { recipeSchema } from './recipe.schema.js';
import * as recipeService from './recipe.service.js';

export function createRecipeRouter() {
  const router = Router();

  router.get('/', async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 80) : '';
    res.json({ recipes: await recipeService.listRecipes(req.userId, search) });
  });
  router.post('/', validateBody(recipeSchema), async (req, res) => {
    res.status(201).json({ recipe: await recipeService.createRecipe(req.userId, req.body) });
  });
  router.put('/:recipeId', validateBody(recipeSchema), async (req, res) => {
    res.json({ recipe: await recipeService.updateRecipe(req.userId, req.params.recipeId, req.body) });
  });
  router.delete('/:recipeId', async (req, res) => {
    await recipeService.deleteRecipe(req.userId, req.params.recipeId);
    res.status(204).end();
  });

  return router;
}
