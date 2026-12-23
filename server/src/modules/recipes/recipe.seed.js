import { Recipe } from './recipe.model.js';

const recipe = (slug, name, description, servings, minutes, ingredients, steps) => ({
  slug,
  name,
  description,
  servings,
  minutes,
  ingredients: Object.entries(ingredients).map(([ingredientKey, quantity]) => ({ ingredientKey, quantity })),
  steps,
});

export const SEED_RECIPES = [
  recipe('paneer-bhurji', 'Paneer bhurji', 'Quick scrambled paneer with onion and tomato.', 2, 25,
    { paneer: 200, onions: 1, tomatoes: 2, 'bell-peppers': 0.5, 'vegetable-oil': 15 },
    ['Chop the vegetables.', 'Fry the onion in oil until golden.', 'Add tomato and pepper and cook until soft.', 'Crumble in the paneer, season and cook for 3 minutes.']),
  recipe('dal-tadka', 'Dal tadka', 'Everyday lentils with a garlic tempering.', 3, 35,
    { lentils: 200, onions: 1, tomatoes: 1, garlic: 3, butter: 20 },
    ['Boil the lentils until soft.', 'Fry garlic and onion in butter.', 'Add tomato and cook until soft.', 'Stir into the lentils, season and simmer for 5 minutes.']),
  recipe('jeera-rice', 'Buttered rice', 'A simple side for dal or curry.', 2, 20,
    { rice: 150, butter: 15 },
    ['Rinse the rice.', 'Cook it in twice its volume of water.', 'Stir in the butter and season.']),
  recipe('aloo-gobi', 'Potato and broccoli sabzi', 'Dry vegetable curry.', 2, 30,
    { potatoes: 3, broccoli: 1, onions: 1, ginger: 10, 'vegetable-oil': 20 },
    ['Cut the potatoes and broccoli small.', 'Fry onion and ginger in oil.', 'Add the potatoes, cover and cook for 12 minutes.', 'Add the broccoli, season and cook until tender.']),
  recipe('palak-paneer', 'Palak paneer', 'Paneer in a spinach sauce.', 2, 35,
    { spinach: 300, paneer: 200, onions: 1, garlic: 3, cream: 50 },
    ['Blanch and blend the spinach.', 'Fry onion and garlic.', 'Add the spinach and simmer for 5 minutes.', 'Stir in the paneer and cream.']),
  recipe('chana-masala', 'Chana masala', 'Chickpeas in a tomato gravy.', 3, 40,
    { chickpeas: 250, onions: 2, tomatoes: 3, ginger: 10, garlic: 3, 'vegetable-oil': 20 },
    ['Soak and boil the chickpeas.', 'Fry onion, ginger and garlic.', 'Add tomato and cook down.', 'Add the chickpeas, season and simmer for 15 minutes.']),
  recipe('rajma', 'Rajma', 'Kidney bean curry.', 4, 50,
    { 'kidney-beans': 250, onions: 2, tomatoes: 3, garlic: 4, 'vegetable-oil': 20 },
    ['Soak the beans overnight, then boil them hard until completely soft.', 'Fry onion and garlic.', 'Add tomato and cook down.', 'Add the beans, season and simmer for 20 minutes.']),
  recipe('masala-omelette', 'Masala omelette', 'Breakfast in ten minutes.', 1, 10,
    { eggs: 2, onions: 0.5, tomatoes: 0.5, 'vegetable-oil': 10 },
    ['Beat the eggs with chopped onion and tomato.', 'Season.', 'Cook in hot oil until set on both sides.']),
  recipe('tomato-pasta', 'Tomato pasta', 'Pasta with a fresh garlic and tomato sauce.', 2, 25,
    { pasta: 200, tomatoes: 4, garlic: 3, 'olive-oil': 20, cheese: 40 },
    ['Boil the pasta.', 'Fry garlic in oil, then add chopped tomato and simmer.', 'Mix with the pasta and top with cheese.']),
  recipe('vegetable-pulao', 'Vegetable pulao', 'One-pot rice with vegetables.', 3, 35,
    { rice: 250, carrots: 100, potatoes: 1, onions: 1, 'vegetable-oil': 20 },
    ['Fry sliced onion until brown.', 'Add the vegetables and rice.', 'Add 500 ml of water, season, cover and cook until done.']),
  recipe('curd-rice', 'Curd rice', 'Cooling and good for leftover rice.', 2, 20,
    { rice: 150, yogurt: 250, milk: 50 },
    ['Cook the rice until soft.', 'Let it cool.', 'Mix in the yogurt and milk, and season.']),
  recipe('chicken-curry', 'Chicken curry', 'Home-style chicken curry.', 4, 50,
    { chicken: 600, onions: 2, tomatoes: 3, ginger: 15, garlic: 5, 'vegetable-oil': 30 },
    ['Fry onion until brown, then add ginger and garlic.', 'Add tomato and cook down.', 'Add the chicken and season.', 'Cover and simmer for 30 minutes, until cooked through.']),
  recipe('grilled-cheese', 'Cheese toast', 'Crisp toast with melted cheese.', 1, 10,
    { bread: 2, cheese: 50, butter: 10 },
    ['Butter the bread.', 'Add the cheese.', 'Toast in a pan until golden.']),
  recipe('banana-oats', 'Banana oats', 'Creamy oats for breakfast or a snack.', 1, 10,
    { oats: 50, milk: 250, bananas: 100 },
    ['Simmer the oats in milk for 5 minutes.', 'Top with sliced banana.']),
  recipe('cucumber-raita', 'Cucumber raita', 'A cool side dish.', 2, 10,
    { yogurt: 250, cucumbers: 1 },
    ['Grate the cucumber and squeeze out the water.', 'Mix with the yogurt and season.']),
];

/** Runs at every start. Upserting by slug keeps the recipes current without adding copies. */
export async function seedRecipes() {
  await Recipe.bulkWrite(
    SEED_RECIPES.map((item) => ({
      updateOne: { filter: { slug: item.slug }, update: { $set: { ...item, ownerId: null } }, upsert: true },
    })),
  );
}
