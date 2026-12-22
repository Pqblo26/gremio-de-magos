import { aciertos, minimoOral, pregunta, responder } from './oralExamen.js';
import { texto, boton, panel, HEX, COL } from './ui.js';

export function mostrarOral(s, guardar) {
  const e = s.e, q = pregunta(e), dada = e.oral?.[e.ronda];
  s.limpiar();
  s.cabecera('Prueba oral · ' + (e.ronda+1) + '/5', 'Una respuesta por ronda. Puedes volver sin contestar. La pregunta cambia al superar la prueba oficial.');
  s.add2(panel(s,640,205,1110,174));
  s.add2(texto(s,640,158,q.titulo,23,HEX.oro).setOrigin(0.5));
  s.add2(texto(s,640,227,q.texto,21,HEX.tinta,{align:'center',wordWrap:{width:1010}}).setOrigin(0.5));
  q.opciones.forEach((opcion,i) => {
    const correcta = dada && opcion === q.solucion;
    const marcada = opcion === dada?.opcion;
    const b = boton(s,260+380*i,362,352,88,opcion,()=>{
      if (!responder(e,opcion)) return;
      guardar(e);
      mostrarOral(s,guardar);
    },{fill:correcta ? 0x315544 : marcada ? 0x653143 : COL.panel2,size:21});
    if (marcada) b.setBorde(COL.oro);
    if (dada) b.rect.disableInteractive();
    s.add2(b);
  });
  const nota = dada ? (dada.correcta ? 'Respuesta correcta' : 'Respuesta incorrecta') : 'Elige una respuesta para registrarla';
  s.add2(texto(s,640,457,nota,22,dada ? (dada.correcta ? HEX.vida : HEX.mal) : HEX.hielo).setOrigin(0.5));
  if (dada) s.add2(texto(s,640,513,q.explicacion,18,HEX.tinta,{align:'center',wordWrap:{width:1040}}).setOrigin(0.5));
  s.add2(texto(s,640,585,`Aciertos · ${aciertos(e)}/5     Con ${minimoOral} aciertos y el aprobado desbloqueas un rival de honor secreto.`,18,HEX.oro).setOrigin(0.5));
  s.add2(boton(s,640,654,320,50,'Volver al equipo',()=>s.mostrar()));
}
