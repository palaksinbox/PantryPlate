import { MealPlan } from './meal-plan.model.js';

/** True while an uncooked meal still needs the recipe. */
export async function isRecipePlanned(userId, recipeId) {
  const plans = await MealPlan.find({ userId }).lean();
  return plans.some((plan) =>
    Object.values(plan.meals ?? {}).some((meal) => !meal.cookedAt && meal.recipeId.toString() === recipeId),
  );
}
