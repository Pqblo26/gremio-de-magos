import { DATA } from './data.js';
import { pasarAnos, completarTitulares, subirXp, INTENTOS } from './viaje.js';

export function disponible(e,o) {
  return !!o && e.oro + (o.oro || 0) >= 0 && (!o.intentos || e.intentos < INTENTOS);
}

export function elegirCarta(e,indice) {
  if (e.fase !== 'cartas' || e.cartas?.[e.era]) return false;
  const capitulo = DATA.cartasViaje[e.era], o = capitulo?.opciones[indice];
  if (!disponible(e,o)) return false;
  const frases = [o.nombre + '. ' + o.efecto + '.'];
  e.oro += o.oro || 0;
  e.intentos += o.intentos || 0;
  if (o.anos) frases.push(...pasarAnos(e,o.anos));
  if (o.xp) subirXp(e,e.grupo.map(m => m.id),o.xp);
  for (const m of e.grupo) {
    for (const [k,v] of Object.entries(o.extra || {})) m.extra[k] = (m.extra[k] || 0) + v;
  }
  completarTitulares(e);
  e.cartas ??= {};
  e.cartas[e.era] = { ano:e.anos, indice };
  e.fase = 'mapa';
  e.aviso = frases.join(' ');
  return true;
}

export function decision(e,i) {
  return DATA.cartasViaje[i]?.opciones[e.cartas?.[i]?.indice];
}
