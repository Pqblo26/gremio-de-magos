// Escudos de gremio en pixel art (48 × 54): forma, dibujo del campo en dos colores, ribete de metal y un símbolo.
// Los de la liga salen de su ficha en league.json; el del jugador, de lo que elija en «Escudo».
import { pixelar } from './pantalla.js';
import { DATA } from './data.js';

export const ANCHO = 48, ALTO = 54;
const K = [42, 32, 66];
export const COLOR_PROPIO = '#3f5fc0';
const METAL = {
  oro: [[255, 240, 170], [246, 196, 66], [176, 112, 34]],
  plata: [[250, 252, 255], [178, 190, 212], [96, 104, 134]],
  bronce: [[246, 200, 150], [198, 128, 74], [118, 66, 42]],
  negro: [[128, 118, 160], [78, 68, 108], [44, 36, 66]],
};
export const METALES = Object.keys(METAL);

// Medio ancho de cada forma según la altura (v de 0 a 1), medido desde el centro. Negativo = fuera.
const FORMA = {
  clasico: (v) => (v < 0.58 ? 21 : 21 * Math.sqrt(Math.max(0, 1 - ((v - 0.58) / 0.43) ** 1.7))),
  redondo: (v) => 24 * Math.sqrt(Math.max(0, 1 - ((v - 0.5) / 0.5) ** 2)) * 0.96,
  torneo: (v) => (v < 0.12 ? 22 - 30 * (0.12 - v) : v < 0.5 ? 22 - 5 * Math.sin((v - 0.12) / 0.38 * Math.PI) : v < 0.72 ? 22 : 22 * (1 - ((v - 0.72) / 0.29) ** 1.5)),
  punta: (v) => (v < 0.1 ? 12 + 90 * v : v < 0.42 ? 21 : 21 * (1 - (v - 0.42) / 0.59)),
  hexagono: (v) => (v < 0.24 ? 8 + 14 * v / 0.24 : v < 0.74 ? 22 : 22 - 16 * (v - 0.74) / 0.26),
  estandarte: (v) => (v > 1 ? -1 : 20),
};
export const FORMAS = Object.keys(FORMA);
const CORTE = { estandarte: (x, v) => v > 0.8 && Math.abs(x) < (v - 0.8) * 62 - 1 }; // pico del estandarte
export const DIBUJOS = {
  liso: () => false, partido: (x) => x > 0, cuarteles: (x, y) => (x > 0) !== (y > 0), banda: (x, y) => Math.abs(x - y * 0.9) < 7, faja: (x, y) => Math.abs(y) < 8,
  cabrio: (x, y) => { const d = y - Math.abs(x) * 0.8; return d > 0 && d < 10; }, palos: (x) => Math.floor((x + 40) / 7) % 2 === 1, rayos: (x, y) => Math.floor((Math.atan2(y, x) + Math.PI) / (Math.PI / 6)) % 2 === 0, jefe: (x, y) => y < -13,
};

