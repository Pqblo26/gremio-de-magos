import { DATA } from './data.js';
import { analizarEquipo, aplicarEquipo, apoyoDe, puedenPracticar } from './tacticaExamen.js';
import { prepararPrueba, retoActual } from './meritosExamen.js';
import { pergamino } from './pergaminos.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { ROL, mediaCon, resumenHabilidades } from './tarjeta.js';
import { texturaDe, escalar } from './sprites.js';

const nombre = id => DATA.personajes[id].nombre;

// El borrador se descarta al volver o salir de la escena.
export function mostrarTactica(s, guardar) {
  const e = s.e;
  let ids = [...e.titulares], formacion = e.formacion, sale = null, apoyo = e.apoyo, practica = e.practica;
  const pintar = () => {
    s.limpiar();
    s.cabecera('Mesa táctica', 'Pulsa un suplente para activar o quitar su apoyo. Para un relevo, elige primero al titular. Confirma con «Aplicar plan».');
    if (!puedenPracticar(e,apoyo,ids)) practica = null;
    const { mods } = prepararPrueba({ ...e, titulares:ids, apoyo, practica });
    const { filas, fuera, vinculos } = analizarEquipo(ids, formacion, e.ultimoRival.titulares);
    Object.keys(DATA.formaciones).forEach((f,i) => {
      const b = boton(s, 100 + 130*i, 130, 120, 42, f, () => { formacion = f; pintar(); });
      if (f === formacion) b.setBorde(COL.oro);
      s.add2(b);
    });
    s.add2(texto(s, 595, 118, `Fuera de rol · ${fuera}`, 18, fuera ? HEX.mal : HEX.vida));
    s.add2(texto(s, 810, 118, `Vínculos · ${vinculos.length}`, 18, HEX.oro));
    s.add2(texto(s, 980, 118, 'Banquillo', 19, HEX.oro));
    filas.forEach(({ id, rol, fuera, ventaja, aliados }, i) => {
      const y = 206 + 83*i;
      const b = boton(s, 490, y, 900, 78, '', () => { sale = sale === id ? null : id; pintar(); });
      if (sale === id) b.setBorde(COL.oro);
      b.add(escalar(s.add.image(-411, 0, texturaDe(s,id)), 4));
      const media = mediaCon(id, mods[id]?.nivel, mods[id]?.extra);
      b.add(texto(s,-372,-27,`${nombre(id)} · ${media}`,16,HEX.oro));
      b.add(texto(s,-372,1,ROL[rol] + (fuera ? ' · fuera de rol' : ''),14,fuera ? HEX.mal : HEX.vida));
      const objetivos = ventaja.map(nombre).join(', ') || 'ninguno';
      b.add(texto(s,-100,-29,'Ventaja contra ' + objetivos,14,HEX.hielo,{wordWrap:{width:530}}));
      b.add(texto(s,-100,9,'Vínculos · ' + (aliados.map(nombre).join(', ') || 'ninguno'),14,HEX.tenue));
      s.add2(b);
    });
    const banco = e.plantel.filter(id => !ids.includes(id));
    if (!banco.length) s.add2(texto(s,980,182,'Al fichar podrás probar cambios aquí.',16,HEX.tenue,{wordWrap:{width:230}}));
    banco.forEach((id,i) => {
      const efecto = apoyoDe(id);
      const b = boton(s,1100,228+i*134,280,128,'',() => {
        if (sale) {
          ids[ids.indexOf(sale)] = id;
          if (apoyo === id) apoyo = null;
          sale = null;
        } else apoyo = apoyo === id ? null : id;
        pintar();
      });
      if (apoyo === id) b.setBorde(COL.oro);
      b.add(texto(s,-123,-50,nombre(id),16,HEX.oro));
      b.add(texto(s,-123,-26,ROL[DATA.personajes[id].rol],14,HEX.tenue));
      if (sale) {
        b.add(texto(s,-123,0,resumenHabilidades(id,e.mods[id]?.habilidades),13,HEX.tinta,{wordWrap:{width:246}}));
      } else {
        b.add(texto(s,-123,0,(apoyo === id ? 'Activo · ' : '') + efecto.nombre,15,HEX.vida));
        b.add(texto(s,-123,24,efecto.texto,14,HEX.tinta));
      }
      s.add2(b);
    });
    s.add2(texto(s,40,590,'Fuera de rol pierdes vida, poder, defensa y velocidad. Cada vínculo aporta un 6 % de vida, poder y defensa a la pareja.',16,HEX.tenue));
    const plan = DATA.examen.practicas.find(p => p.id === practica);
    s.add2(boton(s,1040,660,390,50,plan ? 'Práctica · ' + plan.nombre : 'Práctica conjunta',()=>{
      elegirPractica(s,puedenPracticar(e,apoyo,ids),practica,id=>{ practica=id; pintar(); });
    },{size:17,fill:plan ? 0x315544 : COL.panel2}));
    s.add2(boton(s,170,660,260,50,'Volver',()=>s.mostrar()));
    s.add2(boton(s,640,660,350,50,'Aplicar plan',()=>{
      if (aplicarEquipo(e,ids,formacion,apoyo,practica)) { guardar(e); s.mostrar(); }
    },{fill:0x315544}));
  };
  pintar();
}

