import * as ingredientService from './ingredient.service.js';
import * as pantryService from './pantry.service.js';

export const createPantryController = () => ({
  async ingredients(req, res) {
    res.json({ ingredients: await ingredientService.listIngredients(req.userId) });
  },

  async addIngredient(req, res) {
    res.status(201).json({ ingredient: await ingredientService.addIngredient(req.userId, req.body) });
  },

  async list(req, res) {
    res.json({ entries: await pantryService.listEntries(req.userId) });
  },

  async add(req, res) {
    res.status(201).json({ entry: await pantryService.addEntry(req.userId, req.body) });
  },

  async edit(req, res) {
    res.json({ entry: await pantryService.editEntry(req.userId, req.params.entryId, req.body) });
  },

  async remove(req, res) {
    await pantryService.deleteEntry(req.userId, req.params.entryId);
    res.status(204).end();
  },
});