// ===== Símbolos: polígonos en una cuadrícula de 24 × 24. Tono 0 = principal, 1 = hueco, 2 = detalle oscuro =====
const giro = (n, r1, r2, a0 = -Math.PI / 2, x = 12, y = 12) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? r2 : r1, a = a0 + i * Math.PI / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const disco = (x, y, r, ry = r) => Array.from({ length: 28 }, (_, i) => [x + r * Math.cos(i * Math.PI / 14), y + ry * Math.sin(i * Math.PI / 14)]);
const caja = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const gira = (ps, g, x = 12, y = 12) => ps.map(([a, b]) => [x + (a - x) * Math.cos(g) - (b - y) * Math.sin(g), y + (a - x) * Math.sin(g) + (b - y) * Math.cos(g)]);
const espejo = (ps) => ps.map(([a, b]) => [24 - a, b]);
const dos = (ps) => [ps, espejo(ps)];
const espada = [[12, 0], [14, 3], [14, 14], [18, 14], [18, 16.5], [13.5, 16.5], [13.5, 21], [15, 22], [12, 24], [9, 22], [10.5, 21], [10.5, 16.5], [6, 16.5], [6, 14], [10, 14], [10, 3]];
const S = {
  estrella: [[0, giro(5, 12, 5, -Math.PI / 2, 12, 13)]],
  llama: [[0, [[13, 0], [16, 5], [20, 9], [21, 15], [18, 21], [12, 24], [6, 21], [3, 15], [5, 9], [8, 12], [10, 6]]], [1, [[12.5, 11], [16, 16], [15, 20], [12, 22], [9, 20], [8.5, 16]]], [0, [[12, 16], [14, 19], [12, 21.5], [10, 19]]]],
  hoja: [[0, [[22, 1], [22, 9], [18, 17], [10, 20], [6, 18], [2, 23], [1, 22], [5, 16], [4, 11], [9, 5]]], [2, [[19, 4], [20, 5], [6, 18], [5, 17]]]],
  luna: [[0, disco(11, 12, 11.5)], [1, disco(16, 9.5, 9)], [0, giro(4, 4.6, 1.5, 0, 18, 9)]],
  espada: [[0, espada], [2, caja(11.5, 3, 1, 10)]],
  flor: [...Array.from({ length: 6 }, (_, i) => [0, disco(12 + 7 * Math.cos(i * Math.PI / 3), 12 + 7 * Math.sin(i * Math.PI / 3), 4.4)]), [1, disco(12, 12, 4.6)], [0, disco(12, 12, 3)]],
  arbol: [[0, disco(12, 7, 7)], [0, disco(6, 11, 5.4)], [0, disco(18, 11, 5.4)], [0, [[10, 14], [14, 14], [14, 20], [18, 24], [6, 24], [10, 20]]], [2, disco(9, 9, 1.3)], [2, disco(15, 7, 1.3)], [2, disco(13, 12, 1.3)]],
  corona: [[0, [[1, 5], [6.5, 11], [12, 2], [17.5, 11], [23, 5], [21, 17], [3, 17]]], [0, caja(3, 18.5, 18, 3.5)], [0, disco(1.8, 4, 1.8)], [0, disco(22.2, 4, 1.8)], [0, disco(12, 2, 2)], [2, disco(12, 13.5, 1.8)], [2, disco(6.5, 14, 1.2)], [2, disco(17.5, 14, 1.2)]],
  copo: [0, 1, 2].flatMap((i) => [[0, gira(caja(11, 0, 2, 24), i * Math.PI / 3)], ...[0, Math.PI].flatMap((g) => dos([[12, 6.5], [16, 2.5], [17.4, 3.9], [12, 9]]).map((p) => [0, gira(p, i * Math.PI / 3 + g)]))]),
  ojo: [[0, [[0, 12], [6, 6], [12, 4], [18, 6], [24, 12], [18, 18], [12, 20], [6, 18]]], [1, disco(12, 12, 5.4)], [0, disco(12, 12, 3.4)], [1, disco(12, 12, 1.4)]],
  rayo: [[0, [[14, 0], [4, 13], [11, 13], [8, 24], [20, 9], [13, 9], [18, 0]]]],
  torre: [[0, [[4, 1], [8, 1], [8, 4], [10, 4], [10, 1], [14, 1], [14, 4], [16, 4], [16, 1], [20, 1], [20, 8], [18, 10], [19, 24], [5, 24], [6, 10], [4, 8]]], [1, [[10, 24], [10, 18], [12, 16], [14, 18], [14, 24]]], [2, caja(11, 10, 2, 3.5)]],
  halcon: [...dos([[12, 9], [6, 2], [0, 1], [2, 9], [6, 14], [11, 16]]).map((p) => [0, p]), [0, [[12, 2], [15, 5], [15, 14], [17, 22], [12, 19], [7, 22], [9, 14], [9, 5]]], [2, disco(12, 6, 1.2)], ...dos([[2, 4], [9, 12], [8, 13]]).map((p) => [2, p])],
  buho: [[0, [[3, 1], [8, 4], [16, 4], [21, 1], [21, 14], [17, 22], [12, 24], [7, 22], [3, 14]]], [1, disco(8, 9, 3.4)], [1, disco(16, 9, 3.4)], [0, disco(8, 9, 1.4)], [0, disco(16, 9, 1.4)], [2, [[12, 10], [14, 13], [12, 16], [10, 13]]], [2, caja(9, 18, 2, 1)], [2, caja(13, 18, 2, 1)]],
  lirio: [[0, [[12, 0], [16, 6], [14, 13], [14, 24], [10, 24], [10, 13], [8, 6]]], ...dos([[9, 14], [3, 13], [0, 8], [2, 4], [6, 4], [7, 7], [4, 8], [6, 11], [10, 11]]).map((p) => [0, p]), [0, caja(5, 15, 14, 2.5)]],
  montana: [[0, [[0, 22], [9, 4], [14, 13], [17, 8], [24, 22]]], [1, [[9, 4], [12, 10], [10, 9], [8, 11], [6, 10]]], [0, disco(19, 4, 2.6)]],
  farol: [[0, caja(10, 0, 4, 2)], [0, [[6, 6], [12, 2], [18, 6]]], [0, caja(6, 7, 12, 13)], [1, caja(8, 8.5, 8, 10)], [0, [[12, 9], [15, 14], [12, 18], [9, 14]]], [0, caja(4, 21, 16, 3)]],
  espadas: [[0, gira(espada, Math.PI / 4)], [1, gira(caja(8.4, 0, 7.2, 22), -Math.PI / 4)], [0, gira(espada, -Math.PI / 4)]],
  martillo: [[0, gira([[3, 1], [21, 1], [21, 10], [3, 10]], Math.PI / 5)], [0, gira(caja(10.4, 10, 3.2, 14), Math.PI / 5)], [2, gira(caja(6, 1, 1.4, 9), Math.PI / 5)], [2, gira(caja(16.6, 1, 1.4, 9), Math.PI / 5)]],
  sol: [[0, giro(10, 12, 7.4)], [1, disco(12, 12, 6.6)], [0, disco(12, 12, 5.2)]],
  cuervo: [[0, [[0, 7], [5, 3], [10, 3], [13, 7], [20, 11], [24, 20], [18, 18], [16, 21], [10, 19], [6, 14], [5, 9]]], [1, disco(8, 6.2, 1.2)], [2, [[11, 11], [19, 15], [12, 15]]], [0, caja(10, 19, 1.6, 5)], [0, caja(13.4, 20, 1.6, 4)]],
  circulo: [[0, disco(12, 12, 12)], [1, disco(12, 12, 8.6)], [0, giro(3, 8, 3.4)], [1, disco(12, 12, 1.8)]],
  cristal: [[0, [[12, 0], [18, 7], [15, 24], [9, 24], [6, 7]]], [2, [[12, 2], [13, 8], [12, 22], [11, 8]]], ...dos([[4, 10], [7, 14], [8, 24], [4, 22], [1, 15]]).map((p) => [0, p])],
  muro: [[0, [[2, 2], [12, 0], [22, 2], [22, 12], [18, 19], [12, 24], [6, 19], [2, 12]]], [1, [[5, 4.6], [12, 3], [19, 4.6], [19, 11.5], [16, 17], [12, 20.5], [8, 17], [5, 11.5]]], [0, [[12, 5], [17, 6.2], [17, 11], [14.5, 15.6], [12, 18]]]],
  baston: [[0, gira(caja(10.8, 8, 2.4, 16), Math.PI / 6)], [0, disco(16, 6, 6)], [1, disco(16, 6, 3.6)], [0, disco(16, 6, 2)]],
};
export const SIMBOLOS = Object.keys(S);

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
const rgb = (c) => { const n = typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const tono = (c, t) => c.map((v) => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)));
const luz = (c) => (c[0] * 3 + c[1] * 6 + c[2]) / 10;
function dentroDe(ps, x, y) {
  let d = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) { const [xi, yi] = ps[i], [xj, yj] = ps[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) d = !d; }
  return d;
}
const mapas = new Map();
/** Cuadrícula de 24 × 24 del símbolo: 0 vacío, 1 principal, 2 detalle. */
function mapa(id) {
  if (!mapas.has(id)) {
    const m = new Uint8Array(576);
    for (const [k, ps] of S[id] || S.estrella) for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (dentroDe(ps, x + 0.5, y + 0.5)) m[y * 24 + x] = k === 1 ? 0 : k === 2 ? 2 : 1;
    mapas.set(id, m);
  }
  return mapas.get(id);
}

