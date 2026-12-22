// Escudos de gremio en pixel art (16 × 18): forma de blasón, color del gremio y un símbolo
// elegido a partir del nombre, para que cada gremio tenga siempre el mismo.
import { pixelar } from './pantalla.js';

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
const K = 0x1c1426;
const CREMA = 0xf2e8d0;
const ORO = 0xf0d070;

/** Ancho ocupado por cada fila del blasón: [desde, hasta] incluidos. */
const FORMA = [
  [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14],
  [2, 13], [2, 13], [3, 12], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8],
];

// Símbolos de 7 × 7 ('#' = píxel)
const SIMBOLOS = {
  estrella: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
  llama: ['...#...', '..##...', '..###..', '.####..', '.##.##.', '.#...#.', '..###..'],
  hoja: ['....##.', '...###.', '..####.', '.####..', '.###...', '.#.....', '#......'],
  luna: ['..###..', '.##....', '##.....', '##.....', '##.....', '.##....', '..###..'],
  espada: ['...#...', '...#...', '...#...', '...#...', '.#####.', '...#...', '...#...'],
  ojo: ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......'],
  copo: ['#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'],
  rayo: ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '.##....'],
  corona: ['.......', '#..#..#', '##.#.##', '#######', '#######', '.......', '.......'],
  flor: ['..#.#..', '.#####.', '##.#.##', '.#####.', '..#.#..', '...#...', '..###..'],
  torre: ['#.#.#.#', '#######', '.#####.', '.##.##.', '.#####.', '.#####.', '#######'],
  arbol: ['..###..', '.#####.', '#######', '.#####.', '...#...', '...#...', '..###..'],
};
const LISTA = Object.keys(SIMBOLOS);

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const aNum = (c) => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c);
function tono(c, t) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

/**
 * Devuelve la clave de textura del escudo de un gremio.
 * opts.propio: el gremio del jugador, con ribete dorado y estrella.
 */
export function escudo(scene, nombre, color = '#4a6ad0', opts = {}) {
  const simbolo = opts.simbolo || (opts.propio ? 'estrella' : LISTA[hash(nombre) % LISTA.length]);
  const k = `esc_${simbolo}_${aNum(color).toString(16)}_${opts.propio ? 1 : 0}`;
  if (scene.textures.exists(k)) return k;
  const tex = scene.textures.createCanvas(k, 16, 18);
  const ctx = tex.getContext();
  const px = (x, y, c) => { ctx.fillStyle = hex(c); ctx.fillRect(x, y, 1, 1); };
  const base = aNum(color);
  const ribete = opts.propio ? ORO : tono(base, -0.45);
  // Contorno: cada píxel de la forma con un vecino fuera de ella
  const dentro = (x, y) => y >= 0 && y < FORMA.length && x >= FORMA[y][0] && x <= FORMA[y][1];
  for (let y = 0; y < 18; y++) {
    for (let x = 0; x < 16; x++) {
      if (!dentro(x, y)) continue;
      const borde = !dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1);
      const borde2 = !borde && (!dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 2) || !dentro(x, y + 2) || !dentro(x - 2, y) || !dentro(x + 2, y));
      let c = borde ? K : borde2 ? ribete : base;
      // Luz arriba a la izquierda, sombra abajo a la derecha
      if (!borde && !borde2) c = x < 8 && y < 9 ? tono(base, 0.12) : x >= 8 && y >= 9 ? tono(base, -0.18) : base;
      px(x, y, c);
    }
  }
  // Símbolo centrado
  const s = SIMBOLOS[simbolo];
  const sc = opts.propio ? ORO : CREMA;
  s.forEach((fila, j) => [...fila].forEach((ch, i) => { if (ch === '#') px(4 + i, 4 + j, sc); }));
  tex.refresh();
  pixelar(tex);
  return k;
}

/** Color del gremio del jugador. */
export const COLOR_PROPIO = '#3f5fc0';
