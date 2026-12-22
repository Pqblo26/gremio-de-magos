import { volverAldea } from './salida.js';
import { DATA, media } from './data.js';
import { texto, boton, panel, COL, HEX, banda } from './ui.js';
import { texturaDe, escalar } from './sprites.js';
import { abrirFicha } from './ficha.js';

// Exhibición. Los equipos no heredan modificadores ni se añaden a la colección.
export function elegirDuelo(s,i = 0,j = 0,local = true) {
  s.limpiar();
  const add = o => { s.capa.add(o); return o; };
  const t = (x,y,msg,size = 16,color = HEX.tinta) => add(texto(s,x,y,msg,size,color).setOrigin(0.5));
  const b = (x,y,w,msg,fn,on = false) => add(boton(s,x,y,w,42,msg,fn,{size:16,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
  const grupos = [...DATA.torre.grupos,...DATA.torre.jefes];
  add(banda(s,98));
  t(640,55,'Duelo de exhibición',36,HEX.oro);
  b(132,53,190,'Batalla rápida',() => s.estado.inicial ? s.pasoAlineacion() : s.pasoInicial());
  b(1154,53,160,'A la aldea',() => volverAldea(s));
  b(505,129,254,'Dos jugadores',() => elegirDuelo(s,i,j,true),local && 'sel');
  b(775,129,254,'Contra la IA',() => elegirDuelo(s,i,j,false),!local && 'sel');
  [i,j].forEach((idx,lado) => {
    const x = 340 + lado*600, equipo = grupos[idx], col = lado ? '#ff9c9c' : '#9fc4ff';
    add(panel(s,x,348,566,325,COL.panel,lado ? COL.rojo : COL.azul));
    t(x,222,lado ? local ? 'Jugador 2' : 'Rival de práctica' : 'Jugador 1',21,col);
    t(x,278,equipo.nombre,24,HEX.oro);
    for (const dir of [-1,1]) {
      const n = (idx + dir + grupos.length) % grupos.length;
      b(x+dir*219,276,66,dir < 0 ? '‹' : '›',() => elegirDuelo(s,lado ? i : n,lado ? n : j,local));
    }
    const medias = equipo.cartas.map(id => media(DATA.personajes[id].stats));
    t(x,328,'Formación ' + equipo.formacion + '   ·   Media ' + Math.round(medias.reduce((a,v) => a+v,0)/5),16,HEX.hielo);
    equipo.cartas.forEach((id,k) => {
      const cx = x+(k-2)*104;
      const img = add(escalar(s.add.image(cx,407,texturaDe(s,id)),7.4));
      img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(s,id));
      const nombre = t(cx,468,DATA.personajes[id].nombre,14);
      if (nombre.width > 99) nombre.setScale(99/nombre.width);
    });
  });
  t(640,552,local ? 'Compartid la pantalla por turnos. Las órdenes se ocultan hasta que ambos hayáis elegido.' :
    'Practica con cualquiera de los seis grupos. Pulsa en un personaje para consultar sus técnicas.',18);
  t(640,587,'Podéis usar equipos iguales. Las partidas de exhibición no dan premios ni afectan a Historia.',15,HEX.tenue);
  b(640,650,330,'Comenzar duelo',() => {
    const equipo = (n,nombre) => ({ nombre,titulares:[...grupos[n].cartas],formacion:grupos[n].formacion });
    s.scene.start('TurnBattle',{ modo:'duelo',local,indices:[i,j],...equipo(i,'Jugador 1'),
      rival:equipo(j,local ? 'Jugador 2' : grupos[j].nombre) });
  },true);
}