/** Píxeles RGBA de un escudo. o: { color, color2, forma, dibujo, metal, simbolo }. */
export function pixelesEscudo(o) {
  const W = ANCHO, H = ALTO, sale = new Uint8ClampedArray(W * H * 4), forma = FORMA[o.forma] || FORMA.clasico, corte = CORTE[o.forma], c1 = rgb(o.color || COLOR_PROPIO), c2 = rgb(o.color2 || '#f2e8d0'), M = METAL[o.metal] || METAL.plata, dib = DIBUJOS[o.dibujo] || DIBUJOS.liso;
  const den = (x, y) => { const v = (y - 0.5) / (H - 2), dx = x - W / 2 + 0.5; return y >= 1 && y < H - 1 && Math.abs(dx) <= forma(v) && !corte?.(dx, v); };
  // Distancia al borde, para el contorno, el ribete y su bisel
  const dist = new Uint8Array(W * H).fill(9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!den(x, y)) { dist[y * W + x] = 0; continue; }
    for (let r = 1; r <= 6; r++) { let f = false; for (let a = 0; a < 16 && !f; a++) f = !den(Math.round(x + r * Math.cos(a * Math.PI / 8)), Math.round(y + r * Math.sin(a * Math.PI / 8))); if (f) { dist[y * W + x] = r; break; } }
  }
  const pon = (x, y, c) => { const i = (y * W + x) * 4; sale[i] = c[0]; sale[i + 1] = c[1]; sale[i + 2] = c[2]; sale[i + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = dist[y * W + x], dx = x - W / 2 + 0.5, dy = y - H * 0.46;
    if (!d) continue;
    if (d <= 2) { pon(x, y, K); continue; }
    if (d <= 4) { const n = !den(x - 4, y) || !den(x, y - 4) || !den(x - 3, y - 3); pon(x, y, n ? M[d === 3 ? 0 : 1] : M[d === 3 ? 1 : 2]); continue; }
    if (d === 5) { pon(x, y, tono(K, 0.05)); continue; }
    let c = dib(dx, dy) ? c2 : c1;
    const s = (dx + dy * 1.2) / 40; // luz arriba a la izquierda, con trama entre un tono y el siguiente
    const t = s < -0.45 ? 0.22 : s < -0.25 ? ((x + y) % 2 ? 0.22 : 0.08) : s < 0.12 ? 0 : s < 0.32 ? ((x + y) % 2 ? -0.2 : 0) : -0.2;
    c = tono(c, t);
    pon(x, y, c);
  }
  // Símbolo con contorno, luz y sombra
  const m = mapa(o.simbolo), ox = 12, oy = Math.round(H * 0.46) - 12 + (o.forma === 'redondo' ? 2 : 0), lleno = (i, j) => i >= 0 && j >= 0 && i < 24 && j < 24 && m[j * 24 + i];
  const claro = luz(c1) > 175 && (o.dibujo === 'liso' || !o.dibujo || luz(c2) > 175) && o.metal !== 'oro', base = o.metal === 'oro' ? [255, 214, 92] : claro ? [84, 70, 120] : [255, 246, 224];
  for (let j = -2; j < 26; j++) for (let i = -2; i < 26; i++) {
    const x = ox + i, y = oy + j;
    if (lleno(i, j)) { pon(x, y, m[j * 24 + i] === 2 ? tono(base, -0.42) : !lleno(i - 1, j) || !lleno(i, j - 1) ? tono(base, claro ? 0.35 : 0.6) : !lleno(i + 1, j) || !lleno(i, j + 1) || i + j > 27 ? tono(base, -0.2) : base); continue; }
    if (dist[y * W + x] > 2 && (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1) || lleno(i - 1, j - 1) || lleno(i, j - 2))) pon(x, y, K);
  }
  return sale;
}

