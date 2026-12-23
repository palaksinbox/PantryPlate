import mongoose from 'mongoose';

const recipeSchema = new mongoose.Schema(
  {
    // null means a preloaded recipe: everyone can read it and nobody can change it.
    ownerId: { type: mongoose.Schema.Types.ObjectId, default: null, index: true },
    slug: { type: String },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    servings: { type: Number, required: true, min: 1 },
    minutes: { type: Number, required: true, min: 1 },
    // Embedded because a recipe is always read as a whole.
    ingredients: [
      {
        _id: false,
        ingredientKey: { type: String, required: true },
        quantity: { type: Number, required: true, min: 0 },
      },
    ],
    steps: [String],
  },
  { timestamps: true },
);

// Only preloaded recipes have a slug. It stops them being added twice.
recipeSchema.index({ slug: 1 }, { unique: true, partialFilterExpression: { slug: { $type: 'string' } } });

export const Recipe = mongoose.model('Recipe', recipeSchema);
