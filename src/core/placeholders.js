// Sprites provisionales: se generan a partir de una cuadrícula y la paleta 'aspecto'
// de cada personaje. Cuando Pablo ponga un PNG en public/assets/sprites y lo apunte en
// src/data/sprites.json, se usará ese PNG en lugar de esto.
import { pixelar } from './pantalla.js';

const HUMANO = [
  '...HHHHHH...',
  '..HHHHHHHH..',
  '.HHSSSSSSHH.',
  '.HHSESSESHH.',
  '.HHSSSSSSHH.',
  'HH.SSSSSS.HH',
  'H..RRAARR..H',
  '..RRRAARRR..',
  '.SRRRRRRRRS.',
  '..RRRRRRRR..',
  '..RRRRRRRR..',
  '..RRRRRRRR..',
  '...BB..BB...',
  '...BB..BB...',
];
const ELFO = HUMANO.map((r, i) => (i === 3 ? 'SHHSESSESHHS' : r));
const ENANO = [
  '............',
  '............',
  '...HHHHHH...',
  '..HSSSSSSH..',
  '..HSESSESH..',
  '..HHSSSSHH..',
  '.HHHHHHHHHH.',
  'SRRHHAAHHRRS',
  'SRRRRAARRRRS',
  '.RRRRRRRRRR.',
  '.RRRRRRRRRR.',
  '.RRRRRRRRRR.',
  '..BBB..BBB..',
  '..BBB..BBB..',
];
// Demonio: como un humano pero con cuernos (color K).
const DEMONIO = HUMANO.map((r, i) => (i === 0 ? '.K.HHHHHH.K.' : i === 1 ? '.KHHHHHHHHK.' : r));
const PLANTILLAS = { humano: HUMANO, elfo: ELFO, enano: ENANO, demonio: DEMONIO };

export const SPRITE_W = 12;
export const SPRITE_H = 14;

/** Crea una textura de Phaser con el placeholder de un personaje. */
export function crearPlaceholder(scene, key, aspecto) {
  const grid = PLANTILLAS[aspecto?.plantilla] || HUMANO;
  const tex = scene.textures.createCanvas(key, SPRITE_W, SPRITE_H);
  const ctx = tex.getContext();
  grid.forEach((fila, y) => {
    [...fila].forEach((ch, x) => {
      const color = aspecto?.[ch] || (ch === 'K' ? '#d9cfb8' : null);
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    });
  });
  tex.refresh();
  pixelar(tex); // NEAREST: píxeles nítidos
}

/** Cristal del sello (placeholder). */
export function crearSello(scene, key, color) {
  // Cristal tallado de 24×36 con aro de oro: facetas claras a la izquierda y oscuras a la derecha
  const W = 24, H = 36, tex = scene.textures.createCanvas(key, W, H), ctx = tex.getContext();
  const base = parseInt(color.slice(1), 16);
  const c = (t) => { const f = (d) => { const v = (base >> d) & 255; return Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)); }; return `rgb(${f(16)},${f(8)},${f(0)})`; };
  const p = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  const medio = (y) => (y < 11 ? Math.round(y * 0.86) : Math.round((H - 1 - y) * 0.385)); // media anchura de cada fila
  for (let y = 0; y < H; y++) { const m = medio(y) + 1; p(12 - m, y, m * 2, 1, '#1c1420'); }
  for (let y = 1; y < H - 2; y++) {
    const m = medio(y), alto = y < 11;
    for (let x = -m; x < m; x++) {
      const k = (x + 0.5) / Math.max(1, m);
      let t = k < -0.42 ? (alto ? 0.5 : 0.18) : k < 0.3 ? (alto ? 0.28 : 0) : (alto ? -0.12 : -0.42);
      if (y === 11 || y === 10) t += 0.3;
      if (k < -0.42 && k > -0.42 - 1.4 / Math.max(1, m)) t += 0.3;
      if (y > 26) t -= 0.12;
      p(12 + x, y, 1, 1, c(Math.max(-0.7, Math.min(0.9, t))));
    }
  }
  p(7, 5, 1, 4, '#ffffff'); p(8, 4, 1, 2, '#ffffff'); p(6, 13, 1, 5, c(0.85)); p(14, 14, 1, 6, c(0.35));
  // Aro de oro que lo sujeta
  for (const [y, col] of [[20, '#3a2010'], [21, '#ffe29a'], [22, '#d9a441'], [23, '#8a5a1c'], [24, '#3a2010']]) p(4, y, 16, 1, col);
  p(3, 21, 1, 3, '#3a2010'); p(20, 21, 1, 3, '#3a2010');
  p(10, 20, 4, 5, '#3a2010'); p(11, 21, 2, 3, c(0.7)); p(11, 21, 1, 1, '#ffffff');
  tex.refresh();
  pixelar(tex);
}