/**
 * Clave de textura del escudo de un gremio. opts: forma, dibujo, color2, metal y simbolo.
 * Lo que falte sale del nombre, para que cada gremio tenga siempre el mismo. opts.propio: el del jugador.
 */
export function escudo(scene, nombre, color = '#4a6ad0', opts = {}) {
  const suyo = opts.propio ? {} : { ...DATA.liga?.gremios.find((g) => g.nombre === nombre)?.escudo, ...opts };
  const h = hash(nombre), de = (l, n) => l[(h >>> n) % l.length];
  const o = opts.propio
    ? { forma: 'clasico', dibujo: 'liso', metal: 'oro', color2: '#f2e8d0', ...limpio(opts), simbolo: opts.simbolo || 'estrella', color }
    : { forma: de(FORMAS, 3), dibujo: de(Object.keys(DIBUJOS), 7), metal: de(['plata', 'bronce', 'plata', 'negro'], 11), color2: '#' + tono(rgb(color), -0.35).map((v) => v.toString(16).padStart(2, '0')).join(''), ...limpio(suyo), simbolo: suyo.simbolo || de(SIMBOLOS, 0), color: suyo.color || color };
  const k = `esc_${[o.simbolo, o.color, o.color2, o.forma, o.dibujo, o.metal].join('_')}`;
  if (scene.textures.exists(k)) return k;
  const tex = scene.textures.createCanvas(k, ANCHO, ALTO), ctx = tex.getContext();
  ctx.putImageData(new ImageData(pixelesEscudo(o), ANCHO, ALTO), 0, 0);
  tex.refresh();
  pixelar(tex);
  return k;
}
const limpio = (o) => Object.fromEntries(['forma', 'dibujo', 'color2', 'metal'].filter((k) => o[k]).map((k) => [k, o[k]]));
