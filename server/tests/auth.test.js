import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { User } from '../src/modules/auth/auth.model.js';
import { SESSION_COOKIE } from '../src/modules/auth/session.js';
import { JWT_SECRET, useTestDb } from './helpers.js';

const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

useTestDb();

let app;
beforeEach(() => {
  app = createApp({ jwtSecret: JWT_SECRET }); // a new app also resets the rate limits
});

const post = (path, body) => request(app).post(`/api/v1/auth${path}`).send(body);
const me = (cookie) => request(app).get('/api/v1/auth/me').set('Cookie', cookie);

describe('register', () => {
  it('creates the user, logs them in and never returns the hash', async () => {
    const agent = request.agent(app);
    const res = await agent.post('/api/v1/auth/register').send(asha);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ user: { id: expect.any(String), name: 'Asha', email: 'asha@example.com' } });
    expect((await agent.get('/api/v1/auth/me')).body).toEqual(res.body);
  });

  it('stores a hash, not the password', async () => {
    await post('/register', asha);
    const stored = await User.findOne({ email: asha.email }).select('+passwordHash').lean();
    expect(stored.passwordHash).toMatch(/^\$2/);
    expect(JSON.stringify(stored)).not.toContain(asha.password);
  });

  it('sets an httpOnly, SameSite=Strict cookie that is Secure in production', async () => {
    const dev = (await post('/register', asha)).headers['set-cookie'][0];
    expect(dev).toMatch(/HttpOnly/);
    expect(dev).toMatch(/SameSite=Strict/);
    expect(dev).not.toMatch(/Secure/);

    app = createApp({ jwtSecret: JWT_SECRET, isProduction: true });
    expect((await post('/login', asha)).headers['set-cookie'][0]).toMatch(/Secure/);
  });

  it('rejects an email that is already used, whatever its case', async () => {
    await post('/register', asha);
    const res = await post('/register', { ...asha, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('creates one account when the same sign-up arrives twice at once', async () => {
    const results = await Promise.all([post('/register', asha), post('/register', asha)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ['name', { name: '   ' }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: { $ne: null } }],
    ['password', { password: 'short' }],
    ['password', { password: 'é'.repeat(37) }], // 74 bytes, over the bcrypt limit
  ])('rejects a bad %s', async (field, change) => {
    const res = await post('/register', { ...asha, ...change });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields)).toEqual([field]);
    expect(await User.countDocuments()).toBe(0);
  });
});

describe('login', () => {
  beforeEach(() => post('/register', asha));

  it('accepts the right password', async () => {
    const res = await post('/login', { email: ' Asha@Example.com ', password: asha.password });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('Asha');
  });

  it('answers the same way for a wrong password and an unknown email', async () => {
    const wrong = await post('/login', { ...asha, password: 'wrong-password' });
    const unknown = await post('/login', { ...asha, email: 'nobody@example.com' });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.body).toEqual(unknown.body);
  });

  it('blocks repeated failures', async () => {
    for (let i = 0; i < 10; i += 1) {
      expect((await post('/login', { ...asha, password: 'wrong-password' })).status).toBe(401);
    }
    const res = await post('/login', asha);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');

    await post('/register', { ...asha, email: 'bina@example.com' });
    expect((await post('/login', { ...asha, email: 'bina@example.com' })).status).toBe(200);
  });
});

describe('session', () => {
  it('ends on logout', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send(asha);
    expect((await agent.post('/api/v1/auth/logout')).status).toBe(204);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('rejects missing, forged and expired cookies, and deleted users', async () => {
    const { body } = await post('/register', asha);
    const cookie = (secret, options) =>
      `${SESSION_COOKIE}=${jwt.sign({}, secret, { subject: body.user.id, ...options })}`;

    expect((await me(cookie(JWT_SECRET, { expiresIn: 60 }))).status).toBe(200);
    expect((await me('')).status).toBe(401);
    expect((await me(cookie('a-different-secret-of-32-characters!'))).status).toBe(401);
    expect((await me(cookie(JWT_SECRET, { expiresIn: -1 }))).status).toBe(401);

    await User.deleteMany({});
    expect((await me(cookie(JWT_SECRET, { expiresIn: 60 }))).status).toBe(401);
  });
});
