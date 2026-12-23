import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { expiryStatus } from '../src/modules/pantry/pantry.dates.js';
import { PantryEntry } from '../src/modules/pantry/pantry.model.js';
import { JWT_SECRET, useTestDb } from './helpers.js';

useTestDb();

let app;
let cookie;
let otherCookie;

beforeEach(async () => {
  app = createApp({ jwtSecret: JWT_SECRET });
  const first = await request(app).post('/api/v1/auth/register').send({
    name: 'Asha',
    email: 'asha@example.com',
    password: 'correct-horse',
  });
  const second = await request(app).post('/api/v1/auth/register').send({
    name: 'Bina',
    email: 'bina@example.com',
    password: 'correct-horse',
  });
  cookie = first.headers['set-cookie'][0].split(';')[0];
  otherCookie = second.headers['set-cookie'][0].split(';')[0];
});

const pantry = () => request(app).get('/api/v1/pantry').set('Cookie', cookie);
const add = (data) => request(app).post('/api/v1/pantry').set('Cookie', cookie).send(data);
const addRice = (overrides = {}) => add({ ingredientKey: 'rice', quantity: 1, unit: 'kg', ...overrides });

describe('pantry ingredients and entries', () => {
  it('serves the shared catalog with about 40 ingredients', async () => {
    const response = await request(app).get('/api/v1/pantry/ingredients').set('Cookie', cookie);
    expect(response.status).toBe(200);
    expect(response.body.ingredients).toHaveLength(42);
    expect(response.body.ingredients.every(({ unit }) => ['g', 'ml', 'piece'].includes(unit))).toBe(true);
  });

  it('normalizes kilograms to whole grams and combines matching expiry dates', async () => {
    await addRice({ quantity: 1.25, expiryDate: '2026-03-01' });
    const response = await addRice({ quantity: 0.5, expiryDate: '2026-03-01' });
    expect(response.status).toBe(201);
    expect(response.body.entry.quantity).toBe(1750);
    expect(response.body.entry.unit).toBe('g');
    expect((await pantry()).body.entries).toHaveLength(1);
  });

  it('keeps otherwise matching entries with different expiry dates separate', async () => {
    await addRice({ expiryDate: '2026-03-01' });
    await addRice({ expiryDate: '2026-03-02' });
    expect((await pantry()).body.entries).toHaveLength(2);
  });

  it.each([0, 0.0001])('rejects invalid quantities including values that round to zero (%s)', async (quantity) => {
    const response = await addRice({ quantity, unit: quantity ? 'kg' : 'g' });
    expect(response.status).toBe(400);
  });

  it('keeps half pieces exact, also when they are added together', async () => {
    const lemons = { ingredientKey: 'lemons', unit: 'piece' };
    expect((await add({ ...lemons, quantity: 0.5 })).body.entry.quantity).toBe(0.5);
    const { entry } = (await add({ ...lemons, quantity: 1.5 })).body;
    expect(entry.quantity).toBe(2);

    const edited = await request(app)
      .patch(`/api/v1/pantry/${entry.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 0.5, unit: 'piece', expiryDate: null });
    expect(edited.body.entry.quantity).toBe(0.5);
  });

  it.each([0.3, 2.4])('rejects %s of a piece', async (quantity) => {
    const response = await add({ ingredientKey: 'eggs', unit: 'piece', quantity });
    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/whole or half/);
    expect(await PantryEntry.countDocuments()).toBe(0);
  });

  it('counts onions, tomatoes and potatoes in pieces, and includes paneer and ginger', async () => {
    const response = await request(app).get('/api/v1/pantry/ingredients').set('Cookie', cookie);
    const units = Object.fromEntries(response.body.ingredients.map(({ key, unit }) => [key, unit]));
    expect(units).toMatchObject({ onions: 'piece', tomatoes: 'piece', potatoes: 'piece', paneer: 'g', ginger: 'g' });
  });

  it('rejects impossible expiry dates', async () => {
    const response = await addRice({ expiryDate: '2026-02-30' });
    expect(response.status).toBe(400);
  });

  it.each([
    ['expired', '2026-12-22'],
    ['expiring-soon', '2026-12-23'],
    ['expiring-soon', '2026-12-26'],
    ['fine', '2026-12-27'],
  ])('classifies %s boundary date %s in Kolkata time', (expected, expiryDate) => {
    expect(expiryStatus(expiryDate, new Date('2026-12-23T12:00:00.000Z'))).toBe(expected);
  });

  it.each([null, '2026-03-01'])('atomically merges simultaneous additions with expiry %s', async (expiryDate) => {
    const results = await Promise.all([
      addRice({ quantity: 0.5, expiryDate }),
      addRice({ quantity: 0.75, expiryDate }),
    ]);
    expect(results.map((result) => result.status)).toEqual([201, 201]);
    const entries = (await pantry()).body.entries;
    expect(entries).toHaveLength(1);
    expect(entries[0].quantity).toBe(1250);
  });

  it('returns 409 when an edit would collide with another entry', async () => {
    const first = await addRice({ expiryDate: '2026-03-01' });
    await addRice({ expiryDate: '2026-03-02' });
    const response = await request(app)
      .patch(`/api/v1/pantry/${first.body.entry.id}`)
      .set('Cookie', cookie)
      .send({ quantity: 2, unit: 'kg', expiryDate: '2026-03-02' });
    expect(response.status).toBe(409);
    expect(response.body.error.message).toMatch(/already exists/);
  });

  it('returns 404 for malformed IDs', async () => {
    const response = await request(app).patch('/api/v1/pantry/not-an-id').set('Cookie', cookie).send({
      quantity: 1,
      unit: 'kg',
      expiryDate: null,
    });
    expect(response.status).toBe(404);
  });

  it('does not allow another user to edit or delete an entry', async () => {
    const entry = await addRice({ expiryDate: '2026-03-01' });
    const edit = await request(app)
      .patch(`/api/v1/pantry/${entry.body.entry.id}`)
      .set('Cookie', otherCookie)
      .send({ quantity: 2, unit: 'kg', expiryDate: null });
    const remove = await request(app)
      .delete(`/api/v1/pantry/${entry.body.entry.id}`)
      .set('Cookie', otherCookie);
    expect(edit.status).toBe(404);
    expect(remove.status).toBe(404);
    expect(await PantryEntry.countDocuments()).toBe(1);
  });

  it('requires a session for pantry routes', async () => {
    expect((await request(app).get('/api/v1/pantry')).status).toBe(401);
  });
});
