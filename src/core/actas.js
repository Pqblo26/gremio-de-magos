import { prepararPartido } from './planes.js';
import { acumular } from './premiosLiga.js';

// Los KO se guardan en orden de campo. Cuando jugamos fuera el motor aún
// considera L al jugador, mientras que el calendario muestra primero al local.
export function registrarCruce(e,a,b,resultado,stats) {
  const local = a === 0 || b === 0 ? e.calendario[e.jornada].find(par => par.includes(0))[0] : a;
  const ganador = resultado === 'empate' ? null : resultado === 'L' ? a : b;
  const kl = stats?.L?.kos ?? 0, kr = stats?.R?.kos ?? 0;
  e.actas ??= {};
  acumular(e,a,stats?.L?.detalle);
  acumular(e,b,stats?.R?.detalle);
  e.actas[e.jornada] ??= {};
  e.actas[e.jornada][local] = { ganador, ko:local === a ? [kl,kr] : [kr,kl] };
  if (a === 0 && stats?.L?.detalle) e.actas[e.jornada][local].stats = stats;
}

export function caraACara(e,idx) {
  const serie = [];
  for (const [j,fecha] of e.calendario.entries()) {
    const par = fecha.find(p => p.includes(0) && p.includes(idx));
    if (par) serie.push({ jornada:j, local:par[0] === 0, partido:e.actas?.[j]?.[par[0]] });
  }
  return serie;
}

export function amistoso(e,jornada,idx) {
  if (!e.gremios[idx-1] || e.titulares.length !== 5) return null;
  const local = e.calendario[jornada].some(([a,b]) => a === 0 && b === idx);
  return { modo:'amistoso', nombre:e.nombre, blason:e.blason, rival:e.gremios[idx-1],
    formacion:e.formacion, titulares:[...e.titulares], ...prepararPartido(e,local),
    fecha:jornada, arena:{fase:local ? e.aldea.fase : 3,casa:local} };
}
