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
  const medias = e.titulares.map(t => mediaCon(t, e.mods[t]?.nivel, e.mods[t]?.extra));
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

export function tecnicas(e, id) {
  return e.mods[id]?.habilidades ?? DATA.personajes[id].habilidades;
}

// Las técnicas originales se pueden reconstruir también en partidas anteriores.
export function reserva(e, id) {
  const activas = tecnicas(e,id);
  const conocidas = new Set([...DATA.personajes[id].habilidades, ...(e.mods[id]?.archivo || [])]);
  return [...conocidas].filter(h => !activas.includes(h));
}

export function sustituir(e, id, indice, nueva) {
  const habilidades = [...tecnicas(e,id)];
  const archivo = [...reserva(e,id).filter(h => h !== nueva), habilidades[indice]];
  habilidades[indice] = nueva;
  e.mods[id] = { ...e.mods[id], habilidades, archivo };
}

export function recuperar(e, id, indice, nueva) {
  if (e.fase !== 'hub' || !e.plantel.includes(id) || !Number.isInteger(indice) ||
      !tecnicas(e,id)[indice] || !reserva(e,id).includes(nueva)) return false;
  sustituir(e,id,indice,nueva);
  return true;
}

export function compararCopia(e, id, indice) {
  if (e.fase !== 'copiarUnidad' || !e.plantel.includes(id) || !e.ofertas?.includes(e.hechizo)) return null;
  const actuales = tecnicas(e, id);
  if (!Number.isInteger(indice) || !actuales[indice] || actuales.includes(e.hechizo) || reserva(e,id).includes(e.hechizo)) return null;
  return { id, indice, pierde: actuales[indice], aprende: e.hechizo };
}

export function copiar(e, cambio) {
  const actual = compararCopia(e, cambio.id, cambio.indice);
  if (!actual || actual.pierde !== cambio.pierde || actual.aprende !== cambio.aprende) return false;
  sustituir(e,cambio.id,cambio.indice,cambio.aprende);
  e.hechizo = null;
  return true;
}
