import { DATA } from './data.js';
import { texto, boton, HEX, COL } from './ui.js';
import { retos, elegirReto, creditos, leccionDe, estudiar } from './meritosExamen.js';

export function mostrarMeritos(s, guardar, alumno = null, tema = null) {
  const e = s.e;
  s.limpiar();
  s.cabecera('Retos y lecciones', 'En las cuatro primeras pruebas puedes aceptar un reto. Si ganas, obtienes un crédito para una lección durante este examen.');
  const cambiar = id => {
    if (elegirReto(e,id)) guardar(e);
    mostrarMeritos(s,guardar);
  };
  if (retos(e).length) {
    retos(e).forEach((r,i) => {
      const b = boton(s,280+495*i,179,478,130,'',()=>cambiar(e.reto === r.id ? null : r.id),{fill:COL.panel2});
      if (e.reto === r.id) b.setBorde(COL.oro);
      b.add(texto(s,-218,-46,(e.reto === r.id ? 'Activo · ' : '') + r.nombre,21,HEX.oro));
      b.add(texto(s,-218,-9,r.texto,16,HEX.tinta,{wordWrap:{width:432}}));
      s.add2(b);
    });
    const normal = boton(s,1130,179,210,130,'Sin reto',()=>cambiar(null),{fill:COL.panel2});
    if (!e.reto) normal.setBorde(COL.oro);
    s.add2(normal);
  } else {
    s.add2(texto(s,640,174,'Prueba final · Usa tus últimos créditos antes de enfrentarte a la escolta.',22,HEX.hielo).setOrigin(0.5));
  }
  s.add2(texto(s,40,265,`Créditos disponibles · ${creditos(e)}`,22,HEX.oro));
  s.add2(texto(s,410,269,'Elige un miembro y una lección. Cada uno puede aprender una sola vez.',16,HEX.tenue));
  e.plantel.forEach((id,i) => {
    const hecha = leccionDe(e,id);
    const b = boton(s,187+(i%4)*302,344+84*Math.floor(i/4),292,76,'',()=>mostrarMeritos(s,guardar,id,tema));
    b.add(texto(s,0,-13,DATA.personajes[id].nombre,17,HEX.tinta).setOrigin(0.5));
    b.add(texto(s,0,13,hecha?.nombre || (e.titulares.includes(id) ? 'Titular' : 'Suplente'),14,hecha ? HEX.vida : HEX.tenue).setOrigin(0.5));
    if (alumno === id) b.setBorde(COL.oro);
    s.add2(b.setActivo(!hecha && creditos(e)>0));
  });
  DATA.examen.lecciones.forEach((l,i) => {
    const b = boton(s,236+i*403,534,390,98,'',()=>mostrarMeritos(s,guardar,alumno,l),{fill:COL.panel2,papel:true});
    b.add(texto(s,0,-17,l.nombre,19,HEX.oro).setOrigin(0.5));
    b.add(texto(s,0,15,l.texto,16).setOrigin(0.5));
    if (tema === l) b.setBorde(COL.oro);
    s.add2(b.setActivo(!!alumno));
  });
  s.add2(boton(s,184,651,288,52,'Volver',()=>s.mostrar()));
  const etiqueta = alumno && tema ? `${DATA.personajes[alumno].nombre} · Aprender ${tema.nombre} por 1 crédito` : 'Elige alumno y lección';
  s.add2(boton(s,816,651,710,52,etiqueta,()=>{
    if (!estudiar(e,alumno,tema.id)) return;
    guardar(e);
    mostrarMeritos(s,guardar);
  },{fill:0x315544}).setActivo(!!alumno && !!tema));
}
