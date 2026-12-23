import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Recipe } from '../src/modules/recipes/recipe.model.js';
import { SEED_RECIPES, seedRecipes } from '../src/modules/recipes/recipe.seed.js';
import { INGREDIENTS } from '../src/modules/pantry/pantry.ingredients.js';
import { JWT_SECRET, useTestDb } from './helpers.js';

useTestDb();

const WEEK = '2026-12-21';
let asha;
let bina;

async function signUp(app, name) {
  const agent = request.agent(app);
  await agent.post('/api/v1/auth/register').send({ name, email: `${name}@example.com`, password: 'correct-horse' });
  const call = (method) => (path, body) => agent[method](`/api/v1${path}`).send(body);
  return { get: call('get'), post: call('post'), put: call('put'), del: call('delete') };
}

beforeEach(async () => {
  await seedRecipes();
  const app = createApp({ jwtSecret: JWT_SECRET });
  asha = await signUp(app, 'asha');
  bina = await signUp(app, 'bina');
});

const stock = (user, ingredientKey, quantity, unit, expiryDate = null) =>
  user.post('/pantry', { ingredientKey, quantity, unit, expiryDate });
const pantryOf = async (user) =>
  Object.fromEntries((await user.get('/pantry')).body.entries.map((item) => [item.ingredientKey, item.quantity]));
const recipeNamed = async (user, name) => (await user.get('/recipes')).body.recipes.find((item) => item.name === name);
const toast = (changes = {}) => ({
  name: 'My toast', servings: 1, minutes: 5, steps: ['Toast it.'], ingredients: [{ ingredientKey: 'bread', quantity: 2 }], ...changes,
});

describe('own ingredients', () => {
  it('can be added, stocked and used in an own recipe, and stay private', async () => {
    const added = await asha.post('/pantry/ingredients', { name: 'Curry leaves', unit: 'g' });
    expect(added.status).toBe(201);
    const { key } = added.body.ingredient;
    expect((await stock(asha, key, 20, 'g')).body.entry).toMatchObject({ name: 'Curry leaves', quantity: 20 });

    const ingredients = [{ ingredientKey: key, quantity: 10 }];
    expect((await asha.post('/recipes', toast({ ingredients }))).status).toBe(201);
    expect((await recipeNamed(asha, 'My toast')).match.score).toBe(60);

    expect((await bina.get('/pantry/ingredients')).body.ingredients).toHaveLength(INGREDIENTS.length);
    expect((await stock(bina, key, 20, 'g')).status).toBe(400);
    expect((await bina.post('/recipes', toast({ ingredients }))).status).toBe(400);
  });

  it('rejects a name that is already in the list, whatever its case', async () => {
    expect((await asha.post('/pantry/ingredients', { name: 'rice', unit: 'g' })).status).toBe(409);
    await asha.post('/pantry/ingredients', { name: 'Jaggery', unit: 'g' });
    expect((await asha.post('/pantry/ingredients', { name: 'JAGGERY', unit: 'g' })).status).toBe(409);
    expect((await bina.post('/pantry/ingredients', { name: 'Jaggery', unit: 'g' })).status).toBe(201);
  });
});

describe('recipes', () => {
  it('seeds once, using only known ingredients', async () => {
    await seedRecipes();
    expect(await Recipe.countDocuments()).toBe(SEED_RECIPES.length);
    const known = new Set(INGREDIENTS.map(({ key }) => key));
    expect(SEED_RECIPES.flatMap((item) => item.ingredients).filter((item) => !known.has(item.ingredientKey))).toEqual([]);
  });

  it('puts the best match first and searches by name safely', async () => {
    await stock(asha, 'oats', 500, 'g');
    await stock(asha, 'milk', 1, 'l');
    await stock(asha, 'bananas', 500, 'g');
    const { recipes } = (await asha.get('/recipes')).body;
    expect(recipes[0]).toMatchObject({ name: 'Banana oats', match: { availability: 100 } });
    expect((await asha.get('/recipes?search=PANEER')).body.recipes.length).toBe(2);
    expect((await asha.get('/recipes?search=.*')).body.recipes).toEqual([]);
  });

  it('lets only the owner see, edit and delete an own recipe', async () => {
    const { id } = (await asha.post('/recipes', toast())).body.recipe;
    expect(await recipeNamed(bina, 'My toast')).toBeUndefined();
    expect((await bina.put(`/recipes/${id}`, toast())).status).toBe(404);
    expect((await bina.del(`/recipes/${id}`)).status).toBe(404);
    expect((await asha.put(`/recipes/${id}`, toast({ name: 'Better toast' }))).status).toBe(200);
    expect((await asha.del(`/recipes/${id}`)).status).toBe(204);
  });

  it('protects preloaded recipes', async () => {
    const { id } = await recipeNamed(asha, 'Dal tadka');
    expect((await asha.put(`/recipes/${id}`, toast())).status).toBe(404);
    expect((await asha.del(`/recipes/${id}`)).status).toBe(404);
  });

  it.each([
    ['no ingredients', { ingredients: [] }],
    ['an ingredient twice', { ingredients: [{ ingredientKey: 'rice', quantity: 1 }, { ingredientKey: 'rice', quantity: 2 }] }],
    ['an unknown ingredient', { ingredients: [{ ingredientKey: 'gold', quantity: 1 }] }],
    ['zero servings', { servings: 0 }],
    ['no steps', { steps: [] }],
  ])('rejects %s', async (_label, change) => {
    expect((await asha.post('/recipes', toast(change))).status).toBe(400);
  });
});

