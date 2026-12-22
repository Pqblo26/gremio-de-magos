import { DATA } from './data.js';
import { ausente } from './encargos.js';
import { formacionPara } from './viaje.js';

const clave = v => v.a + '/' + v.b;
export function estadoVinculo(e,v) {
  const bases = e.titulares.map(id => DATA.personajes[id].base);
  const activo = bases.includes(v.a) && bases.includes(v.b);
  const cartas = [v.a,v.b].map(base => e.plantel.filter(id => DATA.personajes[id].base === base));
  const completo = cartas.every(grupo => grupo.length);
  const libres = cartas.map(grupo => grupo.filter(id => !ausente(e,id)));
  const disponible = libres.every(grupo => grupo.length);
  return { activo, completo, disponible, libres, cartas, victorias:e.lazos?.[clave(v)] || 0 };
}

export function contarVinculos(e) {
  e.lazos ??= {};
  const bases = new Set(e.titulares.map(id => DATA.personajes[id].base));
  for (const v of DATA.vinculos) if (bases.has(v.a) && bases.has(v.b)) {
    e.lazos[clave(v)] = (e.lazos[clave(v)] || 0) + 1;
  }
}

// Conserva las versiones ya alineadas y rellena con suplentes por rol.
// Una misma identidad solo ocupa una plaza en la propuesta.
export function proponer(e,v,media) {
  const estado = estadoVinculo(e,v);
  if (!estado.disponible) return null;
  const ordenar = (a,b) => Number(e.titulares.includes(b)) - Number(e.titulares.includes(a)) || media(b)-media(a);
  const pareja = estado.libres.map(g => g.sort(ordenar)[0]);
  const candidatos = e.plantel.filter(id => !ausente(e,id)).sort(ordenar);
  let mejor = null;
  for (const f of Object.keys(DATA.formaciones)) {
    const ids = [...pareja], bases = new Set([v.a,v.b]);
    const roles = DATA.formaciones[f].map(s => s.rol);
    for (const id of ids) {
      const i = roles.indexOf(DATA.personajes[id].rol);
      if (i !== -1) roles.splice(i,1);
    }
    const tomar = id => { ids.push(id); bases.add(DATA.personajes[id].base); };
    for (const rol of roles) {
      if (ids.length === 5) break;
      const id = candidatos.find(p => !bases.has(DATA.personajes[p].base) && DATA.personajes[p].rol === rol);
      if (id) tomar(id);
    }
    for (const id of candidatos) {
      if (ids.length === 5) break;
      if (!bases.has(DATA.personajes[id].base)) tomar(id);
    }
    if (ids.length < 5) continue;
    const formacion = formacionPara(ids);
    const huecos = DATA.formaciones[formacion].map(s => s.rol);
    for (const id of ids) {
      const i = huecos.indexOf(DATA.personajes[id].rol);
      if (i >= 0) huecos.splice(i,1);
    }
    const continuidad = ids.filter(id => e.titulares.includes(id)).length;
    const puntos = continuidad*600 + ids.reduce((n,id) => n + media(id),0) - 5000*huecos.length;
    if (!mejor || puntos > mejor.puntos) mejor = { titulares:ids,formacion,puntos,desajustes:huecos.length };
  }
  return mejor;
}
