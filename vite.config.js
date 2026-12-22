import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';

// Música: public/musica/titulo.mp3 suena en la pista «titulo», y así con todas (ver LEEME.md)
const musica = Object.fromEntries(readdirSync(new URL('./public/musica/', import.meta.url))
  .filter((f) => /\.(mp3|ogg|m4a)$/i.test(f))
  .map((f) => [f.replace(/\.[^.]+$/, '').toLowerCase(), f]));

// base './' para que funcione en GitHub Pages y en cualquier subcarpeta
export default defineConfig({
  base: './',
  define: { __MUSICA__: JSON.stringify(musica) },
  build: { chunkSizeWarningLimit: 2000 },
});
