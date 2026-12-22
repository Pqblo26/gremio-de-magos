import { DATA } from './data.js';
import { texto, boton, HEX, COL } from './ui.js';
import { tecnicas, reserva, recuperar } from './recompensasExamen.js';

export function mostrarGrimorio(s, guardar, id = s.e.inicial || s.e.plantel[0], sale = null, entra = null) {
  const e = s.e;
  s.limpiar();
  s.cabecera('Grimorio personal', 'Elige una técnica equipada y otra de la reserva para intercambiarlas. Puedes deshacer el cambio entre pruebas sin coste.');
  e.plantel.forEach((t,i) => {
    const n = reserva(e,t).length;
    const b = boton(s,187+(i%4)*302,126+51*Math.floor(i/4),292,46,
      DATA.personajes[t].nombre + (n ? ' · '+n+' en reserva' : ''),()=>mostrarGrimorio(s,guardar,t),{size:15});
    if (t === id) b.setBorde(COL.oro);
    s.add2(b);
  });
  const activas = tecnicas(e,id), guardadas = reserva(e,id);
  s.add2(texto(s,40,218,'Equipadas · ' + DATA.personajes[id].nombre,20,HEX.oro));
  s.add2(texto(s,660,218,'En reserva',20,HEX.oro));
  const ficha = (hid,x,y,activa,accion) => {
    const h = DATA.habilidades[hid];
    const b = boton(s,x,y,580,89,'',accion);
    if (activa) b.setBorde(COL.oro);
    b.add(texto(s,-269,-34,h.nombre,17,HEX.hielo));
    b.add(texto(s,266,-33,`${h.coste} maná · ${h.cd} s`,15,HEX.tenue).setOrigin(1,0));
    b.add(texto(s,-269,-7,h.desc,14,HEX.tinta,{wordWrap:{width:534}}));
    s.add2(b);
  };
  activas.forEach((h,i) => ficha(h,330,297+94*i,sale === i,()=>mostrarGrimorio(s,guardar,id,i,entra)));
  guardadas.forEach((h,i) => ficha(h,950,297+94*i,entra === h,()=>mostrarGrimorio(s,guardar,id,sale,h)));
  if (!guardadas.length) s.add2(texto(s,670,277,'Al copiar un hechizo, la técnica sustituida se guardará aquí. Cada miembro solo puede usar su propio grimorio.',17,HEX.tenue,{wordWrap:{width:530}}));
  const firma = DATA.personajes[id].firma;
  if (firma) s.add2(texto(s,40,565,'Firma fija · '+DATA.habilidades[firma].nombre,17,HEX.oro));
  s.add2(boton(s,190,667,300,48,'Volver',()=>s.mostrar()));
  const listo = sale !== null && !!entra;
  const etiqueta = listo ? `Cambiar ${DATA.habilidades[activas[sale]].nombre} por ${DATA.habilidades[entra].nombre}` : 'Elige dos técnicas';
  s.add2(boton(s,820,667,788,48,etiqueta,()=>{
    if (!recuperar(e,id,sale,entra)) return;
    guardar(e);
    mostrarGrimorio(s,guardar,id);
  },{fill:0x315544,size:16}).setActivo(listo));
}
