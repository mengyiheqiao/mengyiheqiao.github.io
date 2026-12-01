import { defineConfig } from 'vite';

export default defineConfig({
  base: '/music/',
  build: {
    outDir: '../source/music',
    emptyOutDir: true,
    target: 'es2020'
  }
});
