import { DATA } from './data.js';
import { escudo, COLOR_PROPIO } from './escudos.js';
import { insignias, personalizar } from './insignias.js';
import { texto, boton, panel, COL, HEX } from './ui.js';

export function mostrarBlason(s,guardar) {
  const e = s.e, tema = DATA.blason;
  const muestra = s.muestra ??= { simbolo:e.blason?.simbolo || 'estrella',color:e.blason?.color || COLOR_PROPIO };
  const disponibles = insignias(e);
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const volver = () => { s.muestra = null; s.tab = 'sede'; s.mostrar(); };
  t(250,84,'Heráldica del gremio',28,HEX.oro);
  t(1218,97,disponibles.length + ' / ' + tema.simbolos.length + ' insignias',18,HEX.hielo).setOrigin(1,0);
  s.add2(panel(s,409,390,314,490));
  t(409,179,'Vista previa',20,HEX.oro).setOrigin(0.5);
  const imagen = id => escudo(s,e.nombre,muestra.color,{propio:true,simbolo:id});
  s.add2(s.add.image(409,316,imagen(muestra.simbolo)).setScale(12));
  t(409,456,'Color del escudo',16,HEX.hielo).setOrigin(0.5);
  tema.colores.forEach((v,i) => {
    const color = parseInt(v.slice(1),16);
    const b = boton(s,321+(i%4)*59,509+Math.floor(i/4)*53,50,45,'',() => {
      muestra.color = v; s.mostrar();
    },{fill:color,stroke:v === muestra.color ? COL.oro : COL.borde});
    s.add2(b);
  });
  tema.simbolos.forEach((v,i) => {
    const x = 746 + i%2*330, y = 180+Math.floor(i/2)*76;
    const libre = disponibles.includes(v), activa = v.id === muestra.simbolo;
    const b = boton(s,x,y,318,70,v.nombre,() => {
      muestra.simbolo = v.id; s.mostrar();
    },{size:17,icono:imagen(v.id),escalaIcono:2,fill:activa ? COL.elegido : COL.panel2});
    const sube = () => { b.label.y = -11; };
    sube();
    for (const ev of ['pointerover','pointerout','pointerdown','pointerup']) b.rect.on(ev,sube);
    b.label.x = -84;
    b.add(texto(s,-84,3,v.requisito,13,libre ? HEX.vida : HEX.tenue));
    if (activa) b.setBorde(COL.oro);
    if (!libre) b.setActivo(false).setAlpha(0.8);
    sube();
    s.add2(b);
  });
  s.add2(boton(s,745,620,286,44,'Cancelar',volver,{size:17}));
  s.add2(boton(s,1076,620,290,44,'Guardar escudo',() => {
    if (!personalizar(e,muestra.simbolo,muestra.color)) return;
    guardar(e); volver();
  },{size:17,fill:0x3a3218}));
}
