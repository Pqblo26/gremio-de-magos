import { DATA, esDeLaObra } from './data.js';
import { altas } from './trayectorias.js';

export function candidatos(e) {
  const bases = new Set(e.plantel.filter(id => esDeLaObra(DATA.personajes[id])).map(id => DATA.personajes[id].base));
  return Object.keys(DATA.personajes).filter(id => !id.endsWith('_inicio') && esDeLaObra(DATA.personajes[id]) &&
    !bases.has(DATA.personajes[id].base));
}

export function condiciones(e,id) {
  const c = DATA.personajes[id];
  const regla = DATA.busqueda[c.rareza];
  const contacto = e.plantel.find(p => DATA.vinculos.some(v => {
    const base = DATA.personajes[p].base;
    return (v.a === c.base && v.b === base) || (v.b === c.base && v.a === base);
  }));
  return { ...regla, contacto, jornadas:regla.jornadas - (contacto ? 1 : 0) };
}

export function buscar(e,id) {
  if (e.busqueda || !candidatos(e).includes(id) || e.oferta?.includes(id)) return false;
  const r = condiciones(e,id);
  if (e.aldea.edificios.posada < r.posada) return false;
  e.busqueda = { id, restantes:r.jornadas, ...r };
  return true;
}

export function revisarBusqueda(e) {
  if (e.busqueda && !candidatos(e).includes(e.busqueda.id)) delete e.busqueda;
}

export function avanzarBusqueda(e) {
  revisarBusqueda(e);
  const b = e.busqueda;
  if (b && b.restantes > 0 && --b.restantes === 0) return DATA.personajes[b.id].nombre;
  return null;
}

export function fichar(e) {
  revisarBusqueda(e);
  const b = e.busqueda;
  if (!b || b.restantes > 0 || e.oro < b.precio || e.oferta?.includes(b.id)) return false;
  e.oro -= b.precio;
  e.plantel.push(b.id);
  altas(e);
  delete e.busqueda;
  return true;
}
