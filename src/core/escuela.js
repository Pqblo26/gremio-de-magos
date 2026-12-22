import { modDe } from './progreso.js';
import { DATA } from './data.js';
import { texto, boton, COL, HEX, panel } from './ui.js';
import { tarjeta } from './tarjeta.js';
import { asignar, trayectoria, puedeEnsenar } from './trayectorias.js';

export function mostrarEscuela(s,guardar) {
  const e = s.e, reglas = DATA.mentoria;
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  const b = (x,y,w,msg,fn) => s.add2(boton(s,x,y,w,38,msg,fn,{size:15}));
  const aplicar = id => {
    if (!asignar(e,id)) return;
    guardar(e); s.mostrar();
  };
  t(250,84,'Trayectorias del gremio',28,HEX.oro);
  b(1150,105,182,'Volver a sede',() => { s.tab = 'sede'; s.mostrar(); });
  s.add2(panel(s,746,192,990,107));
  if (e.mentor) {
    const c = trayectoria(e,e.mentor);
    t(273,153,DATA.personajes[e.mentor].nombre + ' imparte clase   ·   +' + c.puntos + ' de ' + c.stat + ' para tus cinco titulares',19,HEX.vida);
    b(1110,174,212,'Volver a competir',() => aplicar(null));
  } else t(273,153,'Elige un suplente para enseñar. Puedes devolverlo al equipo cuando quieras.',18,HEX.oro);
  t(273,200,'El docente no juega ni sale de encargo. Cuando vuelve al equipo, termina la mejora de los titulares.',15,HEX.tenue);
  t(250,258,'Pueden enseñar los veteranos, quienes lleven un año en el gremio o hayan jugado ' + reglas.partidos + ' jornadas.',16);
  t(250,286,'Mejora según los partidos jugados   ·   ' + reglas.rangos.map(r => r.partidos + ' PJ   +' + r.puntos).join('     /     '),15,HEX.hielo);
  const lista = [...e.plantel].sort((a,b) => Number(puedeEnsenar(e,b)) - Number(puedeEnsenar(e,a)) ||
    e.carreras[b].partidos - e.carreras[a].partidos);
  const pag = s.paginas.escuela || 0, total = Math.ceil(lista.length / 4);
  lista.slice(4*pag,4*pag+4).forEach((id,i) => {
    const y = 347 + i*76, c = trayectoria(e,id);
    s.add2(tarjeta(s,409,y,318,66,id,{compacta:true,escala:2.4,marcada:id === e.mentor,...modDe(e,id)}));
    t(581,y-29,'T' + c.inicio + '   ·   ' + c.edad + ' años' + (c.veterano ? '   ·   Veterano' : '') + '   ·   +' + c.puntos + ' ' + c.stat,16,HEX.oro);
    t(581,y+1,c.partidos + ' PJ   ·   ' + c.victorias + ' victorias   ·   ' + c.encargos + ' encargos   ·   ' + c.clases + ' clases',15,HEX.tenue);
    const estado = e.mentor === id ? 'Enseñando' : e.titulares.includes(id) ? 'Titular' :
      e.encargos?.activo?.grupo.includes(id) ? 'De viaje' : c.elegible ? 'Enseñar' : 'En formación';
    b(1150,y,175,estado,() => aplicar(id)).setActivo(estado === 'Enseñar' && puedeEnsenar(e,id));
  });
  t(250,626,'La edad avanza cada temporada. Nadie pierde su carta ni baja de nivel.',15,HEX.tenue);
  for (const d of [-1,1]) b(1110+d*88,637,74,d < 0 ? '‹' : '›',() => {
    s.paginas.escuela = pag+d; s.mostrar();
  }).setActivo(pag+d >= 0 && pag+d < total);
  t(1110,637,(pag+1)+'/'+total).setOrigin(0.5);
}
