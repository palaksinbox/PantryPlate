import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // The browser sees one origin, so cookies work without any CORS setup.
    proxy: { '/api': 'http://127.0.0.1:4000' },
  },
  test: { environment: 'jsdom' },
});
