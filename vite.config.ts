import { defineConfig } from 'vite';

// base: './' makes the build work from any sub-path, including GitHub Pages.
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 2000 // Phaser is ~1.5 MB; that's expected.
  }
});
