import { DATA } from './data.js';
import { prepararHonor, iniciarHonor } from './honorExamen.js';
import { aciertos, minimoOral } from './oralExamen.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { texturaDe, escalar } from './sprites.js';

const nombres = ids => ids.map(id => DATA.personajes[id].nombre).join(', ');
const resultado = { L:'Victoria', R:'Derrota', empate:'Empate' };

export function mostrarHonor(s, guardar, elegido = null) {
  s.limpiar();
  s.cabecera('Prueba de honor', 'Un duelo opcional con tus cinco titulares finales, sin banquillo ni pergaminos. Conservas el aprobado. Solo hay una oportunidad.');
  const opciones = DATA.examen.honor.filter(h => prepararHonor(s.e,h.id));
  const secreto = opciones.length === 4;
  opciones.forEach((h,i) => {
    const x = secreto ? 175+310*i : 240+400*i;
    const rival = prepararHonor(s.e,h.id).rival;
    const b = boton(s,x,328,secreto ? 300 : 380,420,'',()=>mostrarHonor(s,guardar,h));
    if (elegido === h) b.setBorde(COL.oro);
    b.add(texto(s,0,-169,h.nombre,secreto ? 19 : 22,HEX.oro).setOrigin(0.5));
    b.add(texto(s,0,-127,h.texto,secreto ? 14 : 16,HEX.tinta,{align:'center',wordWrap:{width:secreto ? 264 : 330}}).setOrigin(0.5,0));
    rival.titulares.forEach((id,j) => b.add(escalar(s.add.image((j-2)*(secreto ? 52 : 64),0,texturaDe(s,id)),4)));
    b.add(texto(s,0,41,nombres(rival.titulares),15,HEX.tenue,{align:'center',wordWrap:{width:secreto ? 264 : 338}}).setOrigin(0.5,0));
    b.add(texto(s,0,116,rival.formacion + (h.nivel != null ? ' · Nivel '+h.nivel : ' · Tus niveles'),17,HEX.hielo).setOrigin(0.5));
    b.add(texto(s,0,163,h.distincion,18,HEX.vida).setOrigin(0.5));
    s.add2(b);
  });
  const pista = secreto ? 'Has desbloqueado la Última lección.' : `Rival secreto · Requiere ${minimoOral} aciertos en la prueba oral.`;
  s.add2(texto(s,640,568,pista + ' No se conceden cristales adicionales.',17,HEX.tenue).setOrigin(0.5));
  s.add2(boton(s,220,644,258,54,'Volver',()=>s.mostrar()));
  s.add2(boton(s,800,644,656,54,elegido ? 'Desafiar · '+elegido.nombre : 'Elige un rival',()=>{
    const cfg = iniciarHonor(s.e,elegido.id);
    if (!cfg) return;
    guardar(s.e);
    s.scene.start('Battle',cfg);
  },{fill:0x315544}).setActivo(!!elegido));
}

function repasarOral(s) {
  s.limpiar();
  s.cabecera('Repasar el oral', 'Puedes consultar tus respuestas y su explicación. La nota se conserva.');
  DATA.examen.oral.forEach((modelo,i) => {
    const r = s.e.oral?.[i], y = 152+i*105;
    s.add2(panel(s,640,y,1190,100));
    s.add2(texto(s,68,y-30,modelo.nombre,18,HEX.oro));
    if (!r) {
      s.add2(texto(s,68,y+6,'Sin respuesta',16,HEX.tenue));
      return;
    }
    const nota = r.correcta ? 'Acierto' : 'Error';
    s.add2(texto(s,68,y+6,nota + ' · ' + r.opcion,16,r.correcta ? HEX.vida : HEX.mal));
    const estilo = { wordWrap:{ width:868 } };
    s.add2(texto(s,340,y-40,r.texto || 'Pregunta anterior sin enunciado guardado',16,HEX.tinta,estilo));
    s.add2(texto(s,340,y+2,r.explicacion || '',15,HEX.hielo,estilo));
  });
  s.add2(boton(s,640,670,240,46,'Volver al acta',()=>mostrarActa(s)));
}

export function mostrarActa(s) {
  const e = s.e;
  s.limpiar();
  s.cabecera('Acta del examen', `Prueba oral · ${aciertos(e)} aciertos. Se registra el último intento oficial de cada prueba. Los ensayos no cuentan.`);
  if (e.oral) s.add2(boton(s,626,36,215,42,'Repasar el oral',()=>repasarOral(s),{size:16}));
  if (e.codigo) s.add2(texto(s,930,35,(e.simulacro ? 'Simulacro ' : 'Código ') + e.codigo,17,HEX.hielo).setOrigin(0.5));
  DATA.examen.pruebas.forEach((p,i) => {
    const fila = e.acta?.[i], y = 150+i*99;
    s.add2(panel(s,640,y,1190,94));
    s.add2(texto(s,68,y-30,p.nombre,18,HEX.oro));
    if (!fila) {
      s.add2(texto(s,314,y-10,i < e.ronda ? 'Superada sin datos anteriores' : 'Sin intentos registrados',17,HEX.tenue));
      return;
    }
    s.add2(texto(s,68,y,`${resultado[fila.resultado]} · ${fila.intentos} ${fila.intentos === 1 ? 'intento' : 'intentos'}`,15,HEX.hielo));
    s.add2(texto(s,310,y-30,`${fila.rival} · ${fila.formacion} · ${nombres(fila.titulares)}`,16));
    const apoyo = fila.apoyo && 'Apoyo de ' + DATA.personajes[fila.apoyo].nombre;
    const detalles = [fila.reto, fila.pergamino, apoyo, fila.practica].filter(Boolean).join(' · ');
    s.add2(texto(s,310,y-5,detalles || 'Sin reto, pergamino ni apoyo',15,HEX.tenue));
    if (fila.premio) s.add2(texto(s,310,y+17,fila.premio,15,HEX.vida));
  });
  const lecciones = Object.entries(e.lecciones || {}).map(([id,t]) => DATA.personajes[id].nombre + ' · ' + DATA.examen.lecciones.find(l=>l.id===t)?.nombre);
  s.add2(texto(s,640,617,lecciones.join('    /    ') || 'Sin lecciones aprendidas',16,HEX.vida).setOrigin(0.5));
  s.add2(boton(s,640,670,240,46,'Volver',()=>s.mostrar()));
}
