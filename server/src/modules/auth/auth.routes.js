import { Router } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { requireAuth } from '../../middleware/require-auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../shared/app-error.js';
import { createAuthController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';

const limitAttempts = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please try again in 15 minutes.')),
    ...options,
  });

export function createAuthRouter({ jwtSecret, isProduction }) {
  const router = Router();
  const controller = createAuthController({ jwtSecret, isProduction });

  // Counted per account as well as address, so one person's mistakes do not lock out others on the same network.
  const loginLimit = limitAttempts({
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.body.email}`,
  });
  const registerLimit = limitAttempts({ limit: 20 });

  router.post('/register', registerLimit, validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), loginLimit, controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', requireAuth(jwtSecret), controller.me);

  return router;
}
