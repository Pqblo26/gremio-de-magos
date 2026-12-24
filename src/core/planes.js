import { DATA } from './data.js';
import { leccion } from './trayectorias.js';
import { bonoSello, bonoCoste } from './aldea.js';
import { modsDe, bonoLazos } from './progreso.js';
import { leerAuto } from './auto.js';
import { multEscuela } from '../battle/rules.js';

export const planActual = e => DATA.planes.find(p => p.id === e.plan) || DATA.planes[0];

// Los cambios duran un solo encuentro. No se toca el progreso de las cartas.
export function prepararPartido(e, local) {
  const plan = planActual(e), lazos = bonoLazos(e);
  const auto = leerAuto();
  const bonus = {
    ...(Object.keys(auto).length ? { auto } : {}),
    ...(e.ordenes ? { ordenes:{...e.ordenes} } : {}),
    sello: bonoSello(e.aldea,local) * (plan.sello || 1),
    coste: bonoCoste(e.aldea) * (plan.coste || 1),
    ...(Object.keys(lazos).length ? { lazos } : {}),
  };
  const mods = modsDe(e);
  const clase = leccion(e);
  for (const id of e.titulares) {
    const extra = { ...mods[id]?.extra };
    for (const [k,v] of Object.entries(clase)) extra[k] = (extra[k] || 0) + v;
    for (const [k,v] of Object.entries(plan.extra)) extra[k] = (extra[k] || 0) + v;
    mods[id] = { ...mods[id], extra };
  }
  return { mods, bonus };
}

export function vigilar(id, aliados) {
  const rival = DATA.personajes[id];
  const ventaja = aliados.filter(a => multEscuela(DATA.personajes[a].escuela,rival.escuela) > 1);
  const riesgo = aliados.filter(a => multEscuela(rival.escuela,DATA.personajes[a].escuela) > 1);
  return { ventaja, riesgo };
}
