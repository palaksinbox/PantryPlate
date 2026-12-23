import { describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env.js';

const valid = { MONGODB_URI: 'mongodb://localhost/plateplan', JWT_SECRET: 'x'.repeat(32) };

describe('loadEnv', () => {
  it('fills in defaults', () => {
    expect(loadEnv(valid)).toMatchObject({ PORT: 4000, NODE_ENV: 'development' });
  });

  it('names every bad setting without printing its value', () => {
    const load = () => loadEnv({ MONGODB_URI: 'nonsense-uri', JWT_SECRET: 'short-secret' });
    expect(load).toThrow(/MONGODB_URI[\s\S]*JWT_SECRET/);
    expect(load).not.toThrow(/nonsense-uri|short-secret/);
  });
});
