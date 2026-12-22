import { DATA } from './data.js';
import { INICIALES, codigoValido } from './convocatoriaExamen.js';
import { texto, boton, panel, HEX, COL } from './ui.js';

export function mostrarConvocatoria(s, codigo = '', inicial = null) {
  s.limpiar();
  s.cabecera('Simulacro con código', 'Repite los rivales de otra convocatoria. Con las mismas decisiones verás los mismos aspirantes y ofertas. Cada combate es distinto.');
  s.add2(panel(s,340,350,568,488));
  s.add2(texto(s,340,157,'Código de cuatro cifras',21,HEX.hielo).setOrigin(0.5));
  s.add2(texto(s,340,226,codigo.padEnd(4,'–').split('').join('  '),42,HEX.oro).setOrigin(0.5));
  const escribir = valor => mostrarConvocatoria(s,valor,inicial);
  for (let i=0;i<10;i++) {
    const x = 340 + ((i+2)%3-1)*144;
    const y = 316+Math.floor((i-1)/3)*70;
    s.add2(boton(s,i ? x : 340,i ? y : 526,132,58,String(i),()=>escribir(codigo+i)).setActivo(codigo.length<4));
  }
  s.add2(boton(s,196,526,132,58,'Borrar',()=>escribir(codigo.slice(0,-1))).setActivo(!!codigo));
  s.add2(boton(s,484,526,132,58,'Limpiar',()=>escribir('')).setActivo(!!codigo));
  s.add2(texto(s,936,155,'Elige a tu inicial',22,HEX.oro).setOrigin(0.5));
  INICIALES.forEach((id,i)=>{
    const b = boton(s,936,240+81*i,438,64,DATA.personajes[id].nombre,()=>mostrarConvocatoria(s,codigo,id));
    if (id===inicial) b.setBorde(COL.oro);
    s.add2(b);
  });
  s.add2(texto(s,936,514,'Solo para practicar. Se puede guardar y continuar, pero no concede cristales, diplomas ni récords.',18,HEX.tenue,{align:'center',wordWrap:{width:480}}).setOrigin(0.5));
  s.add2(boton(s,340,652,310,52,'Volver',()=>s.mostrar()));
  s.add2(boton(s,936,652,438,52,'Empezar simulacro',()=>s.empezar(inicial,codigo),{fill:0x315544}).setActivo(!!inicial && codigoValido(codigo)));
}
