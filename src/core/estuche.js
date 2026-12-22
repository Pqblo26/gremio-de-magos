import { DATA } from './data.js';
import { icono } from './iconos.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { equipar, pergamino } from './pergaminos.js';

export function mostrarPergaminos(s,guardar) {
  const e = s.e;
  const elegir = id => {
    if (equipar(e,id)) guardar(e);
    s.mostrar();
  };
  s.limpiar();
  s.cabecera('Pergaminos del examen','Solo uno por combate. Cada pergamino se gasta al ganar o perder. Si empatas, lo conservas.');
  DATA.pergaminos.forEach((p,i) => {
    const x = 240 + 400 * i;
    const activo = pergamino(e) === p, usado = e.usados?.includes(p.id);
    s.add2(panel(s,x,331,366,408,COL.panel,activo ? COL.oro : COL.borde));
    s.add2(s.add.image(x,191,icono(s,p.icono)).setScale(2).setAlpha(usado ? 0.4 : 1));
    const linea = (y,msg,size,color) => s.add2(texto(s,x,y,msg,size,color,{wordWrap:{width:308},align:'center',lineSpacing:4}).setOrigin(0.5,0));
    linea(245,p.nombre,24,usado ? HEX.tenue : HEX.oro);
    linea(297,p.texto,18,HEX.tinta);
    linea(372,p.consejo,15,HEX.hielo);
    s.add2(boton(s,x,476,290,48,usado ? 'Gastado' : activo ? 'Quitar' : 'Equipar ' + p.nombre,
      () => elegir(activo ? null : p.id),{size:18,fill:activo ? 0x315544 : COL.panel2}).setActivo(!usado));
  });
  s.add2(boton(s,640,604,316,52,'Volver al equipo',() => s.mostrar()));
}
