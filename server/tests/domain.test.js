import { describe, expect, it } from 'vitest';
import { matchRecipe, summariseStock } from '../src/domain/matching.js';
import { chooseStock, missingItems, totalNeeds } from '../src/domain/meals.js';
import { roundUp } from '../src/domain/quantities.js';

const entry = (ingredientKey, quantity, expiryStatus = 'fine', expiryDate = null) => ({
  id: `${ingredientKey}-${expiryDate}`, ingredientKey, quantity, expiryStatus, expiryDate,
});
const recipe = (ingredients, servings = 2) => ({
  servings,
  ingredients: Object.entries(ingredients).map(([ingredientKey, quantity]) => ({ ingredientKey, quantity })),
});

describe('matching', () => {
  it('scores 65 for 3 of 4 ingredients and 1 of 2 expiring items', () => {
    const stock = summariseStock([
      entry('paneer', 200, 'expiring-soon'), entry('milk', 500, 'expiring-soon'), entry('onions', 2), entry('tomatoes', 3),
    ]);
    const match = matchRecipe(recipe({ paneer: 150, onions: 1, tomatoes: 2, cream: 50 }), stock);
    expect(match).toMatchObject({ score: 65, availability: 75, available: 3, total: 4, usesExpiring: ['paneer'] });
  });

  it('needs enough of an ingredient, not just some', () => {
    expect(matchRecipe(recipe({ rice: 200 }), summariseStock([entry('rice', 199)])).score).toBe(0);
  });

  it('adds up separate entries but never counts expired food', () => {
    const stock = summariseStock([entry('milk', 300, 'fine', '2027-01-01'), entry('milk', 200), entry('milk', 900, 'expired')]);
    expect(stock.available.get('milk')).toBe(500);
  });
});

describe('shopping and cooking', () => {
  it('adds up meals before subtracting stock', () => {
    const meals = [{ recipe: recipe({ paneer: 200, rice: 100 }), servings: 4 }, { recipe: recipe({ paneer: 100 }), servings: 2 }];
    const needs = totalNeeds(meals, () => 'g');
    expect(needs.get('paneer')).toBe(500);
    expect(missingItems(needs, new Map([['paneer', 200], ['rice', 1000]]))).toEqual([{ ingredientKey: 'paneer', quantity: 300 }]);
  });

  it('rounds once, after adding up, and only upwards', () => {
    const third = { recipe: recipe({ onions: 1 }, 3), servings: 1 };
    expect(totalNeeds([third, third, third], () => 'piece').get('onions')).toBe(1);
    expect(roundUp(0.6, 'piece')).toBe(1);
    expect(roundUp(33.3, 'g')).toBe(34);
  });

  it('uses the earliest expiry first, food without a date last, and never expired food', () => {
    const uses = chooseStock(new Map([['milk', 700]]), [
      entry('milk', 500), entry('milk', 400, 'fine', '2027-02-01'), entry('milk', 200, 'expiring-soon', '2027-01-01'),
      entry('milk', 900, 'expired', '2020-01-01'),
    ]);
    expect(uses).toEqual([
      { id: 'milk-2027-01-01', quantity: 200 }, { id: 'milk-2027-02-01', quantity: 400 }, { id: 'milk-null', quantity: 100 },
    ]);
  });
});
