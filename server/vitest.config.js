import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    testTimeout: 20_000,
    // The first run downloads a MongoDB binary, which can take a few minutes.
    hookTimeout: 300_000,
    fileParallelism: false,
  },
});
