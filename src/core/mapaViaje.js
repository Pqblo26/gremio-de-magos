// Mapa del Viaje: el camino pintado en fondo_mapa (640×360, se ve al doble), sus paradas y las medallas.
import { texturaFondo, prolongar } from './fondos.js';
import { zona } from './ui.js';

// Curva del camino en píxeles del dibujo. El tercer dato marca una parada; cada cuatro paradas hay un jefe.
const CAMINO = [
  [325, 118, 1], [343, 98], [345, 70, 1], [330, 45], [300, 32, 1], [232, 31, 1],
  [165, 33], [105, 60, 1], [65, 110], [42, 160, 1], [32, 210], [55, 272, 1], [100, 292], [165, 292, 1],
  [215, 275], [240, 235], [262, 185], [285, 165], [292, 195], [315, 228], [350, 243],
  [395, 236, 1], [440, 216, 1], [488, 214, 1], [506, 195], [508, 166, 1],
  [508, 205], [530, 248], [560, 262, 1], [586, 248, 1], [600, 215, 1], [598, 170, 1],
];
const PARADAS = CAMINO.map((p, i) => (p[2] ? i : -1)).filter((i) => i >= 0);

/** Posición en pantalla de la parada i (0-15). */
export function posNodo(i) {
  const [x, y] = CAMINO[PARADAS[Math.max(0, Math.min(PARADAS.length - 1, i))]];
  return [x * 2, y * 2];
}

/** Puntos en pantalla, a distancias parecidas, para ir de la parada a a la parada b siguiendo el camino. */
export function tramo(a, b) {
  const puntos = CAMINO.slice(PARADAS[a], PARADAS[Math.min(b, PARADAS.length - 1)] + 1);
  const res = [];
  for (let i = 0; i + 1 < puntos.length; i++) {
    const p0 = puntos[Math.max(0, i - 1)], p1 = puntos[i], p2 = puntos[i + 1], p3 = puntos[Math.min(puntos.length - 1, i + 2)];
    const n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      // Catmull-Rom: pasa por todos los puntos con una curva suave
      const f = (d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t ** 3);
      res.push([f(0) * 2, f(1) * 2]);
    }
  }
  const u = puntos[puntos.length - 1];
  res.push([u[0] * 2, u[1] * 2]);
  return res;
}

export const dibujarMapa = (scene) => prolongar(scene, scene.add.image(0, 0, texturaFondo(scene, 'fondo_mapa')).setOrigin(0).setScale(2));

/** Medalla redonda de pixel art. dibujo: 'v' (hecho), 'x' (jefe) o nada. r en píxeles de interfaz de 2. */
export function medalla(g, x, y, r, color, dibujo = '') {
  const disco = (c, k) => {
    g.fillStyle(c, 1);
    for (let i = -k; i < k; i++) {
      const w = Math.round(Math.sqrt(k * k - (i + 0.5) * (i + 0.5)));
      g.fillRect(x - w * 2, y + i * 2, w * 4, 2);
    }
  };
  disco(0x24130c, r); disco(0xf2d48a, r - 1); disco(0x5a3418, r - 2); disco(color, Math.max(1, r - 3));
  zona(g, x - r * 2, y - r * 2, r * 4, r * 4, color);
  if (r >= 6) g.fillStyle(0xffffff, 0.55).fillRect(x - (r - 5) * 2, y - (r - 4) * 2, 4, 2);
  g.fillStyle(dibujo === 'x' ? 0xffe9c0 : 0x5a3418, 1);
  if (dibujo === 'x') for (const d of [-3, -2, -1, 0, 1, 2]) g.fillRect(x + d * 2, y + d * 2, 2, 2).fillRect(x + d * 2, y - (d + 1) * 2, 2, 2);
  if (dibujo === 'v') for (const [a, b] of [[-3, -1], [-2, 0], [-1, 1], [0, 0], [1, -1], [2, -2]]) g.fillRect(x + a * 2, y + b * 2, 2, 4);
  return g;
}
