import * as authService from './auth.service.js';
import { SESSION_COOKIE, createSessionToken, sessionCookieOptions } from './session.js';

export function createAuthController({ jwtSecret, isProduction }) {
  const cookieOptions = sessionCookieOptions(isProduction);

  const startSession = (res, user) =>
    res.cookie(SESSION_COOKIE, createSessionToken(user.id, jwtSecret), cookieOptions);

  return {
    async register(req, res) {
      const user = await authService.registerUser(req.body);
      startSession(res, user);
      res.status(201).json({ user });
    },

    async login(req, res) {
      const user = await authService.loginUser(req.body);
      startSession(res, user);
      res.json({ user });
    },

    logout(req, res) {
      const { maxAge: _maxAge, ...options } = cookieOptions;
      res.clearCookie(SESSION_COOKIE, options);
      res.status(204).end();
    },

    async me(req, res) {
      res.json({ user: await authService.getUser(req.userId) });
    },
  };
}
