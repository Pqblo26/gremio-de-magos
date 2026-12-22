// Medallas redondas de pixel art del Viaje y del Examen. El mapa vivo está en interfaz/mundo.js.
import { zona } from './ui.js';

/** Medalla redonda de pixel art. dibujo: 'v' (hecho), 'x' (jefe) o nada. r en píxeles de interfaz de 2. */
export function medalla(g, x, y, r, color, dibujo = '') {
  const disco = (c, k) => {
    g.fillStyle(c, 1);
    for (let i = -k; i < k; i++) {
      const w = Math.round(Math.sqrt(k * k - (i + 0.5) * (i + 0.5)));
      g.fillRect(x - w * 2, y + i * 2, w * 4, 2);
    }
  };
  disco(0x2a2042, r); disco(0xf2d48a, r - 1); disco(0x5a3418, r - 2); disco(color, Math.max(1, r - 3));
  zona(g, x - r * 2, y - r * 2, r * 4, r * 4, color);
  if (r >= 6) g.fillStyle(0xffffff, 0.55).fillRect(x - (r - 5) * 2, y - (r - 4) * 2, 4, 2);
  g.fillStyle(dibujo === 'x' ? 0xffe9c0 : 0x5a3418, 1);
  if (dibujo === 'x') for (const d of [-3, -2, -1, 0, 1, 2]) g.fillRect(x + d * 2, y + d * 2, 2, 2).fillRect(x + d * 2, y - (d + 1) * 2, 2, 2);
  if (dibujo === 'v') for (const [a, b] of [[-3, -1], [-2, 0], [-1, 1], [0, 0], [1, -1], [2, -2]]) g.fillRect(x + a * 2, y + b * 2, 2, 4);
  return g;
}
