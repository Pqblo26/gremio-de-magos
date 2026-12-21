import { DATA } from './data.js';
import { multEscuela } from '../battle/rules.js';
import { TurnBattle } from '../battle/TurnBattle.js';

export function prepararLeccion(i) {
  const d = DATA.aula, l = d.lecciones[i];
  const b = new TurnBattle({ L:{ cartas:d.equipo, formacion:'2-2-1' },
    R:{ cartas:d.rival, formacion:'2-2-1' } },() => 0.5);
  const porId = id => b.unidades.find(u => u.id === id);
  const actor = porId(l.actor);
  for (const id of l.bajas || []) { porId(id).ko = true; porId(id).vida = 0; }
  for (const [id,n] of Object.entries(l.vida || {})) {
    const u = porId(id);
    u.vida = n < 1 ? Math.round(u.vidaMax*n) : n;
  }
  if (l.oculto) porId(l.oculto).oculto = true;
  if (l.provoca) { actor.provocadoPor = porId(l.provoca); actor.provocadoT = 2; }
  if (l.sello) b.sellos.R.vida = l.sello;
  const accion = l.meta === 'cura' ? {tipo:'hab',i:actor.carta.habilidades.indexOf('curacion')} : {tipo:'basico'};
  const aliados = b.apunta(actor,accion) === 'aliado';
  const opciones = aliados ? b.aliados('L') : [...b.enemigos('L'),b.sellos.R];
  return { b, actor, accion, opciones, aliados, l };
}

export function intentar(p,indice) {
  const { b,actor,accion,opciones,aliados,l } = p;
  const o = opciones[indice];
  if (!o || p.resuelto || !b.puedeUsar(actor,accion)) return null;
  if (!aliados && !b.objetivosValidos(actor,accion).includes(o)) {
    const motivo = o.sello ? 'El sello está protegido.' : o.oculto ? 'No puedes apuntar a ese mago oculto.' :
      actor.provocadoT ? 'La provocación impide ese ataque.' : 'Está fuera de alcance.';
    return { exito:false, texto:motivo };
  }
  const antes = o.vida;
  b.ejecutar(actor,{...accion,objetivo:o});
  const cambio = Math.abs(o.vida-antes);
  const ventaja = !o.sello && multEscuela(actor.carta.escuela,o.carta.escuela) > 1;
  const exito = !!{ ventaja, ko:o.ko, cura:cambio >= 20, golpe:cambio > 0, victoria:b.fin?.ganador === 'L' }[l.meta];
  p.resuelto = true;
  return { exito,texto:(o.sello ? 'Sello' : o.carta.nombre) + '   ·   ' +
    (aliados ? '+' + cambio + ' de vida' : cambio + ' de daño') +
    (ventaja && !aliados ? '   ·   Ventaja de escuela' : '') };
}
