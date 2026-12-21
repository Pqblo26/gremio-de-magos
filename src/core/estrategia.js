import { DATA } from './data.js';
import { texto, boton, COL, HEX, panel } from './ui.js';
import { tarjeta } from './tarjeta.js';
import { abrirFicha } from './ficha.js';
import { planActual, prepararPartido, vigilar } from './planes.js';

export function mostrarEstrategia(s, guardar) {
  const e = s.e, { g, local } = s.rivalDeJornada();
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  const ir = tab => { s.tab = tab; s.aviso = null; s.mostrar(); };
  t(250,86,'Preparar la jornada ' + (e.jornada + 1),28,HEX.oro);
  s.add2(boton(s,729,103,238,38,'Órdenes automáticas',() => ir('ordenes'),{size:15}));
  t(250,132,g.nombre + '   ·   ' + g.formacion + (local ? '   ·   En casa' : '   ·   Fuera'),19);
  t(250,166,'Pulsa un rival para ver sus técnicas.',15,HEX.tenue);
  t(594,166,'Tus titulares por escuela',15,HEX.tenue);
  function fila(x,y,ids,titulo,col) {
    const nombres = ids.map(a => DATA.personajes[a].nombre);
    const txt = t(x,y,titulo + (nombres.join(', ') || '—'),14,nombres.length ? col : HEX.tenue);
    if (txt.width > 262) txt.setText(titulo + nombres[0] + ' y ' + (nombres.length - 1) + ' más');
  }
  g.titulares.forEach((id,i) => {
    const y = 232 + i * 78;
    s.add2(tarjeta(s,413,y,326,70,id,{ escala:2.6, compacta:true, ...g.mods[id],
      onClick:() => abrirFicha(s,id,{ mods:g.mods[id] }) }));
    const info = vigilar(id,e.titulares);
    fila(592,y-23,info.ventaja,'Ventaja  ',HEX.vida);
    fila(592,y+3,info.riesgo,'Riesgo  ',HEX.mal);
  });
  const bases = g.titulares.map(id => DATA.personajes[id].base);
  const vinculos = DATA.vinculos.filter(v => bases.includes(v.a) && bases.includes(v.b));
  t(250,596,'Vínculos rivales   ·   ' + (vinculos.map(v => v.nombre).join('   /   ') || 'Ninguno'),15,HEX.hielo).setWordWrapWidth(594);
  s.add2(panel(s,1057,376,390,492));
  t(885,146,'Plan de combate',22,HEX.oro);
  const actual = planActual(e);
  DATA.planes.forEach((p,i) => {
    const y = 204 + i * 73;
    const activo = actual === p;
    s.add2(boton(s,1057,y,346,35,p.nombre,() => {
      e.plan = p.id; guardar(e); s.mostrar();
    },{ size:16, fill:activo ? 0x315544 : COL.panel2 }));
    t(885,y+21,p.descripcion,14,activo ? HEX.vida : HEX.tenue);
  });
  const { bonus } = prepararPartido(e,local);
  t(886,544,'Sello ' + Math.round(bonus.sello * 100) + ' %   ·   Coste de maná ' + Math.round(bonus.coste * 100) + ' %',16,HEX.hielo);
  t(886,572,'Incluye tu aldea. El plan caduca tras el duelo.',14,HEX.tenue);
  s.add2(boton(s,961,650,182,40,'Alinear',() => ir('alineacion'),{size:16}));
  s.add2(boton(s,1156,650,182,40,'Volver a sede',() => ir('sede'),{size:16,fill:0x3a3218}));
}
