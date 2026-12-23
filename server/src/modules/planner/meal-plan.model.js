import mongoose from 'mongoose';

const mealSchema = new mongoose.Schema(
  {
    recipeId: { type: mongoose.Schema.Types.ObjectId, required: true },
    recipeName: { type: String, required: true }, // keeps cooked meals readable if the recipe is deleted
    servings: { type: Number, required: true, min: 1 },
    cookedAt: { type: Date, default: null },
  },
  { _id: false },
);

const mealPlanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  weekStart: { type: String, required: true },
  // Keyed by "day-slot", such as "0-dinner" for Monday, so a slot can only ever hold one meal.
  meals: { type: Map, of: mealSchema, default: {} },
});

mealPlanSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

export const MealPlan = mongoose.model('MealPlan', mealPlanSchema);
