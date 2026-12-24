// El lugar de cada batalla por turnos.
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
