import { DATA } from './data.js';
import { prepararPartido } from './planes.js';
import { resolverBatalla } from '../battle/TurnBattle.js';

export function sortear(e,azar = Math.random) {
  if (e.copa || e.finTemporada) return false;
  const ids = Array.from({length:e.gremios.length},(_,i) => i+1);
  // El jugador aparece a la izquierda de su eliminatoria en todas las rondas.
  const cuadro = [0];
  while (ids.length) cuadro.push(ids.splice(Math.floor(azar()*ids.length),1)[0]);
  e.copa = { cuadro, rondas:[], oro:0 };
  return true;
}

export function jugarCopa(e,simular) {
  const c = e.copa, turno = c?.rondas.length, fase = DATA.copa[turno];
  if (!fase || e.finTemporada || c.enJuego || e.titulares.length !== 5 ||
      c.cuadro[0] !== 0 || e.jornada+1 < fase.jornada) return null;
  c.enJuego = e.temporada + '-' + turno;
  return { modo:'copa', simular, eliminatoria:c.enJuego, nombre:e.nombre, blason:e.blason,
    formacion:e.formacion, titulares:[...e.titulares],
    ...prepararPartido({ ...e, plan:'normal' },false),
    rival:e.gremios[c.cuadro[1]-1], musica:turno === 3 ? 'jefe' : 'combate' };
}

function resolverCruces(e,resultado,simular) {
  const c = e.copa, ronda = [];
  for (let k=0;k<c.cuadro.length;k+=2) {
    const a = c.cuadro[k], b = c.cuadro[k+1];
    let ganador = resultado;
    if (a !== 0) {
      const r = simular(e.gremios[a-1],e.gremios[b-1]);
      ganador = r.ganador;
      // Desempate entre equipos de la IA por bajas y, si persiste, por puntos de liga y orden del cuadro.
      if (ganador === 'empate') {
        const diferencia = r.stats.L.kos - r.stats.R.kos || e.tabla[a].pts - e.tabla[b].pts;
        ganador = diferencia >= 0 ? 'L' : 'R';
      }
    }
    ronda.push({ a,b,pasa:ganador === 'L' ? a : b });
  }
  c.rondas.push(ronda);
  c.cuadro = ronda.map(r => r.pasa);
}

export function cerrarCopa(e,clave,res,simular = resolverBatalla) {
  const c = e.copa;
  if (!clave || c?.enJuego !== clave) return null;
  delete c.enJuego;
  delete c.cortes;
  if (res === 'empate') return 'Empate. Se repetirá la eliminatoria con el mismo rival.';
  const fase = DATA.copa[c.rondas.length];
  resolverCruces(e,res,simular);
  if (res === 'L') {
    e.oro += fase.premio;
    c.oro += fase.premio;
    return (c.cuadro.length === 1 ? '¡Campeones de Copa!' : '¡Clasificados!') + '  +' + fase.premio + ' oro.';
  }
  while (c.cuadro.length > 1) resolverCruces(e,null,simular);
  return 'Eliminados en ' + fase.nombre.toLowerCase() + '. Puedes consultar el cuadro final.';
}

export function resumenCopa(e) {
  const c = e.copa;
  if (!c) return null;
  const ganador = c.cuadro.length === 1 ? c.cuadro[0] : null;
  return { campeon:ganador == null ? null : ganador === 0 ? e.nombre : e.gremios[ganador-1].nombre,
    titulo:ganador === 0, victorias:c.rondas.filter(r => r[0].pasa === 0).length, oro:c.oro };
}
