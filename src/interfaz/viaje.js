// Pantallas del Viaje al norte: salida, compañeros, camino, pueblo, ruinas, grupo y final.
// La lógica está en scenes/ViajeScene.js y core/*Viaje.js; las consultas (diario, historias…), en viajeAparte.js.
import { pintar, ico, t, cromo, retrato, nombre, letra, encuadre, urlSprite } from './capa.js';
import { pintarModo } from './marco.js';
import { consejoCapa } from './guia.js';
import { DATA } from '../core/data.js';
import { ROL, RAREZA, mediaCon, resumenHabilidades } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
import { volverAldea } from '../core/salida.js';
import { ERAS, ETAPAS_POR_ERA, INICIALES, INTENTOS, MAX_GRUPO, TIPOS, VENTAJAS, entrenosLibres, especie, etapaVital, extraRecuerdos, formacionPara, nivelEdad, precioRecluta } from '../core/viaje.js';
import { avisoMejora, decisionPueblo, efectoPueblo, encuentro, impedimento, preverEdad, relevo, resumenMejora } from '../core/puebloViaje.js';
import { modsCampamento, preparacionActiva } from '../core/campamentoViaje.js';
import { mentorDe } from '../core/aprendizViaje.js';
import { desvio, epilogo } from '../core/historiasViaje.js';
import { estampa, muneco, pago } from './estampa.js';

