import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: { JWT_SECRET: 'test-only-secret-that-is-at-least-32-characters' },
    globalSetup: ['./tests/globalSetup.js'],
    setupFiles: ['./tests/setup.js'],
    // The first run downloads a MongoDB binary, which can take a while.
    hookTimeout: 120000,
  },
});
