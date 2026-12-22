import { DATA } from './data.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { puedeConstruir, construir } from './obras.js';
import { icono } from './iconos.js';

export function mostrarObras(s,guardar) {
  const e = s.e, a = e.aldea, c = a.construccion;
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  const volver = () => { s.tab = 'aldea'; s.mostrar(); };
  t(250,86,'Obras públicas',28,HEX.oro);
  s.add2(boton(s,1130,104,219,40,'Volver a la aldea',volver,{size:16}));
  t(250,138,'Solo puede haber una obra en marcha. El uso que elijas será permanente. Los beneficios empiezan al terminar.',16,HEX.tenue);
  DATA.obras.forEach((obra,i) => {
    const x = 250 + i*331;
    const uso = a.obras?.[obra.id], enCurso = c?.id === obra.id;
    s.add2(panel(s,x,176,319,389,COL.panel,uso ? COL.vida : enCurso ? COL.oro : COL.borde,1,0));
    s.add2(s.add.image(x+44,217,icono(s,obra.icono)).setScale(1.5));
    t(x+83,192,obra.nombre,18,HEX.oro);
    const estado = uso ? 'Terminada' : enCurso ? 'Quedan ' + c.restantes + ' jornadas' :
      a.fase < obra.fase ? 'Requiere ' + DATA.aldea.fases[obra.fase].nombre : obra.coste + ' oro  ·  ' + obra.duracion + ' jornadas';
    t(x+83,222,estado,15,uso ? HEX.vida : HEX.hielo);
    obra.rutas.forEach((ruta,j) => {
      const y = 282 + j*139;
      const elegida = (uso || (enCurso && c.ruta)) === ruta.id;
      const btn = boton(s,x+159,y,281,41,ruta.nombre,() => {
        s.propuesta = { obra,ruta }; s.mostrar();
      },{size:15,fill:elegida ? 0x315544 : COL.panel2});
      if (s.propuesta?.ruta.id === ruta.id || elegida) btn.setBorde(COL.oro);
      s.add2(btn.setActivo(puedeConstruir(e,obra)));
      t(x+21,y+35,ruta.texto,16,elegida ? HEX.vida : HEX.tinta).setWordWrapWidth(276);
    });
  });
  const p = s.propuesta;
  if (p && puedeConstruir(e,p.obra)) {
    t(250,595,p.obra.nombre + '   ·   ' + p.ruta.nombre + '   ·   ' + p.obra.coste + ' oro',17,HEX.oro);
    s.add2(boton(s,1115,610,246,46,'Empezar obra',() => {
      if (!construir(e,p.obra.id,p.ruta.id)) return;
      s.propuesta = null; guardar(e); volver();
    },{size:17,fill:0x3a3218}));
  } else t(250,591,c ? 'La construcción avanza al terminar cada jornada de liga.' : 'Elige un uso para ver el coste y confirmar la obra. No cuenta como nivel de edificio.',16,HEX.tenue);
}
