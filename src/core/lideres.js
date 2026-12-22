import { modsDe } from './progreso.js';
import { DATA } from './data.js';
import { texto, boton, panel, COL, HEX, FILA } from './ui.js';
import { telon } from './fondos.js';
import { busto } from './sprites.js';
import { CATEGORIAS, ranking } from './premiosLiga.js';
import { abrirFicha } from './ficha.js';

export function mostrarLideres(s) {
  const e = s.e, k = s.categoria || 'kos';
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn,on = false) => s.add2(boton(s,x,y,w,38,msg,fn,{size:15,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
  const ver = (filtro,propios) => { s.categoria = filtro; s.propios = propios; s.paginas.lideres = 0; s.mostrar(); };
  t(250,86,'Líderes de la liga',28,HEX.oro);
  b(783,107,148,'Toda la liga',() => ver(k,false),!s.propios && 'sel');
  b(942,107,148,'Mi gremio',() => ver(k,true),s.propios);
  b(1140,107,205,'Temporada',() => { s.tab = 'temporada'; s.mostrar(); });
  CATEGORIAS.forEach(([id,label],i) => b(346+i*198,168,190,label,() => ver(id,s.propios),id === k && 'sel'));
  const lista = ranking(e,k,s.propios);
  s.add2(panel(s,244,194,1008,430,COL.panel,COL.borde,1,0));
  const total = Math.max(1,Math.ceil(lista.length/7)), pag = Math.min(s.paginas.lideres || 0,total-1);
  if (!lista.length) t(268,286,'Todavía no hay resultados para esta categoría.',17,HEX.tenue);
  const max = lista[0]?.[k];
  for (const [x,v] of [[266,'Pos.'],[384,'Personaje'],[656,'Gremio'],[925,'PJ'],[995,'Total'],[1125,'Por partido']]) t(x,207,v,15,HEX.tenue);
  lista.slice(7*pag,7*pag+7).forEach((r,i) => {
    const y = 254+i*48, color = HEX.tinta;
    s.add2(s.add.rectangle(748,y,984,46,r.gremio === 0 ? FILA : i%2 ? 0xf6e7bf : COL.panel2));
    const pos = lista.findIndex(f => f[k] === r[k])+1;
    t(273,y,pos + '.º',16,r[k] === max ? HEX.oro : color).setOrigin(0,0.5);
    const img = s.add2(busto(s,343,y,r.id,46,42));
    const mods = r.gremio === 0 ? modsDe(e) : e.gremios[r.gremio-1].mods;
    img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(s,r.id,{mods:mods[r.id]}));
    const c = DATA.personajes[r.id];
    const nombre = c.nombre + (c.origen !== 'obra' ? ' · ' + c.variante : '');
    const rotulo = t(385,y,nombre,15,color).setOrigin(0,0.5);
    if (rotulo.width > 258) rotulo.setScale(258/rotulo.width);
    const gremio = t(656,y,s.nombreGremio(r.gremio),15,color).setOrigin(0,0.5);
    if (gremio.width > 246) gremio.setScale(246/gremio.width);
    t(938,y,String(r.pj),16,color).setOrigin(0.5);
    t(1018,y,String(r[k]),16,r[k] === max ? HEX.oro : color).setOrigin(0.5);
    t(1168,y,(r[k]/r.pj).toFixed(1),15,color).setOrigin(0.5);
  });
  t(268,591,'Solo cuentan los duelos de liga registrados. Los empates en cabeza comparten el premio de la temporada.',15,HEX.tenue);
  b(570,656,165,'Anterior',() => { s.paginas.lideres = pag-1; s.mostrar(); }).setActivo(pag>0);
  t(750,656,(pag+1)+' / '+total,17).setOrigin(0.5);
  b(930,656,165,'Siguiente',() => { s.paginas.lideres = pag+1; s.mostrar(); }).setActivo(pag+1<total);
}

export function verPremios(s,r) {
  const c = s.add.container(0,0).setDepth(110);
  const t = (x,y,msg,size = 16,col = HEX.tinta) => c.add(texto(s,x,y,msg,size,col));
  c.add(telon(s,'liga'));
  c.add(panel(s,640,440,1124,412));
  t(92,56,'Distinciones del año ' + r.temporada,28,HEX.oro);
  c.add(boton(s,1080,76,214,44,'Cerrar palmarés',() => c.destroy()));
  t(92,125,'Liga   ·   ' + r.campeon + '       /       Copa   ·   ' + (r.copa?.campeon || 'Sin resolver'),20,HEX.hielo);
  t(92,174,'Tu gremio   ·   ' + r.objetivo + '   ·   Prima de ' + r.prima + ' oro   ·   ' + (r.copa?.oro || 0) + ' oro de Copa',16);
  CATEGORIAS.forEach(([k,label],i) => {
    const p = r.distinciones?.find(d => d.k === k), y = 247 + i*79;
    c.add(s.add.rectangle(640,y+14,1100,71,i%2 ? COL.panel2 : COL.panel));
    t(114,y,label,18,HEX.oro);
    if (!p) { t(309,y,'Sin registro',17,HEX.tenue); return; }
    t(309,y,String(p.valor),17);
    const nombres = p.ganadores.map(g => (DATA.personajes[g.id]?.nombre || g.id) + ' (' + s.nombreGremio(g.gremio) + ')');
    const linea = nombres.slice(0,3).join('   ·   ') + (nombres.length > 3 ? ' y ' + (nombres.length-3) + ' más' : '');
    c.add(texto(s,449,y+12,linea,15,p.ganadores.some(g => g.gremio === 0) ? HEX.vida : HEX.tinta,{ wordWrap:{width:720} }).setOrigin(0,0.5));
  });
  t(94,637,'Las distinciones son honoríficas. En verde aparecen las que ganó tu gremio.',16,HEX.tenue);
}
