import { diplomas, expediente, obtenidos } from './diplomasExamen.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { icono } from './iconos.js';

export function mostrarDiplomas(s, record) {
  const historial = expediente(record).diplomas;
  const actuales = s.e ? obtenidos(s.e) : [];
  s.limpiar();
  s.cabecera('Diplomas del examen', 'Se conservan en este navegador al terminar cada examen. Coleccionarlos no cambia el combate ni los cristales.');
  s.add2(texto(s,40,107,`Colección · ${historial.length}/${diplomas.length}`,20,HEX.oro));
  if (s.e) s.add2(texto(s,440,107,`Conseguidos en este examen · ${actuales.length}`,20,HEX.vida));
  diplomas.forEach((d,i)=>{
    const x = 234+406*(i%3), y = 206+119*Math.floor(i/3);
    const actual = actuales.includes(d.id), logrado = historial.includes(d.id);
    const borde = actual ? COL.vida : logrado ? COL.oro : COL.borde;
    s.add2(panel(s,x,y,390,110,COL.panel,borde));
    s.add2(s.add.image(x-153,y,icono(s,d.icono)).setScale(1.5).setAlpha(logrado ? 1 : 0.35));
    s.add2(texto(s,x-114,y-39,d.nombre,18,actual ? HEX.vida : logrado ? HEX.oro : HEX.tenue));
    s.add2(texto(s,x-114,y-10,d.texto,14,HEX.tinta,{wordWrap:{width:290}}));
  });
  s.add2(boton(s,640,666,280,48,'Volver',()=>s.mostrar()));
}