describe('planner', () => {
  it('replaces a slot, keeps weeks and users apart, and removes meals', async () => {
    const dal = await recipeNamed(asha, 'Dal tadka');
    const raita = await recipeNamed(asha, 'Cucumber raita');
    const slot = `/meal-plans/${WEEK}/meals/0/dinner`;
    await asha.put(slot, { recipeId: dal.id, servings: 2 });
    const { plan } = (await asha.put(slot, { recipeId: raita.id, servings: 3 })).body;
    expect(plan.meals).toEqual([{ day: 0, slot: 'dinner', recipeId: raita.id, recipeName: 'Cucumber raita', servings: 3, cooked: false }]);
    expect((await bina.get(`/meal-plans/${WEEK}`)).body.plan.meals).toEqual([]);
    expect((await asha.get('/meal-plans/2026-12-28')).body.plan.meals).toEqual([]);
    expect((await asha.del(slot)).body.plan.meals).toEqual([]);
  });

  it('keeps both meals when a new week gets two at once', async () => {
    const { id: recipeId } = await recipeNamed(asha, 'Dal tadka');
    const add = (day) => asha.put(`/meal-plans/${WEEK}/meals/${day}/lunch`, { recipeId, servings: 1 });
    expect((await Promise.all([add(1), add(2)])).map((res) => res.status)).toEqual([200, 200]);
    expect((await asha.get(`/meal-plans/${WEEK}`)).body.plan.meals).toHaveLength(2);
  });

  it('rejects bad weeks, slots, servings and private recipes', async () => {
    const { id: recipeId } = (await asha.post('/recipes', toast())).body.recipe;
    const body = { recipeId, servings: 1 };
    expect((await asha.put('/meal-plans/2026-12-22/meals/0/dinner', body)).status).toBe(400);
    expect((await asha.put(`/meal-plans/${WEEK}/meals/7/dinner`, body)).status).toBe(404);
    expect((await asha.put(`/meal-plans/${WEEK}/meals/0/brunch`, body)).status).toBe(404);
    expect((await asha.put(`/meal-plans/${WEEK}/meals/0/dinner`, { recipeId, servings: 0 })).status).toBe(400);
    expect((await bina.put(`/meal-plans/${WEEK}/meals/0/dinner`, body)).status).toBe(404);
  });

  it('will not delete a recipe that is still planned', async () => {
    const { id: recipeId } = (await asha.post('/recipes', toast())).body.recipe;
    await asha.put(`/meal-plans/${WEEK}/meals/0/dinner`, { recipeId, servings: 1 });
    expect((await asha.del(`/recipes/${recipeId}`)).status).toBe(409);
  });
});

describe('the whole loop', () => {
  it('goes from pantry to plan, shopping list, purchase and cooking', async () => {
    await stock(asha, 'paneer', 100, 'g');
    await stock(asha, 'onions', 5, 'piece');
    const bhurji = await recipeNamed(asha, 'Paneer bhurji'); // for 2: paneer 200, onion 1, tomato 2, pepper 0.5, oil 15
    const meal = `/meal-plans/${WEEK}/meals/2/dinner`;
    await asha.put(meal, { recipeId: bhurji.id, servings: 4 });

    const cookEarly = await asha.post(`${meal}/cook`);
    expect(cookEarly.status).toBe(409);
    expect(cookEarly.body.error.message).toContain('Paneer (300 g)');
    expect(await pantryOf(asha)).toEqual({ paneer: 100, onions: 5 });

    const { list } = (await asha.post(`/shopping-lists/${WEEK}/generate`)).body;
    const toBuy = Object.fromEntries(list.items.map((item) => [item.ingredientKey, item.quantity]));
    expect(toBuy).toEqual({ paneer: 300, tomatoes: 4, 'bell-peppers': 1, 'vegetable-oil': 30 });

    const [first, ...others] = list.items;
    const buy = (item) => asha.post(`/shopping-lists/${WEEK}/items/${item.id}/buy`, { expiryDate: '2099-01-01' });
    const twice = await Promise.all([buy(first), buy(first)]);
    expect(twice.map((res) => res.status).sort()).toEqual([200, 409]);
    for (const item of others) expect((await buy(item)).status).toBe(200);

    const again = (await asha.post(`/shopping-lists/${WEEK}/generate`)).body.list;
    expect(again.items.filter((item) => !item.purchased)).toEqual([]);
    expect(again.items).toHaveLength(4);
    expect((await bina.get(`/shopping-lists/${WEEK}`)).body.list).toBeNull();
    expect((await bina.post(`/shopping-lists/${WEEK}/items/${first.id}/buy`, {})).status).toBe(404);

    const cooked = await Promise.all([asha.post(`${meal}/cook`), asha.post(`${meal}/cook`)]);
    expect(cooked.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await pantryOf(asha)).toEqual({ onions: 3 });
    expect((await asha.put(meal, { recipeId: bhurji.id, servings: 1 })).status).toBe(409);
  });
});
