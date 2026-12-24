import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// User GitHub Pages site (maxchu0523.github.io) is served at the domain root,
// so no base subpath is needed.
export default defineConfig({
  base: '/',
  plugins: [react()],
  // Two pages: the motorcycle game at / and the portfolio at /work/.
  build: {
    rollupOptions: { input: { ride: 'index.html', work: 'work/index.html' } },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
