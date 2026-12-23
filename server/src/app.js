import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { isDbHealthy } from './config/db.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { requireAuth } from './middleware/require-auth.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createPantryRouter } from './modules/pantry/pantry.routes.js';

/** Builds the app without starting it, so tests can use it directly. */
export function createApp({ jwtSecret, isProduction = false }) {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.get('/api/v1/health', async (req, res) => {
    const healthy = await isDbHealthy();
    res.status(healthy ? 200 : 503).json({ status: healthy ? 'ok' : 'database unavailable' });
  });
  app.use('/api/v1/auth', createAuthRouter({ jwtSecret, isProduction }));
  app.use('/api/v1/pantry', requireAuth(jwtSecret), createPantryRouter());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
