// La aldea del modo Historia (el "estadio" de PokeSoccer): crece de ruinas a capital.
// Lógica pura: habitantes, edificios, fases y los bonos que dan en el resto del juego.
import { DATA } from './data.js';

export const EDIFICIOS = DATA.aldea.edificios;
export const FASES = DATA.aldea.fases;
export const NIVEL_MAX = 6;

export function aldeaNueva() {
  return { habitantes: 0, fase: 0, edificios: Object.fromEntries(EDIFICIOS.map((b) => [b.id, 0])) };
}

/** Asegura que una partida guardada antigua tenga aldea. */
export function asegurarAldea(e) {
  if (!e.aldea) e.aldea = aldeaNueva();
  for (const b of EDIFICIOS) if (e.aldea.edificios[b.id] === undefined) e.aldea.edificios[b.id] = 0;
  return e.aldea;
}

export const nivel = (a, id) => a.edificios[id] || 0;
export const sumaNiveles = (a) => Object.values(a.edificios).reduce((s, n) => s + n, 0);

/** Nivel máximo de cada edificio en la fase actual (en ruinas ya se puede levantar el nivel 1). */
export const nivelMaximo = (a) => Math.min(NIVEL_MAX, a.fase + 1);

export function costeMejora(a, id) {
  const b = EDIFICIOS.find((x) => x.id === id);
  const n = nivel(a, id);
  return Math.round((b.coste * Math.pow(n + 1, 1.75)) / 10) * 10;
}

export function puedeMejorar(a, id, oro) {
  return nivel(a, id) < nivelMaximo(a) && oro >= costeMejora(a, id);
}

/** Si se cumplen habitantes y niveles, sube de fase. Devuelve el nombre de la nueva fase o null. */
export function comprobarFase(a) {
  let subio = null;
  while (a.fase < FASES.length - 1) {
    const sig = FASES[a.fase + 1];
    if (a.habitantes >= sig.habitantes && sumaNiveles(a) >= sig.niveles) { a.fase++; subio = sig.nombre; } else break;
  }
  return subio;
}

/** Lo que falta para la siguiente fase. */
export function faltaParaFase(a) {
  const sig = FASES[a.fase + 1];
  if (!sig) return null;
  return { nombre: sig.nombre, habitantes: Math.max(0, sig.habitantes - a.habitantes), niveles: Math.max(0, sig.niveles - sumaNiveles(a)) };
}

/** Habitantes y oro que trae una jornada. resultado: 'L' | 'R' | 'empate'. */
export function ingresosJornada(a, resultado, local) {
  const res = resultado === 'L' ? 1.5 : resultado === 'empate' ? 1.1 : 0.8;
  const habitantes = Math.round((30 + 40 * nivel(a, 'plaza')) * (1 + 0.15 * a.fase) * res * (local ? 1.2 : 1));
  const mercado = Math.round(14 * nivel(a, 'plaza') * (1 + 0.2 * a.fase));
  // Taquilla: en casa, el público de la aldea paga la entrada.
  const taquilla = local ? Math.min(280, Math.floor(a.habitantes / 65)) : 0;
  return { habitantes, oro: mercado + taquilla, mercado, taquilla };
}

// ===== Bonos para el resto del juego =====
export const bonoSello = (a, local) => (local ? 1 + 0.08 * nivel(a, 'murallas') : 1);
export const bonoCoste = (a) => 1 - 0.05 * nivel(a, 'biblioteca');
export const puntosEntreno = (a) => DATA.aldea.foco[nivel(a, 'entreno')];
export const vidaEntreno = (a) => DATA.aldea.vida[nivel(a, 'entreno')];
export const descuentoComida = (a) => 1 - 0.08 * nivel(a, 'iglesia');

/** Probabilidades del carruaje según la posada. */
export function probCarruaje(a) {
  const n = nivel(a, 'posada');
  const leyenda = 0.005 + 0.004 * n, oro = 0.07 + 0.02 * n, plata = 0.33 + 0.03 * n;
  return { leyenda, oro, plata, bronce: Math.max(0, 1 - leyenda - oro - plata) };
}

/** Texto del efecto de un edificio con un nivel dado. */
export function efecto(id, n) {
  switch (id) {
    case 'plaza': return `+${40 * n} habitantes, +${14 * n} oro/jornada`;
    case 'posada': {
      const p = probCarruaje({ edificios: { posada: n } });
      return `Carruaje: oro ${Math.round(p.oro * 100)} %, leyenda ${(p.leyenda * 100).toFixed(1).replace('.', ',')} %`;
    }
    case 'entreno': return `Entreno +${DATA.aldea.foco[n].toLocaleString('es-ES')} · Vida +${DATA.aldea.vida[n].toLocaleString('es-ES')}`;
    case 'iglesia': return `Comidas un ${8 * n} % más baratas`;
    case 'murallas': return `Sello +${8 * n} % de vida en casa`;
    case 'biblioteca': return `Hechizos un ${5 * n} % más baratos`;
    default: return '';
  }
}
