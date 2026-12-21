import fragua from '../data/puebloViaje.json';
import { completarTitulares, pasarAnos } from './viaje.js';

export { fragua };

export function puedeElegir(e, indice) {
  const opcion = fragua.opciones[indice];
  return e.fase === 'pueblo' && e.fragua?.[e.era] == null && !!opcion
    && e.grupo.length > 0 && e.oro + opcion.oro >= 0;
}

export function efectoFragua(o) {
  if (o.defensa) return `−${-o.oro} de oro · +${o.defensa} de defensa al grupo actual`;
  return `+${o.anos} año de viaje · +${o.oro} de oro`;
}

export function elegirFragua(e, indice) {
  if (!puedeElegir(e, indice)) return false;
  const o = fragua.opciones[indice];
  e.oro += o.oro;
  const frases = pasarAnos(e, o.anos);
  if (o.defensa) {
    for (const m of e.grupo) m.extra.defensa = (m.extra.defensa || 0) + o.defensa;
  }
  completarTitulares(e);
  e.fragua ??= {};
  e.fragua[e.era] = indice;
  e.aviso = [o.nombre + ' · ' + efectoFragua(o), ...frases.slice(1)].join(' ');
  return true;
}
