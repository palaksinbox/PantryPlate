import mongoose from 'mongoose';

/** Ingredients a user added. The shared ones live in pantry.ingredients.js. */
const ingredientSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    nameLower: { type: String, required: true },
    unit: { type: String, enum: ['g', 'ml', 'piece'], required: true },
  },
  { timestamps: true },
);

ingredientSchema.index({ userId: 1, nameLower: 1 }, { unique: true });

export const Ingredient = mongoose.model('Ingredient', ingredientSchema);
