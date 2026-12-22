import { DATA } from './data.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { icono } from './iconos.js';

export function mostrarGuia(s, pagina = 0) {
  s.limpiar();
  s.cabecera('Guía del aspirante','Puedes consultar esta guía durante la preparación sin gastar recursos ni cambiar de rival.');
  DATA.examen.guia.forEach((g,i) => {
    const b = boton(s,190+i*300,136,284,50,g.titulo,()=>mostrarGuia(s,i));
    if (i===pagina) b.setBorde(COL.oro);
    s.add2(b);
  });
  DATA.examen.guia[pagina].apartados.forEach((a,i)=>{
    const y = 247+i*147;
    s.add2(panel(s,640,y,1184,138));
    s.add2(s.add.image(119,y,icono(s,a.icono)).setScale(2));
    s.add2(texto(s,184,y-48,a.titulo,21,HEX.oro));
    s.add2(texto(s,184,y-12,a.texto,16,HEX.tinta,{wordWrap:{width:1010},lineSpacing:3}));
  });
  s.add2(boton(s,640,666,296,48,'Volver',()=>s.mostrar()));
}
