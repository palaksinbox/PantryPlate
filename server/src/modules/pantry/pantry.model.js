import mongoose from 'mongoose';

const pantryEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ingredientKey: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0.5 },
    expiryDate: { type: String, default: null },
  },
  { timestamps: true },
);

pantryEntrySchema.index({ userId: 1, ingredientKey: 1, expiryDate: 1 }, { unique: true });

export const PantryEntry = mongoose.model('PantryEntry', pantryEntrySchema);
