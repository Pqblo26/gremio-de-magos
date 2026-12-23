// Nombres y colores de rareza y puesto, y la media de una carta.
import { DATA, media } from './data.js';

export const ROL = { vanguardia: 'Vanguardia', media: 'Línea media', retaguardia: 'Retaguardia' };
export const RAREZA = {
  bronce: { nombre: 'Bronce', color: '#c08a5a', col: 0xc08a5a },
  plata: { nombre: 'Plata', color: '#c8d0e0', col: 0xc8d0e0 },
  oro: { nombre: 'Oro', color: '#e8bd5e', col: 0xffc93c },
  leyenda: { nombre: 'Leyenda', color: '#d48af0', col: 0xd48af0 },
};

/** Media de una carta teniendo en cuenta su nivel en la run (+8 % por nivel). */
export function mediaCon(id, nivel = 0, extra = null) {
  const base = DATA.personajes[id].stats;
  const s = extra ? Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v + (extra[k] || 0)])) : base;
  return Math.min(99, Math.round(media(s) * (1 + 0.08 * nivel)));
}

/** Texto corto con las habilidades de una carta (para tarjetas grandes). */
export function resumenHabilidades(id, habilidades) {
  const carta = DATA.personajes[id];
  const hs = (habilidades || carta.habilidades).map((h) => DATA.habilidades[h].nombre).join(', ');
  const f = carta.firma ? ` · Firma: ${DATA.habilidades[carta.firma].nombre}` : '';
  return hs + f;
}
