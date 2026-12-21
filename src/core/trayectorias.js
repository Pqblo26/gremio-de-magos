import { DATA } from './data.js';
import { edadInicial, nivelEdad } from './viaje.js';

// Se cuentan solo los años y partidos observados. Una variante comparte la edad
// de su base y lleva por separado el historial de participación.
export function altas(e) {
  e.carreras ??= {};
  e.edades ??= {};
  for (const id of e.plantel) {
    const base = DATA.personajes[id].base;
    e.edades[base] ??= edadInicial(id);
    e.carreras[id] ??= { inicio:e.temporada, partidos:0, victorias:0, encargos:0, clases:0 };
  }
}

export function cerrarAnio(e) {
  altas(e);
  for (const base of Object.keys(e.edades)) e.edades[base]++;
}

export function experiencia(e,resultado,regreso) {
  altas(e);
  for (const id of e.titulares) {
    const c = e.carreras[id];
    c.partidos++;
    if (resultado === 'L') c.victorias++;
  }
  for (const id of regreso?.grupo || []) if (e.carreras[id]) e.carreras[id].encargos++;
  if (e.mentor && e.carreras[e.mentor]) e.carreras[e.mentor].clases++;
}

export function trayectoria(e,id) {
  const c = e.carreras[id], carta = DATA.personajes[id], reglas = DATA.mentoria;
  const edad = e.edades[carta.base];
  const veterano = nivelEdad({ id, edad }) < 0;
  const elegible = veterano || c.partidos >= reglas.partidos || e.temporada - c.inicio >= reglas.anos;
  const puntos = reglas.rangos.filter(r => c.partidos >= r.partidos).at(-1).puntos;
  return { ...c, edad, veterano, elegible, puntos, stat:reglas.lecciones[carta.rol] };
}

export function puedeEnsenar(e,id) {
  const fuera = e.encargos?.activo?.grupo || [];
  return e.plantel.includes(id) && e.plantel.length - fuera.length > 5 &&
    !e.titulares.includes(id) && !fuera.includes(id) && trayectoria(e,id).elegible;
}

export function asignar(e,id) {
  if (id && !puedeEnsenar(e,id)) return false;
  e.mentor = id || null;
  return true;
}

export function leccion(e) {
  if (!e.mentor || !e.carreras?.[e.mentor] || !DATA.personajes[e.mentor]) return {};
  const { stat,puntos } = trayectoria(e,e.mentor);
  return { [stat]:puntos };
}
