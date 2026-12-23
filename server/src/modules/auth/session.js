import jwt from 'jsonwebtoken';

export const SESSION_COOKIE = 'plateplan_session';
const SESSION_SECONDS = 7 * 24 * 60 * 60;

export const createSessionToken = (userId, secret) =>
  jwt.sign({}, secret, { subject: userId, expiresIn: SESSION_SECONDS, algorithm: 'HS256' });

/** Returns the user id, or null when the token is missing, expired or tampered with. */
export function verifySessionToken(token, secret) {
  try {
    return jwt.verify(token, secret, { algorithms: ['HS256'] }).sub ?? null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = (isProduction) => ({
  httpOnly: true, // page scripts cannot read it
  sameSite: 'strict', // other sites cannot send it, which blocks CSRF
  secure: isProduction, // HTTPS only once deployed
  path: '/',
  maxAge: SESSION_SECONDS * 1000,
});
