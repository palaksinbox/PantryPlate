import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middleware/validate.js';
import { expiryDate } from '../pantry/pantry.schema.js';
import * as shoppingService from './shopping.service.js';

export function createShoppingRouter() {
  const router = Router();

  router.get('/:weekStart', async (req, res) => {
    res.json({ list: await shoppingService.getList(req.userId, req.params.weekStart) });
  });
  router.post('/:weekStart/generate', async (req, res) => {
    res.json({ list: await shoppingService.generateList(req.userId, req.params.weekStart) });
  });
  router.post('/:weekStart/items/:itemId/buy', validateBody(z.object({ expiryDate })), async (req, res) => {
    const { weekStart, itemId } = req.params;
    res.json({ list: await shoppingService.buyItem(req.userId, weekStart, itemId, req.body.expiryDate) });
  });

  return router;
}
