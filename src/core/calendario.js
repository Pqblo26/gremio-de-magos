import { texto, boton, panel, COL, HEX } from './ui.js';
import { amistoso, caraACara } from './actas.js';
import { mostrarEstadisticas } from './informeCombate.js';

export function mostrarCalendario(s) {
  const e = s.e;
  const j = s.fecha ?? e.jornada, fecha = e.calendario[j];
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn) => s.add2(boton(s,x,y,w,38,msg,fn,{size:15}));
  const ir = n => { s.fecha = n; s.aviso = null; s.mostrar(); };
  t(250,86,'Calendario de liga',28,HEX.oro);
  b(709,106,152,'Jornada actual',() => ir(e.jornada));
  b(841,106,56,'‹',() => ir(j-1)).setActivo(j>0);
  t(956,106,'Jornada ' + (j+1),18,HEX.hielo).setOrigin(0.5);
  b(1063,106,56,'›',() => ir(j+1)).setActivo(j+1 < e.calendario.length);
  b(1178,106,142,'Volver',() => { s.tab = 'sede'; s.mostrar(); });
  for (let k=0;k<e.calendario.length;k++) {
    const btn = boton(s,265+k*33,165,33,36,String(k+1),() => ir(k),{
      size:12,fill:j === k ? COL.elegido : k === e.jornada ? 0x315544 : COL.panel2,
    });
    if (j === k) btn.setBorde(COL.oro);
    s.add2(btn);
  }
  t(260,207,'En casa',16,HEX.tenue);
  t(584,207,'KO',16,HEX.tenue);
  t(855,207,'Fuera',16,HEX.tenue);
  fecha.forEach(([a,otro],i) => {
    const y = 257 + i*48;
    const r = e.actas?.[j]?.[a], propio = !a || !otro;
    s.add2(panel(s,597,y,700,46,COL.panel,propio ? COL.oro : COL.borde));
    for (const [col,id] of [a,otro].entries()) {
      const color = r?.ganador === id ? HEX.vida : r && r.ganador !== null ? HEX.tenue : id === 0 ? HEX.oro : HEX.tinta;
      const nombre = t(col ? 928 : 266,y,s.nombreGremio(id),16,color).setOrigin(col,0.5);
      if (nombre.width > 260) nombre.setScale(260/nombre.width);
    }
    const marcador = r ? r.ko.join(' – ') : j < e.jornada ? 'Sin acta' : 'VS';
    t(596,y,marcador,16,r?.ganador === null ? HEX.oro : HEX.tinta).setOrigin(0.5);
  });
  t(250,634,'Verde indica victoria, aunque haya menos KO. Un marcador dorado indica empate.',15,HEX.tenue);
  const idx = fecha.find(par => par.includes(0)).find(i => i !== 0);
  const rival = e.gremios[idx-1];
  const acta = e.actas?.[j]?.[fecha.find(par => par.includes(0))[0]];
  s.add2(panel(s,1106,428,282,449));
  t(985,224,'Tu rival',19,HEX.oro);
  t(985,263,rival.nombre,17).setWordWrapWidth(240);
  t(985,320,'Formación   ' + rival.formacion,16,HEX.hielo);
  caraACara(e,idx).forEach(({jornada,partido,local},k) => {
    const res = partido ? partido.ganador === null ? 'Empate' : partido.ganador === 0 ? 'Victoria' : 'Derrota' : jornada < e.jornada ? 'Sin acta' : 'Pendiente';
    t(985,359+k*34,'J' + (jornada+1) + (local ? ' · Casa · ' : ' · Fuera · ') + res,15);
  });
  if (acta?.stats) b(1106,464,232,'Ver estadísticas',() => {
    mostrarEstadisticas(s,{ L:e.nombre, R:rival.nombre },acta.stats);
  });
  t(985,502,'El amistoso no da premios ni consume la jornada.',15,HEX.tenue).setWordWrapWidth(237);
  const cfg = amistoso(e,j,idx);
  b(1106,575,228,'Jugar amistoso',() => s.scene.start('TurnBattle',cfg)).setActivo(!!cfg);
  t(1106,613,cfg ? 'Puedes repetirlo sin límite.' : 'Necesitas cinco titulares.',14,HEX.hielo).setOrigin(0.5);
}
