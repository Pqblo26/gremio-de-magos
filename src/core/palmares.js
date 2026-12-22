import { DATA } from './data.js';
import { verPremios } from './lideres.js';
import { texto, boton, COL, HEX, panel } from './ui.js';
import { objetivo, progreso, elegirObjetivo } from './temporada.js';

export function mostrarTemporada(s,guardar) {
  const e = s.e, historial = e.historial || [], abierto = e.jornada < 5;
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  t(250,86,'Temporada ' + e.temporada,28,HEX.oro);
  s.add2(boton(s,1146,105,190,38,'Líderes de liga',() => {
    s.tab = 'lideres'; s.categoria = 'kos'; s.propios = false; s.paginas.lideres = 0; s.mostrar();
  },{size:15}));
  const seleccionado = objetivo(e);
  t(515,96,abierto ? 'Elige tu objetivo antes de acabar la jornada 5.' : 'Objetivo cerrado   ·   ' + seleccionado.nombre,17,HEX.hielo);
  DATA.objetivos.forEach((o,i) => {
    const x = 250 + i * 331, elegido = seleccionado === o;
    const { valor, grado } = progreso(e,o);
    s.add2(panel(s,x,139,318,222,COL.panel,elegido ? COL.oro : COL.borde,1,0));
    t(x+20,153,o.nombre,20,elegido ? HEX.oro : HEX.tinta);
    t(x+20,186,o.unidad + '   ·   ' + valor,16,HEX.hielo);
    o.metas.forEach((meta,j) => {
      const col = j < grado ? HEX.vida : HEX.tenue;
      t(x+21,216+j*26,['Bronce','Plata','Oro'][j],15,col);
      t(x+129,216+j*26,String(meta),15,col);
      t(x+292,216+j*26,'+' + o.premios[j] + ' oro',15,col).setOrigin(1,0);
    });
    s.add2(boton(s,x+159,326,278,38,elegido ? 'Objetivo activo' : abierto ? 'Elegir ' + o.nombre : 'Cerrado',() => {
      if (elegirObjetivo(e,o.id)) { guardar(e); s.mostrar(); }
    },{ size:16,fill:elegido ? 0x315544 : COL.panel2 }).setActivo(abierto && !elegido));
  });
  t(250,373,'Al terminar se cobra solo el mejor tramo del objetivo activo. Prima actual   ·   ' + progreso(e).prima + ' oro',17,HEX.vida);
  t(250,422,'Palmarés',24,HEX.oro);
  if (!historial.length) {
    t(250,476,'Aquí quedarán los resultados y las primas de cada temporada que completes a partir de ahora.',17,HEX.tenue);
    return;
  }
  const titulos = historial.filter(r => r.puesto === 1).length;
  const record = historial.reduce((max,r) => Math.max(max,r.pts),0);
  t(448,431,'Ligas   ' + titulos + '   ·   Copas   ' + historial.filter(r => r.copa?.titulo).length + '   ·   Récord   ' + record + ' pts',17,HEX.hielo);
  const pagina = s.paginas.palmares || 0;
  const total = Math.ceil(historial.length / 5);
  if (total > 1) {
    for (const d of [-1,1]) s.add2(boton(s,1135 + d*73,438,50,34,d < 0 ? '‹' : '›',() => {
      s.paginas.palmares = pagina + d; s.mostrar();
    }).setActivo(pagina + d >= 0 && pagina + d < total));
    t(1135,438,(pagina + 1) + '/' + total).setOrigin(0.5);
  }
  s.add2(panel(s,240,462,1018,212,COL.panel,COL.borde,1,0));
  const fila = (y,datos,col) => datos.forEach((v,i) => {
    const x = [255,330,410,486,608,724,877,966,1250];
    const celda = t(x[i],y,String(v),15,col);
    const ancho = x[i+1]-x[i]-6;
    if (celda.width > ancho) celda.setScale(ancho/celda.width);
  });
  fila(472,['Año','Puesto','Pts','G / E / P','KO','Objetivo','Prima','Campeón · pulsa la fila'],HEX.tenue);
  historial.slice(pagina*5,pagina*5+5).forEach((r,i) => {
    const y = 500 + i * 32;
    if (i % 2 === 0) s.add2(s.add.rectangle(749,y+10,994,30,0xdcc697));
    fila(y,[r.temporada,r.puesto + '.º',r.pts,[r.g,r.empates,r.p].join(' / '),r.kf + ' – ' + r.kc,r.objetivo,r.prima,r.campeon],r.puesto === 1 ? HEX.oro : HEX.tinta);
    const zona = s.add2(s.add.rectangle(749,y+10,1008,30,COL.oro,0.001).setInteractive({useHandCursor:true}));
    zona.on('pointerdown',() => verPremios(s,r));
    zona.on('pointerover',() => zona.setFillStyle(COL.oro,0.12));
    zona.on('pointerout',() => zona.setFillStyle(COL.oro,0.001));
  });
}