export function mostrarEnsayo(s) {
  s.limpiar();
  s.cabecera('Ensayo libre', 'Prueba tu formación contra el rival actual. La prueba oficial seguirá pendiente, sea cual sea el resultado.');
  const e = s.e;
  const { bonus, rival } = prepararPrueba(e);
  const efectos = [e.formacion, retoActual(e)?.nombre, pergamino(e)?.nombre,
    e.apoyo && 'Apoyo de ' + nombre(e.apoyo), DATA.examen.practicas.find(p=>p.id===e.practica)?.nombre];
  const porcentaje = n => ((n ?? 1)*100).toLocaleString('es-ES',{maximumFractionDigits:2}) + ' %';
  const resumen = b => 'Vida del sello ' + porcentaje(b?.sello) + '   ·   Coste de maná ' + porcentaje(b?.coste);
  s.add2(panel(s,640,336,980,460));
  s.add2(texto(s,640,198,efectos.filter(Boolean).join('   ·   '),18,HEX.hielo).setOrigin(0.5));
  s.add2(texto(s,640,243,'Tu equipo   ·   ' + resumen(bonus),17,HEX.vida).setOrigin(0.5));
  s.add2(texto(s,640,277,'Rival   ·   ' + resumen(rival.bonus),17,HEX.tinta).setOrigin(0.5));
  s.add2(texto(s,640,146,rival.nombre,28,HEX.oro).setOrigin(0.5));
  s.add2(texto(s,640,506,'Conservas la vida extra, los pergaminos y las recompensas pendientes.\nEl ensayo no concede cristales ni cuenta para los retos.',18,HEX.tinta,{align:'center',lineSpacing:8}).setOrigin(0.5));
  s.add2(texto(s,640,325,'El 100 % corresponde al valor habitual. El ensayo aplica los mismos efectos que la prueba.',16,HEX.tenue).setOrigin(0.5));
  s.add2(boton(s,444,411,340,66,'Practicar al mando',()=>s.combatir(false,true)));
  s.add2(boton(s,836,411,340,66,'Ver a la IA jugar',()=>s.combatir(true,true)));
  s.add2(boton(s,640,620,250,48,'Volver',()=>s.mostrar()));
}

function elegirPractica(s, disponible, actual, volver) {
  s.limpiar();
  s.cabecera('Práctica conjunta', 'Ficha a un aspirante, copia una técnica y activa el apoyo de un suplente. Puedes cambiar de práctica en cada prueba.');
  s.add2(texto(s,640,153,disponible ? 'Elige una práctica para el equipo' : 'Necesitas una copia y un apoyo activo',23,disponible ? HEX.vida : HEX.oro).setOrigin(0.5));
  DATA.examen.practicas.forEach((p,i)=>{
    const b = boton(s,380+520*i,320,480,196,'',()=>volver(p.id));
    if (p.id === actual) b.setBorde(COL.oro);
    b.add(texto(s,0,-50,p.nombre,24,HEX.oro).setOrigin(0.5));
    b.add(texto(s,0,20,p.texto,18,HEX.tinta,{align:'center',wordWrap:{width:396}}).setOrigin(0.5));
    s.add2(b.setActivo(disponible));
  });
  s.add2(texto(s,640,480,'Confirma con «Aplicar plan» en la mesa. El efecto se pierde si retiras el apoyo y no se aplica al duelo de honor.',17,HEX.tenue).setOrigin(0.5));
  s.add2(boton(s,450,600,310,52,'Volver',()=>volver(actual)));
  s.add2(boton(s,830,600,310,52,'Quitar práctica',()=>volver(null)).setActivo(!!actual));
}
