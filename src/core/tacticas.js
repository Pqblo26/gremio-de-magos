import { DATA } from './data.js';
import { texto, boton, panel, separador, HEX, COL } from './ui.js';
import { ROL } from './tarjeta.js';
import { estilo } from './ordenes.js';

export function mostrarOrdenes(s,guardar) {
  const e = s.e, o = e.ordenes || {};
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  const b = (x,y,w,msg,fn,on = false) => {
    const btn = s.add2(boton(s,x,y,w,40,msg,fn,{size:15,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
    if (on) btn.setBorde(COL.oro);
    return btn;
  };
  const elegir = (k,id) => { e.ordenes = {...o,[k]:id}; guardar(e); s.mostrar(); };
  t(250,86,'Órdenes automáticas',28,HEX.oro);
  b(1140,105,202,'Volver al plan',() => { s.tab = 'estrategia'; s.mostrar(); });
  t(250,141,'Se guardan para la liga, los amistosos y la Copa. En turnos manuales siempre decides el objetivo final.',16,HEX.tenue);
  s.add2(panel(s,244,170,1008,282,COL.panel,COL.borde,1,0),panel(s,244,462,1008,212,COL.panel,COL.borde,1,0));
  s.add2(separador(s,268,262,960),separador(s,268,356,960));
  for (const [i,[rol,nombre]] of Object.entries(ROL).entries()) {
    const y = 208+i*94;
    const actual = DATA.ordenes.objetivos.find(x => x.id === o[rol]) || DATA.ordenes.objetivos[0];
    t(272,y-10,nombre,17,HEX.hielo);
    DATA.ordenes.objetivos.forEach((v,j) => b(484+j*166,y,158,v.nombre,() => elegir(rol,v.id),actual === v && 'sel'));
    t(417,y+26,actual.ayuda,15,HEX.tenue);
  }
  t(272,476,'Ritmo de las técnicas',20,HEX.oro);
  const a = estilo(o);
  DATA.ordenes.estilos.forEach((v,i) => b(384+i*244,528,231,v.nombre,() => elegir('estilo',v.id),a === v && 'sel'));
  const pct = v => Math.round(v*100) + ' %';
  t(272,560,'La IA considera curar por debajo del ' + pct(a.curar) + ' de vida y proteger con barrera por debajo del ' + pct(a.barrera) + '.',16);
  t(272,588,'Probabilidad de intentar una técnica disponible   ·   ' + pct(a.tecnica),16,HEX.hielo);
  t(272,622,'Se respetan alcance, ocultación y provocación. La elección se guarda al pulsar.',15,HEX.tenue);
  b(1138,638,193,'Restablecer',() => { delete e.ordenes; guardar(e); s.mostrar(); });
}
