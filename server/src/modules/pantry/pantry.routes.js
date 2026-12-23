import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import { createPantryController } from './pantry.controller.js';
import { addIngredientSchema, addPantryEntrySchema, editPantryEntrySchema } from './pantry.schema.js';

export function createPantryRouter() {
  const router = Router();
  const controller = createPantryController();

  router.get('/ingredients', controller.ingredients);
  router.post('/ingredients', validateBody(addIngredientSchema), controller.addIngredient);
  router.get('/', controller.list);
  router.post('/', validateBody(addPantryEntrySchema), controller.add);
  router.patch('/:entryId', validateBody(editPantryEntrySchema), controller.edit);
  router.delete('/:entryId', controller.remove);
  return router;
}
