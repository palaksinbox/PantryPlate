import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { isDbHealthy } from './config/db.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireAuth } from './middleware/require-auth.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createPantryRouter } from './modules/pantry/pantry.routes.js';
import { createPlannerRouter } from './modules/planner/planner.routes.js';
import { createRecipeRouter } from './modules/recipes/recipe.routes.js';
import { createShoppingRouter } from './modules/shopping/shopping.routes.js';

/** Builds the app without starting it, so tests can use it directly. */
export function createApp({ jwtSecret, isProduction = false, clientDir }) {
  const app = express();
  // The host's proxy passes on the visitor's address, which the rate limits need.
  if (isProduction) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/v1/health', async (req, res) => {
    const healthy = await isDbHealthy();
    res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'database unavailable' });
  });
  app.use('/api/v1/auth', createAuthRouter({ jwtSecret, isProduction }));

  // Everything below needs a login. Each router reads the user from the session only.
  const auth = requireAuth(jwtSecret);
  app.use('/api/v1/pantry', auth, createPantryRouter());
  app.use('/api/v1/recipes', auth, createRecipeRouter());
  app.use('/api/v1/meal-plans', auth, createPlannerRouter());
  app.use('/api/v1/shopping-lists', auth, createShoppingRouter());

  if (clientDir) {
    app.use(express.static(clientDir));
    // React handles page addresses such as /planner, so a refresh there must return the app.
    app.get(/^\/(?!api\/)/, (req, res) => res.sendFile(path.join(clientDir, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
