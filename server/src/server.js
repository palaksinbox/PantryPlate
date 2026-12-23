import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { loadEnv } from './config/env.js';
import { seedRecipes } from './modules/recipes/recipe.seed.js';

async function start() {
  const env = loadEnv();
  const app = createApp({ jwtSecret: env.JWT_SECRET, isProduction: env.NODE_ENV === 'production' });
  await connectDb(env.MONGODB_URI);
  await seedRecipes();

  const server = app.listen(env.PORT, (err) => {
    if (err) return fail(err);
    console.log(`API ready on http://localhost:${env.PORT}`);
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
