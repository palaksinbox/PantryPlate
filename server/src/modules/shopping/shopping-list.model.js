import mongoose from 'mongoose';

const shoppingListSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  weekStart: { type: String, required: true },
  items: [
    {
      ingredientKey: { type: String, required: true },
      quantity: { type: Number, required: true },
      purchased: { type: Boolean, default: false },
    },
  ],
});

shoppingListSchema.index({ userId: 1, weekStart: 1 }, { unique: true });

export const ShoppingList = mongoose.model('ShoppingList', shoppingListSchema);
