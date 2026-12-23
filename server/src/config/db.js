import mongoose from 'mongoose';

export async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  // Wait for indexes: the unique email rule must exist before we accept sign-ups.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

export const disconnectDb = () => mongoose.disconnect();

export async function isDbHealthy() {
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.connected) return false;
  try {
    await mongoose.connection.db.admin().command({ ping: 1 }, { timeoutMS: 2000 });
    return true;
  } catch {
    return false;
  }
}
