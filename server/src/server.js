import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { loadEnv } from './config/env.js';
import { seedRecipes } from './modules/recipes/recipe.seed.js';

const CLIENT_DIR = fileURLToPath(new URL('../../client/dist', import.meta.url));

async function start() {
  const env = loadEnv();
  const isProduction = env.NODE_ENV === 'production';
  // In production one server sends both the API and the built React app. In development Vite does that.
  if (isProduction && !existsSync(CLIENT_DIR)) throw new Error('The client is not built. Run "npm run build" first.');
  const app = createApp({
    jwtSecret: env.JWT_SECRET,
    isProduction,
    clientDir: isProduction ? CLIENT_DIR : undefined,
  });
  await connectDb(env.MONGODB_URI);
  await seedRecipes();

  const server = app.listen(env.PORT, (err) => {
    if (err) return fail(err);
    console.log(`API ready on port ${env.PORT}`);
  });

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      await disconnectDb();
      console.log('Stopped cleanly.');
      process.exit(0);
    });
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

function fail(err) {
  console.error(`Could not start: ${err.message}`);
  process.exit(1);
}

start().catch(fail);
