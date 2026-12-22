// Piezas comunes de la interfaz de los combates: el listón de cuero de arriba y el lugar de cada batalla.
import { SOBRA } from './pantalla.js';
import { COL, zona, P_UI } from './ui.js';

/** Banda de cuero con filo de oro pegada al borde superior y placa central para el reloj o la ronda. */
export function listonHUD(scene, alto, placa = 300) {
  const g = scene.add.graphics().setDepth(20), P = P_UI;
  const { x: X, y: Y, w: W } = SOBRA;
  g.fillStyle(0x120a06, 0.3).fillRect(X, alto + 4, W, 4);
  g.fillStyle(0x24130c, 1).fillRect(X, Y, W, alto + 4 - Y).fillStyle(COL.cuero, 1).fillRect(X, Y, W, alto - 4 - Y);
  g.fillStyle(0x6f4a30, 1).fillRect(X, 0, W, P).fillStyle(0x4a2e1e, 1).fillRect(X, alto - 10, W, 6);
  g.fillStyle(0xe2b04a, 1).fillRect(X, alto - 2, W, P).fillStyle(0xa8702a, 1).fillRect(X, alto, W, P);
  // Costuras
  g.fillStyle(0x7d5638, 1);
  for (let x = X + 8; x < X + W; x += 16) g.fillRect(x, 4, 8, P);
  zona(g, X, Y, W, alto - Y, COL.cuero);
  if (placa) {
    const x = 640 - placa / 2, h = alto + 8;
    g.fillStyle(0x24130c, 1).fillRect(x - 2, 0, placa + 4, h - 2).fillRect(x + 4, h - 2, placa - 8, 4);
    g.fillStyle(0xd9a441, 1).fillRect(x, 0, placa, h - 4).fillRect(x + 6, h - 4, placa - 12, 4);
    g.fillStyle(0x24130c, 1).fillRect(x + 4, 0, placa - 8, h - 6);
    g.fillStyle(0x2c1b12, 1).fillRect(x + 6, 0, placa - 12, h - 8);
    zona(g, x, 0, placa, h, 0x2c1b12);
  }
  return g;
}

const huella = (s) => [...String(s || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Escenario de una batalla por turnos según el modo, la era, la aldea o el rival. */
export function campoDe(cfg) {
  const { modo, arena = {} } = cfg;
  if (modo === 'viaje') return ['sur', 'bosque', 'paramo', 'nieve'][Math.min(3, arena.era ?? 0)];
  if (modo === 'torre') return 'torre';
  if (modo === 'semanal') return 'semanal';
  if (modo === 'copa' || modo === 'duelo') return 'coliseo';
  if (arena.casa) return ['aldea', 'aldea', 'patio', 'patio', 'coliseo', 'capital'][arena.fase ?? 0] || 'patio';
  if (modo === 'historia' || modo === 'amistoso') return ['patio', 'capital', 'coliseo', 'sur', 'bosque', 'nieve'][huella(cfg.rival?.nombre) % 6];
  return 'patio';
}
