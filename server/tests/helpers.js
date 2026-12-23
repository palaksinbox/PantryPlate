import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { connectDb, disconnectDb } from '../src/config/db.js';

export const JWT_SECRET = 'test-secret-that-is-at-least-32-chars';

/** Runs a real, throwaway MongoDB for one test file and empties it before each test. */
export function useTestDb() {
  let mongo;
  beforeAll(async () => {
    //mongo = await MongoMemoryServer.create();
    mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90_000 } });
    await connectDb(mongo.getUri('plateplan-test'));
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  afterAll(async () => {
    await disconnectDb();
    await mongo?.stop();
  });
}
