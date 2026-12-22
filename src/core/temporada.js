import { DATA } from './data.js';
import { resumenCopa } from './copa.js';
import { premiosAnuales } from './premiosLiga.js';

// El primer objetivo cubre partidas antiguas y a quien prefiera ir directo a jugar.
export const objetivo = e => DATA.objetivos.find(o => o.id === e.objetivo) || DATA.objetivos[0];
export function elegirObjetivo(e,id) {
  if (e.jornada >= 5 || !DATA.objetivos.some(o => o.id === id)) return false;
  e.objetivo = id;
  return true;
}

export function progreso(e,o = objetivo(e)) {
  const valor = o.medida === 'servicios' ? e.servicios || 0 : e.tabla[0][o.medida];
  const grado = o.metas.filter(n => n <= valor).length;
  return { valor, grado, prima: o.premios[grado - 1] || 0 };
}

export function archivar(e,puesto,campeon) {
  if (!e.finTemporada || e.historial?.[0]?.temporada === e.temporada) return false;
  const { pts,g,p,e:empates,kf,kc } = e.tabla[0];
  const registro = { temporada:e.temporada, copa:resumenCopa(e), distinciones:premiosAnuales(e), puesto, campeon, pts, g, p, empates, kf, kc,
    objetivo:objetivo(e).nombre, ...progreso(e), servicios:e.servicios || 0 };
  e.historial ??= [];
  e.historial.unshift(registro);
  e.oro += registro.prima;
  delete e.objetivo;
  delete e.copa;
  delete e.rendimiento;
  delete e.servicios;
  return registro;
}
