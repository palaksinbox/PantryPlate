import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { disconnectDb } from '../src/config/db.js';
import { User } from '../src/modules/auth/auth.model.js';
import { JWT_SECRET, useTestDb } from './helpers.js';

useTestDb();
afterEach(() => vi.restoreAllMocks());

const app = createApp({ jwtSecret: JWT_SECRET });
const login = '/api/v1/auth/login';

describe('errors share one shape', () => {
  it('unknown route', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('broken JSON', async () => {
    const res = await request(app).post(login).type('json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('missing body', async () => {
    const res = await request(app).post(login);
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toEqual({ email: 'Enter your email.', password: 'Enter your password.' });
  });

  it('unexpected failure hides the details', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(User, 'findOne').mockImplementation(() => {
      throw new Error('secret database detail');
    });
    const res = await request(app).post(login).send({ email: 'a@example.com', password: 'x' });
    expect(res.status).toBe(500);
    expect(res.text).not.toContain('secret database detail');
  });
});

describe('serving the built client', () => {
  it('returns the app for page addresses but never for the API', async () => {
    const clientDir = mkdtempSync(path.join(tmpdir(), 'plateplan-'));
    writeFileSync(path.join(clientDir, 'index.html'), '<title>PlatePlan</title>');
    const deployed = createApp({ jwtSecret: JWT_SECRET, isProduction: true, clientDir });

    for (const page of ['/', '/planner']) {
      const res = await request(deployed).get(page);
      expect(res.status).toBe(200);
      expect(res.text).toContain('PlatePlan');
    }
    const api = await request(deployed).get('/api/v1/nope');
    expect(api.status).toBe(404);
    expect(api.body.error.code).toBe('NOT_FOUND');
  });
});

describe('health', () => {
  // Keep this last in the file: it disconnects the database.
  it('is green only while the database answers', async () => {
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
    await disconnectDb();
    expect((await request(app).get('/api/v1/health')).status).toBe(503);
  });
});
