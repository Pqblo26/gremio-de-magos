import { DATA } from './data.js';

export const MAX_PLANTEL = 8;

// Las partidas anteriores al sorteo persistente pueden tener solo la lista visible.
export function conservarOfertas(e) {
  const tipo = e.fase === 'copiarUnidad' ? 'copiar' : e.fase;
  if (!['fichar', 'copiar'].includes(tipo) || !e.ofertas?.length) return false;
  e.ofertasRecompensa ??= {};
  if (e.ofertasRecompensa[tipo]) return false;
  e.ofertasRecompensa[tipo] = e.ofertas;
  return true;
}

// Misma media redondeada que en la preparación. El relevo es hipotético.
export function compararFichaje(e, id, mediaCon) {
  const medias = e.titulares.map(t => mediaCon(t, e.mods[t]?.nivel));
  const suma = medias.reduce((a, b) => a + b, 0);
  const nueva = mediaCon(id);
  return {
    actual: Math.round(suma / medias.length),
    relevos: medias.map(m => Math.round((suma - m + nueva) / medias.length)),
  };
}

export function fichar(e, id) {
  if (e.fase !== 'fichar' || !e.ofertas?.includes(id) || e.plantel.length >= MAX_PLANTEL) return false;
  if (e.plantel.some(t => DATA.personajes[t].base === DATA.personajes[id].base)) return false;
  e.plantel.push(id);
  return true;
}
