import { AppError } from '../shared/app-error.js';
import { SESSION_COOKIE, verifySessionToken } from '../modules/auth/session.js';

/** Sets req.userId from the signed cookie. Never take a user id from the request body. */
export const requireAuth = (jwtSecret) => (req, res, next) => {
  const userId = verifySessionToken(req.cookies[SESSION_COOKIE], jwtSecret);
  if (!userId) throw new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue.');
  req.userId = userId;
  next();
};
