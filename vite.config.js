import { defineConfig } from 'vite';

// base './' para que funcione en GitHub Pages y en cualquier subcarpeta
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