const ICONO = { combate: 'espadas', atajo: 'rayo', pueblo: 'posada', ruinas: 'ruinas', entrenar: 'entreno', festival: 'farolillo', jefe: 'calavera' };
export const anos = (n) => `${n} ${n === 1 ? 'año' : 'años'}`;
export const stat = (k) => (k === 'mana' ? 'maná' : k);
export const efectos = (extra) => Object.entries(extra).map(([k, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} de ${stat(k)}`).join(' · ');
/** Dónde ocurre cada parada. Los combates usan el campo de la era. */
const SITIO = { pueblo: 'villa', ruinas: 'santuario', entrenar: 'patio', festival: 'bt_aldea' }, CAMPO = ['bt_aldea', 'bt_bosque', 'bt_paramo', 'bt_nieve'];
export const PAISAJE = ['pradera', 'bosque', 'paramo', 'nieve'], PUEBLO = ['cocina', 'aula', 'puerta', 'posada'];
/** Gente repartida de pie por una estampa. */
export const corro = (ids, { a = 'ficha', alto = 11, pie = 7, gira = false, de = 0, ancho = 100, cl = () => '', rotulo = () => '' } = {}) => ids.map((id, i) => muneco(id, de + (i + .5) / ids.length * ancho, { alto, pie: pie + (i % 2) * 9, gira, a: `${a}${a.endsWith('/') ? '' : ':'}${id}`, cl: cl(id), rotulo: rotulo(id) })).join('');
const vidas = (n) => Array.from({ length: INTENTOS }, (_, i) => `<span${i < n ? '' : ' class="gasta4"'}>${ico('corazon', 2.4)}</span>`).join('');
export const chipsViaje = (e) => [`Año ${e.anos}`, `${ico('oro', 2.6)}${e.oro}`, vidas(e.intentos)];
const edadDe = (id) => ({ humano: 'Humano: se retira a los 68', enano: 'Enano: vive siglos', elfo: 'Elfo: no envejece', demonio: 'Demonio: no envejece' })[especie(id)] || 'Humano: se retira a los 68';

/** Pinta una pantalla del Viaje. Si es la misma que ya estaba, se refresca sin animación. */
export function pantalla(s, clave, titulo, chips, html, acciones = {}) {
  const quieta = s.ultima === clave;
  s.ultima = clave;
  const mods = (id) => (s.e?.grupo.some((m) => m.id === id) ? modsCampamento(s.e)[id] : undefined);
  return pintarModo(s, titulo, chips, html, {
    quieta, clase: `viaje4 ${clave}4`,
    acciones: { ficha: (id) => abrirFicha(s, id, { mods: mods(id), tiene: true }), ...acciones },
  });
}
export const avisoDe = (e) => (e.aviso ? `<p class="panel nota3 aviso4">${t(e.aviso)}</p>` : '');

/** Una persona del grupo. o.a: acción del botón; o.nota: última línea; o.cl: clases; o.no: apagada. */
export function miembro(s, m, o = {}) {
  const e = s.e, c = DATA.personajes[m.id], tit = e.titulares.includes(m.id), v = etapaVital(m), baja = nivelEdad(m);
  const tono = { '#ee6b6b': 'mal4', '#f6e27a': 'ojo4', '#5fcf8a': 'bien4' }[v.color] || 'azul4';
  const papel = tit ? 'Titular' : e.aprendiz === m.id && mentorDe(e, m.id) ? 'Aprendiz' : 'Reserva';
  return `<button class="gente4 ${tit ? 'tit4' : ''} ${o.cl || ''}" data-a="${o.a || `ficha:${m.id}`}" data-ficha="${m.id}" ${o.no ? 'disabled' : ''}>${retrato(s, m.id, 7.2, '#bfe0f7')}<span><b class="t" style="font-size:${letra(m.id, 2.1, 13)}rem">${t(c.nombre)}</b>
    <i title="${baja ? `Por la edad rinde como nivel ${m.nivel + baja}` : ''}">Nivel ${m.nivel}${baja ? ` <em class="mal4">(${baja})</em>` : ''} · ${m.edad} años</i><i>${ROL[c.rol]}${papel === 'Titular' ? '' : ` · ${papel}`}</i><i class="${o.tono || (o.nota ? '' : tono)}">${t(o.nota || v.texto)}</i></span></button>`;
}
export const grupo = (s, op = () => ({}), lista = s.e.grupo) => `<div class="grupo4 ${lista.length > 5 ? 'lleno4' : ''}" style="--n:${lista.length <= 5 ? 5 : 4}">${lista.map((m, i) => miembro(s, m, op(m, i))).join('')}</div>`;
function cabGrupo(e) {
  const rec = Object.entries(extraRecuerdos(e)).map(([k, n]) => `+${n} de ${stat(k)}`).join(', ');
  return `<div class="cabg4"><b class="t">Tu grupo, ${e.grupo.length} de ${MAX_GRUPO}</b>${rec ? `<small>${ico('corona', 2.2)}Recuerdos de ${t(e.recuerdos.map((r) => r.de).join(', '))}: ${rec}</small>` : ''}</div>`;
}

// ===== Salida =====
export function mostrarSalida(s, record) {
  pantalla(s, 'salida', 'Viaje al norte', [record && `Mejor viaje: ${anos(record.anos)} y ${record.recuerdos} recuerdos`], `<p class="panel nota3">Cuatro eras hasta Aureole. Cada parada cuesta años: los humanos envejecen y se retiran, pero su recuerdo fortalece al grupo. Elige con quién empiezas. Después eliges a cuatro compañeros.</p>
    <div class="tres4">${INICIALES.map((id) => `<div class="panel inicio4"><button class="ventana4" data-a="ficha:${id}" aria-label="Ver ficha">${encuadre(id)}</button><b class="t">${t(nombre(id))}</b><i>Media ${mediaCon(id, 0, VENTAJAS[id].extra)} · ${ROL[DATA.personajes[id].rol]}</i><p>${t(VENTAJAS[id].nota)}</p><button class="btn ver" data-a="empezar:${id}">Elegir a ${t(nombre(id))}</button></div>`).join('')}</div>`, {
    empezar: (id) => s.empezar(id),
  });
}

// ===== Ofertas de compañeros =====
function oferta(s, id, precio) {
  if (!id) return '<div class="panel oferta4 vacia4"><b class="t">Ya va con vosotros</b></div>';
  const c = DATA.personajes[id], coste = precio ? precio(id) : 0, falta = coste > s.e.oro;
  return `<div class="panel oferta4"><button class="ventana4" data-a="ficha:${id}" aria-label="Ver ficha">${encuadre(id)}</button><div class="que3"><b class="t" style="font-size:${letra(id, 2.9, 11)}rem">${t(c.nombre)}</b><i><b>${ROL[c.rol]}</b> · ${RAREZA[c.rareza].nombre} · media ${mediaCon(id)}</i><i>${edadDe(id)}</i><p>${t(resumenHabilidades(id))}</p>
    <button class="btn chico ver" data-a="elige:${id}" ${falta ? 'disabled' : ''}>${falta ? `Faltan ${coste - s.e.oro} de oro` : coste ? `Reclutar por ${coste}` : 'Elegir'}</button></div></div>`;
}
export function mostrarOfertas(s, titulo, frase, alElegir) {
  const e = s.e;
  pantalla(s, `companeros-${e.grupo.length}`, titulo, chipsViaje(e), `<p class="panel nota3">${frase}</p><div class="tres4">${e.ofertas.filter(Boolean).map((id) => oferta(s, id)).join('')}</div><div>${cabGrupo(e)}${grupo(s)}</div>${avisoDe(e)}`, { elige: alElegir });
}

// ===== El camino =====
function recorrido(e) {
  return `<div class="panel camino4">${ERAS.map((era, i) => `<span class="${i === e.era ? 'aqui' : i < e.era ? 'hecha' : ''}"><small>${t(era.nombre)}</small><u>${Array.from({ length: ETAPAS_POR_ERA }, (_, k) => `<i class="${i < e.era || (i === e.era && k < e.etapa) ? 'si' : i === e.era && k === e.etapa ? 'yo' : ''} ${k === ETAPAS_POR_ERA - 1 ? 'jefe' : ''}"></i>`).join('')}</u></span>`).join('')}</div>`;
}
function parada(s, o, i) {
  const e = s.e, T = TIPOS[o.tipo], jefe = o.tipo === 'jefe', era = ERAS[e.era], cerrada = o.tipo === 'entrenar' && !entrenosLibres(e), mia = s.mediaGrupo();
  const pj = (e.titulares.length ? e.titulares : e.grupo.map((m) => m.id)).slice(0, 3), previa = o.rival ? '' : s.vistaPrevia(o).split('\n').filter(Boolean).map((l) => `<span class="${/^(Ojo|Al llegar)/.test(l) ? 'mal4' : ''}">${t(l)}</span>`).join('');
  let duelo = '', dentro = corro(pj, { alto: 8.5, de: 16, ancho: 68, pie: 3 }) + (previa ? `<p class="cartel8">${previa}</p>` : '');
  if (o.rival) {
    const med = Math.round(o.rival.titulares.reduce((a, id) => a + mediaCon(id, o.rival.mods[id]?.nivel || 0), 0) / o.rival.titulares.length);
    dentro = `${corro(o.rival.titulares, { a: `rival:${i}/`, alto: jefe ? 12 : 11, gira: true, pie: 4 })}`;
    duelo = `<div class="medias8"><b class="t">${mia}</b><strong class="t">VS</strong><b class="t ${med > mia + 4 ? 'duro8' : ''}">${med}</b></div>`;
  }
  const cuerpo = estampa(SITIO[o.tipo] || CAMPO[e.era], dentro, { cl: previa ? 'llena8 sube8' : 'llena8', y: 90 });
  const boton = { pueblo: 'Ir al pueblo', ruinas: 'Explorar', entrenar: 'Quedarse', festival: 'Ir a la fiesta', jefe: 'Desafiar', atajo: 'Tomar el atajo' }[o.tipo] || 'Luchar';
  return `<div class="panel parada4 ${jefe ? 'jefe' : ''}" title="${t(jefe ? era.jefe.desc : T.desc)}"><div class="cab4">${ico(ICONO[o.tipo], 4.4)}<b class="t">${t(jefe ? era.jefe.nombre : T.nombre)}</b>${duelo}<strong class="${o.anos >= 4 ? 'mal4' : ''}">${o.anos ? `+${anos(o.anos)}` : 'Sin años'}</strong></div>${cuerpo}<button class="btn chico ${jefe ? 'oro' : 'ver'}" data-a="parada:${i}" ${cerrada ? 'disabled' : ''}>${cerrada ? 'Ya habéis entrenado' : boton}</button></div>`;
}
export function mostrarCamino(s) {
  const e = s.e, h = e.historias[e.era], plan = preparacionActiva(e), nueva = h.eleccion == null, sec = desvio(e), carta = !e.cartas?.[e.era];
  const b = (a, i, n, oro) => `<button class="btn chico ${oro ? 'oro' : ''}" data-a="${a}">${ico(i, 2.8)}${t(n)}</button>`;
  pantalla(s, 'camino', 'Viaje al norte', chipsViaje(e), `${recorrido(e)}
    <div class="tres4">${e.opciones.map((o, i) => parada(s, o, i)).join('')}</div>
    <div class="barra4">${b('carta', 'encargos', carta ? 'Carta del norte' : 'Leer el diario', carta)}${b('historias', 'biblioteca', nueva ? 'Nueva historia' : sec ? 'Desvío secreto' : 'Historias', nueva || sec)}${b('campamento', 'farolillo', plan?.nombre || (e.campamentos?.[e.era] ? 'Campamento usado' : 'Campamento'), plan)}${b('pueblos', 'posada', 'Pueblos')}${b('mapa', 'temporada', 'Mapa')}${b('grupo', 'alineacion', 'Ordenar el grupo')}</div>
    <div>${cabGrupo(e)}${grupo(s)}</div>${avisoDe(e)}`, {
    parada: (i) => s.elegirOpcion(e.opciones[i]), rival: (k) => { const [i, id] = k.split('/'); abrirFicha(s, id, { mods: e.opciones[i].rival.mods[id] }); },
    carta: () => { e.fase = 'cartas'; s.mostrar(); }, historias: () => s.abrir('historias'), campamento: () => s.abrir('campamento'), pueblos: () => s.abrir('pueblos'),
    mapa: () => { e.fase = 'mundo'; s.mostrar(); }, grupo: () => { e.fase = 'grupo'; s.mostrar(); },
  });
  consejoCapa(s, 'viaje');
}

// ===== Pueblo =====
export function mostrarPueblo(s) {
  const e = s.e, d = decisionPueblo(e), q = encuentro(e), usado = e.relevos?.[e.era], lleno = e.grupo.length >= MAX_GRUPO;
  pantalla(s, 'pueblo', 'Pueblo', chipsViaje(e), `<div class="tres4">${lleno ? '<div class="panel vacia4 ancha4"><b class="t">El grupo está completo</b><p>No caben más de ocho personas.</p></div>' : e.ofertas.map((id) => oferta(s, id, precioRecluta)).join('')}</div>
    <div class="dos4"><div class="panel encargo4">${ico('aldea', 5)}<span><b class="t">${t(q.titulo)}</b><p>${d ? t(`${d.opcion.nombre}${d.id ? ` · ${nombre(d.id)}` : ''}: ${efectoPueblo(d.opcion)}`) : 'Encuentro opcional. Una elección por era.'}</p></span>${d ? '<em>Hecho</em>' : `<button class="btn chico azu" data-a="encuentro" ${e.grupo.length ? '' : 'disabled'}>Entrar</button>`}</div>
      <div class="panel encargo4">${ico('grimorio', 5)}<span><b class="t">${t(relevo.titulo)}</b><p>${usado ? t(`${nombre(usado.id)}: +${usado.niveles} de nivel`) : e.recuerdos.length ? 'Alguien aprende de las notas de un retirado.' : 'Hará falta el recuerdo de alguien que se haya retirado.'}</p></span>${usado ? '<em>Hecho</em>' : `<button class="btn chico azu" data-a="relevo" ${e.recuerdos.length && e.grupo.length ? '' : 'disabled'}>Estudiar</button>`}</div>
      <button class="btn oro" data-a="seguir">Seguir el viaje</button></div>
    <div>${cabGrupo(e)}${grupo(s)}</div>${avisoDe(e)}`, {
    elige: (id) => s.reclutar(id), encuentro: () => mostrarEncuentro(s), relevo: () => s.abrir('relevos'), seguir: () => s.seguir(),
  });
}
export function mostrarEncuentro(s, i = null, id = null) {
  const e = s.e, q = encuentro(e), o = q.opciones[i], m = e.grupo.find((x) => x.id === id), tiempo = o || q.opciones.find((x) => x.anos);
  const riesgos = tiempo?.anos ? preverEdad(e, tiempo.anos) : [];
  let frase = tiempo ? `«${tiempo.nombre}» hace pasar otro año. Abajo ves a quién le afecta.` : 'Elige una opción para ver sus efectos antes de confirmar.';
  if (o) {
    const bajas = riesgos.filter((r) => r.retiro).length;
    frase = o.individual ? (m ? `${nombre(id)}: ${efectoPueblo(o)}. ${avisoMejora(m)}` : 'Elige a alguien del grupo.') : `${efectoPueblo(o)}.${o.anos ? ` ${bajas ? `Se retirarían ${bajas}.` : 'No se retira nadie.'}` : ''}`;
  }
  pantalla(s, 'encuentro', q.titulo, chipsViaje(e), `${estampa(PUEBLO[e.era], `${corro(e.titulares, { alto: 10.5, de: 14, ancho: 72 })}<p class="cartel8 arriba8">${t(q.texto)}</p>`, { cl: 'baja8', y: 80 })}
    <div class="dos4 iguales4">${q.opciones.map((x, k) => { const no = impedimento(e, x); return `<div class="panel opcion4 ${k === i ? 'si' : ''}"><b class="t">${t(x.nombre)}</b>${pago(x)}<p class="${no ? 'mal4' : ''}">${t(no || `${x.individual ? 'Para una persona' : x.extra ? 'Para todo el grupo' : 'Para la expedición'}.`)}</p><button class="btn chico ${k === i ? 'oro' : ''}" data-a="opcion:${k}" ${no ? 'disabled' : ''}>${k === i ? 'Elegida' : 'Elegir'}</button></div>`; }).join('')}</div>
    ${grupo(s, (x, k) => {
    const no = o?.individual && impedimento(e, o, x), malo = no || riesgos[k]?.texto;
    const nota = malo || ((o?.extra || o?.xp) && resumenMejora(e, x, o, riesgos[k])) || '';
    return { nota, tono: malo ? 'mal4' : nota ? 'bien4' : '', no: !!no, cl: x === m ? 'si' : '', a: o?.individual ? `quien:${x.id}` : undefined };
  })}
    <div class="panel pie4"><p>${t(frase)}</p><button class="btn chico" data-a="volver">Volver al pueblo</button><button class="btn chico ver" data-a="confirmar" ${o && (!o.individual || m) ? '' : 'disabled'}>Confirmar</button></div>`, {
    opcion: (k) => mostrarEncuentro(s, +k), quien: (x) => mostrarEncuentro(s, i, x), volver: () => s.mostrar(), confirmar: () => s.confirmarPueblo(i, id),
  });
}

// ===== Ruinas =====
export function mostrarRuinas(s) {
  const e = s.e, hay = e.grimorio.filter((g) => e.grupo.some((m) => m.id === g.id));
  pantalla(s, 'ruinas', 'Ruinas antiguas', chipsViaje(e), `<p class="panel nota3">Entre los escombros hay un grimorio. Solo os da tiempo a estudiar una página: elige quién la aprende.</p>
    <div class="tres4">${hay.map((g) => `<div class="panel oferta4"><button class="ventana4" data-a="ficha:${g.id}" aria-label="Ver ficha">${encuadre(g.id)}</button><div class="que3"><b class="t" style="font-size:${letra(g.id, 2.9, 11)}rem">${t(nombre(g.id))}</b><i>${ROL[DATA.personajes[g.id].rol]} · ${e.grupo.find((m) => m.id === g.id).edad} años</i><p class="gran4">${t(g.t)}</p><button class="btn chico ver" data-a="pagina:${e.grimorio.indexOf(g)}">Aprender</button></div></div>`).join('') || '<div class="panel vacia4 ancha4"><b class="t">No queda nadie que pueda estudiarlo</b><button class="btn ver" data-a="seguir">Salir de las ruinas</button></div>'}</div>
    <div>${cabGrupo(e)}${grupo(s)}</div>${avisoDe(e)}`, { pagina: (i) => s.aprenderPagina(e.grimorio[i]), seguir: () => s.seguir() });
}

// ===== Ordenar el grupo =====
export function mostrarGrupo(s) {
  const e = s.e, mentor = mentorDe(e, e.aprendiz);
  pantalla(s, 'grupo', 'Ordenar el grupo', chipsViaje(e), `<p class="panel nota3">Pulsa a alguien para que entre o salga del equipo. Luchan cinco y los demás esperan en la retaguardia del viaje.</p>
    ${grupo(s, (m) => ({ a: `titular:${m.id}`, no: !e.titulares.includes(m.id) && e.titulares.length >= 5 }))}
    ${estampa(PAISAJE[e.era], `${corro(e.titulares, { alto: 13, de: 8, ancho: 84, pie: 5 })}<div class="medias8"><b class="t">${s.mediaGrupo()}</b><strong class="t">${e.titulares.length} de 5</strong><b class="t">${formacionPara(e.titulares)}</b></div>`, { cl: 'llena8', y: 100 })}
    <div class="panel pie4">${ico('biblioteca', 5)}<p><b class="t">Aprendiz de viaje</b><br>${mentor ? t(`${nombre(mentor.id)} enseña a ${nombre(e.aprendiz)}.`) : 'Un suplente aprende de un titular de su rol con más nivel.'}</p><button class="btn chico azu" data-a="aprendiz" ${e.titulares.length === 5 && e.grupo.length > 5 ? '' : 'disabled'}>Elegir aprendiz</button></div>
    <div class="pie5"><button class="btn ver" data-a="volver">Volver al camino</button></div>`, {
    titular: (id) => s.alternarTitular(id), aprendiz: () => s.abrir('aprendices'), volver: () => s.cerrarGrupo(),
  });
}

// ===== Final =====
export function mostrarFin(s) {
  const e = s.e, fin = epilogo(e), gente = [...e.grupo.map((m) => ({ id: m.id, n: `${m.edad} años`, s: 'Llegó al final' })), ...e.retirados.map((r) => ({ id: r.id, n: `${r.edad} años`, s: `Se retiró en el año ${r.ano}`, r: 1 }))].slice(0, 14);
  s.ultima = 'fin';
  pintar(s, `${e.ganado ? '<div class="abs rayos3"></div>' : ''}<div class="abs fin4">
    <b class="tit ${e.ganado ? '' : 'R'}">${e.ganado ? 'Habéis llegado a Aureole' : 'El viaje termina aquí'}</b>
    <div class="chips4"><span class="chip">${anos(e.anos)}</span><span class="chip">${ico('espadas', 2.6)}${e.victorias} ${e.victorias === 1 ? 'victoria' : 'victorias'}</span><span class="chip">${ico('corona', 2.6)}${e.recuerdos.length} recuerdos</span>${e.cristales ? `<span class="chip">${ico('cristal', 2.6)}+${e.cristales}</span>` : ''}</div>
    <div class="panel desenlace4"><b class="t">${t(fin.titulo)}</b><p>${t(fin.texto)}</p>${e.ganado ? '' : `<small>Llegasteis hasta «${t(ERAS[Math.min(e.era, ERAS.length - 1)].nombre)}».</small>`}</div>
    <div class="panel todos4" style="--n:${gente.length > 7 ? 7 : gente.length}">${gente.map((g) => `<button data-a="ficha:${g.id}" class="${g.r ? 'ido4' : ''}"><span class="px" style="background-image:url(${urlSprite(g.id)})"></span><b class="t" style="font-size:${letra(g.id, 1.9, 12)}rem">${t(nombre(g.id))}</b><i>${g.n}</i><i>${g.s}</i></button>`).join('')}</div>
    ${e.aviso ? `<p class="panel nota3">${t(e.aviso)}</p>` : ''}
    <div class="fila3">${e.cartas ? '<button class="btn chico" data-a="diario">Leer el diario</button>' : ''}<button class="btn chico" data-a="historias">Historias</button><button class="btn chico" data-a="pueblos">Pueblos</button><button class="btn ver" data-a="nuevo">Nuevo viaje</button><button class="btn chico" data-a="salir">A la aldea</button></div></div>`, {
    clase: 'viaje4 final4', acciones: {
      ficha: (id) => abrirFicha(s, id, { tiene: true }), diario: () => { s.leerCartas = true; s.mostrar(); }, historias: () => s.abrir('historias'), pueblos: () => s.abrir('pueblos'), nuevo: () => s.otroViaje(), salir: () => volverAldea(s),
    },
  });
}
