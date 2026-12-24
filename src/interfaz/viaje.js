// Pantallas del Viaje al norte: salida, compañeros, camino, pueblo, ruinas, grupo y final.
// La lógica está en scenes/ViajeScene.js y core/*Viaje.js; las consultas (diario, historias…), en viajeAparte.js.
import { pintar, ico, t, retrato, nombre, letra, busto, cuerpo } from './capa.js';
import { pintarModo } from './marco.js';
import { consejoCapa } from './guia.js';
import { DATA } from '../core/data.js';
import { ROL, RAREZA, mediaCon } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
import { volverAldea } from '../core/salida.js';
import { ERAS, ETAPAS_POR_ERA, INICIALES, INTENTOS, MAX_GRUPO, TIPOS, VENTAJAS, entrenosLibres, especie, etapaVital, extraRecuerdos, formacionPara, nivelEdad, precioRecluta } from '../core/viaje.js';
import { avisoMejora, decisionPueblo, efectoPueblo, encuentro, impedimento, preverEdad, relevo, resumenMejora } from '../core/puebloViaje.js';
import { modsCampamento, preparacionActiva } from '../core/campamentoViaje.js';
import { mentorDe } from '../core/aprendizViaje.js';
import { desvio, epilogo } from '../core/historiasViaje.js';
import { estampa, muneco, pago } from './estampa.js';
import { lamina, fila, persona, pasear, auraDe, LUZ } from './magia.js';
import { eleccion, senda, accesos } from './careo.js';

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
export function pantalla(s, clave, titulo, chips, html, acciones = {}, op = {}) {
  const quieta = s.ultima === clave;
  s.ultima = clave;
  const mods = (id) => (s.e?.grupo.some((m) => m.id === id) ? modsCampamento(s.e)[id] : undefined);
  return pintarModo(s, titulo, chips, html, {
    quieta, clase: `viaje4 ${clave}4`, ...op,
    acciones: { ficha: (id) => abrirFicha(s, id, { mods: mods(id), tiene: true }), ...acciones },
  });
}
export const avisoDe = (e) => (e.aviso ? `<p class="abs aviso13 luz12">${t(e.aviso)}</p>` : '');
const SUELTA = { libre: true };
/** El grupo, de pie en primera fila: media, edad y, si la edad ya pesa, en rojo. */
export function tropa(s, accion = 'ficha', no = () => false) {
  const e = s.e, m = (id) => e.grupo.find((x) => x.id === id);
  return fila(e.grupo.map((x) => x.id), accion, (id) => mediaCon(id, m(id).nivel + nivelEdad(m(id)), modsCampamento(e)[id]?.extra), { si: e.titulares, nota: (id) => { const x = m(id), v = etapaVital(x), tit = e.titulares.includes(id); return `<em class="edad13 ${{ '#ee6b6b': 'mal', '#f6e27a': 'ojo' }[v.color] || ''}" title="${t(v.texto)}${nivelEdad(x) ? `. Rinde como nivel ${x.nivel + nivelEdad(x)}` : ''}">${x.edad} años</em>${tit ? '' : `<em class="banco13">${no(id) ? '' : 'Reserva'}</em>`}`; } });
}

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
  pantalla(s, 'salida', 'Viaje al norte', [record && `Mejor viaje: ${anos(record.anos)} y ${record.recuerdos} recuerdos`, '¿Con quién empiezas?'], eleccion(INICIALES.map((id) => ({ id, sub: `${rolDe(id)} · Media ${mediaCon(id, 0, VENTAJAS[id].extra)}`, nota: t(VENTAJAS[id].nota), pie: `<button class="btn ver" data-a="empezar:${id}">Elegir a ${t(nombre(id))}</button>` })), { s: 33 }), {
    empezar: (id) => s.empezar(id),
  }, SUELTA);
}

// ===== Ofertas de compañeros =====
const rolDe = (id) => { const r = DATA.personajes[id].rol; return `<b style="color:${LUZ[r]}">${ROL[r]}</b>`; };
function oferta(s, id, precio) {
  const c = DATA.personajes[id], coste = precio ? precio(id) : 0, falta = coste > s.e.oro;
  return { id, sub: `${rolDe(id)} · <b style="color:${auraDe(id)}">${RAREZA[c.rareza].nombre} ${mediaCon(id)}</b>`, nota: edadDe(id), pie: `<button class="btn ver" data-a="elige:${id}" ${falta ? 'disabled' : ''}>${falta ? `Faltan ${coste - s.e.oro} de oro` : coste ? `${ico('oro', 2.6)}Reclutar por ${coste}` : 'Elegir'}</button>` };
}
export function mostrarOfertas(s, titulo, frase, alElegir) {
  const e = s.e;
  pantalla(s, `companeros-${e.grupo.length}`, titulo, [...chipsViaje(e), frase], `${eleccion(e.ofertas.filter(Boolean).map((id) => oferta(s, id)), { cl: 'corta13' })}${tropa(s)}${avisoDe(e)}`, { elige: alElegir }, SUELTA);
}

// ===== El camino =====
const recorrido = (e) => senda(ERAS.map((era, i) => ({ nombre: era.nombre, cl: i === e.era ? 'aqui' : i < e.era ? 'hecha' : '', puntos: Array.from({ length: ETAPAS_POR_ERA }, (_, k) => `${i < e.era || (i === e.era && k < e.etapa) ? 'si' : i === e.era && k === e.etapa ? 'yo' : ''} ${k === ETAPAS_POR_ERA - 1 ? 'jefe' : ''}`) })));
function parada(s, o, i) {
  const e = s.e, T = TIPOS[o.tipo], jefe = o.tipo === 'jefe', era = ERAS[e.era], cerrada = o.tipo === 'entrenar' && !entrenosLibres(e), mia = s.mediaGrupo();
  const pj = (e.titulares.length ? e.titulares : e.grupo.map((m) => m.id)).slice(0, 3), previa = o.rival ? '' : s.vistaPrevia(o).split('\n').filter(Boolean).map((l) => `<span class="${/^(Ojo|Al llegar)/.test(l) ? 'mal13' : ''}">${t(l)}</span>`).join('');
  let duelo = '', gente;
  if (o.rival) {
    const R = o.rival.titulares, med = Math.round(R.reduce((a, id) => a + mediaCon(id, o.rival.mods[id]?.nivel || 0), 0) / R.length), H = R.length > 3 ? [[50, 36], [20, 38], [80, 38], [35, 49], [65, 49]] : [[50, 37], [24, 40], [76, 40]];
    gente = R.map((id, k) => muneco(id, H[k][0], { pie: H[k][1], alto: (jefe ? 17 : 15) - (k > 2 ? 2 : 0), gira: true, a: `rival:${i}/${id}` })).join('');
    duelo = `<div class="medias13"><b class="t">${mia}</b><small>contra</small><b class="t ${med > mia + 4 ? 'mal13' : ''}">${med}</b></div>`;
  } else gente = pj.map((id, k) => muneco(id, [50, 26, 74][k], { pie: 37 + (k ? 4 : 0), alto: 15, a: `ficha:${id}` })).join('');
  const boton = { pueblo: 'Ir al pueblo', ruinas: 'Explorar', entrenar: 'Quedarse', festival: 'Ir a la fiesta', jefe: 'Desafiar', atajo: 'Tomar el atajo' }[o.tipo] || 'Luchar';
  return lamina(SITIO[o.tipo] || CAMPO[e.era], `<b class="t">${t(jefe ? era.jefe.nombre : T.nombre)}</b>${duelo}${previa ? `<small class="previa13">${previa}</small>` : ''}<button class="btn ${jefe ? 'oro' : 'ver'}" data-a="parada:${i}" ${cerrada ? 'disabled' : ''}>${cerrada ? 'Ya habéis entrenado' : boton}</button>`, { cl: jefe ? 'jefe13' : '', y: 100, detras: `<div class="tropa13">${gente}</div><span class="cinta13"><i class="hexa12">${ico(ICONO[o.tipo], 3.6)}</i><b class="t ${o.anos >= 4 ? 'mal13' : ''}">${o.anos ? `+${anos(o.anos)}` : 'Sin años'}</b></span>` });
}
export function mostrarCamino(s) {
  const e = s.e, h = e.historias[e.era], plan = preparacionActiva(e), nueva = h.eleccion == null, sec = desvio(e), carta = !e.cartas?.[e.era];
  pantalla(s, 'camino', 'Viaje al norte', chipsViaje(e), `${recorrido(e)}
    <div class="abs laminas12 camino13">${e.opciones.map((o, i) => parada(s, o, i)).join('')}</div>
    ${accesos([
    { a: 'carta', icono: 'encargos', nombre: carta ? 'Carta del norte' : 'Leer el diario', cl: carta ? 'nuevo13' : '' },
    { a: 'historias', icono: 'biblioteca', nombre: nueva ? 'Nueva historia' : sec ? 'Desvío secreto' : 'Historias', cl: nueva || sec ? 'nuevo13' : '' },
    { a: 'campamento', icono: 'farolillo', nombre: plan?.nombre || (e.campamentos?.[e.era] ? 'Campamento usado' : 'Campamento'), cl: plan ? 'si' : '' },
    { a: 'pueblos', icono: 'posada', nombre: 'Pueblos' }, { a: 'mapa', icono: 'temporada', nombre: 'Mapa' }, { a: 'grupo', icono: 'alineacion', nombre: 'Ordenar el grupo' },
  ], 'derecha13')}
    ${tropa(s)}${avisoDe(e)}`, {
    parada: (i) => s.elegirOpcion(e.opciones[i]), rival: (k) => { const [i, id] = k.split('/'); abrirFicha(s, id, { mods: e.opciones[i].rival.mods[id] }); },
    carta: () => { e.fase = 'cartas'; s.mostrar(); }, historias: () => s.abrir('historias'), campamento: () => s.abrir('campamento'), pueblos: () => s.abrir('pueblos'),
    mapa: () => { e.fase = 'mundo'; s.mostrar(); }, grupo: () => { e.fase = 'grupo'; s.mostrar(); },
  }, SUELTA);
  consejoCapa(s, 'viaje');
}

// ===== Pueblo =====
export function mostrarPueblo(s) {
  const e = s.e, d = decisionPueblo(e), q = encuentro(e), usado = e.relevos?.[e.era], lleno = e.grupo.length >= MAX_GRUPO;
  const trato = (i, n, x, hecho, a, no, b) => `<div class="${hecho ? 'hecho' : ''}"><i class="hexa12">${ico(i, 5)}</i><span><b class="t">${t(n)}</b><p>${x}</p>${hecho ? '<em>Hecho</em>' : `<button class="btn chico azu" data-a="${a}" ${no ? 'disabled' : ''}>${b}</button>`}</span></div>`;
  pantalla(s, 'pueblo', 'Pueblo', chipsViaje(e), `${lleno ? '<b class="abs lleno13 nomb12">El grupo está completo</b>' : eleccion(e.ofertas.filter(Boolean).map((id) => oferta(s, id, precioRecluta)), { cl: 'corta13 estrecha13' })}
    <div class="abs tratos13">${trato('aldea', q.titulo, d ? t(`${d.opcion.nombre}${d.id ? ` · ${nombre(d.id)}` : ''}: ${efectoPueblo(d.opcion)}`) : 'Una elección por era.', d, 'encuentro', !e.grupo.length, 'Entrar')}
      ${trato('grimorio', relevo.titulo, usado ? t(`${nombre(usado.id)}: +${usado.niveles} de nivel`) : e.recuerdos.length ? 'Alguien aprende de las notas de un retirado.' : 'Hace falta el recuerdo de un retirado.', usado, 'relevo', !(e.recuerdos.length && e.grupo.length), 'Estudiar')}
      <button class="btn oro" data-a="seguir">Seguir el viaje</button></div>
    ${tropa(s)}${avisoDe(e)}`, {
    elige: (id) => s.reclutar(id), encuentro: () => mostrarEncuentro(s), relevo: () => s.abrir('relevos'), seguir: () => s.seguir(),
  }, { libre: true, vela: 'der12' });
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
  pantalla(s, 'ruinas', 'Ruinas antiguas', [...chipsViaje(e), hay.length && 'Una página del grimorio: ¿quién la aprende?'], `${hay.length ? eleccion(hay.map((g) => ({ id: g.id, sub: `${rolDe(g.id)} · ${e.grupo.find((m) => m.id === g.id).edad} años`, nota: `<strong>${t(g.t)}</strong>`, pie: `<button class="btn ver" data-a="pagina:${e.grimorio.indexOf(g)}">Aprender</button>` })), { cl: 'corta13' }) : '<div class="abs centro13"><b class="nomb12">No queda nadie que pueda estudiarlo</b><button class="btn ver" data-a="seguir">Salir de las ruinas</button></div>'}${tropa(s)}${avisoDe(e)}`, { pagina: (i) => s.aprenderPagina(e.grimorio[i]), seguir: () => s.seguir() }, SUELTA);
}

// ===== Ordenar el grupo =====
export function mostrarGrupo(s) {
  const e = s.e, mentor = mentorDe(e, e.aprendiz), n = e.titulares.length;
  pantalla(s, 'grupo', 'Ordenar el grupo', [...chipsViaje(e), `${n} de 5 titulares`, `Formación ${formacionPara(e.titulares)}`], `<div class="abs linea5 frente13">${e.titulares.map((id, i) => persona(id, { x: (i + .5) / Math.max(n, 3) * 100, y: i % 2 ? 100 : 88, s: 25, a: `titular:${id}`, sub: `<span>${t(nombre(id))}</span>` })).join('')}</div>
    <b class="abs total13 t">${s.mediaGrupo()}</b>
    <div class="abs mando13"><button class="btn chico azu" data-a="aprendiz" title="Un suplente aprende de un titular de su rol con más nivel" ${n === 5 && e.grupo.length > 5 ? '' : 'disabled'}>${mentor ? t(`${nombre(mentor.id)} enseña a ${nombre(e.aprendiz)}`) : 'Elegir aprendiz'}</button><button class="btn ver" data-a="volver">Volver al camino</button></div>
    ${tropa(s, 'titular')}`, {
    titular: (id) => { if (e.titulares.includes(id) || n < 5) pasear(() => s.alternarTitular(id)); }, aprendiz: () => s.abrir('aprendices'), volver: () => s.cerrarGrupo(),
  }, SUELTA);
}

// ===== Final =====
export function mostrarFin(s) {
  const e = s.e, fin = epilogo(e), gente = [...e.grupo.map((m) => ({ id: m.id, n: `${m.edad} años`, s: 'Llegó al final' })), ...e.retirados.map((r) => ({ id: r.id, n: `${r.edad} años`, s: `Se retiró en el año ${r.ano}`, r: 1 }))].slice(0, 14);
  s.ultima = 'fin';
  pintar(s, `${e.ganado ? '<div class="abs rayos3"></div>' : ''}<div class="abs fin4">
    <b class="tit ${e.ganado ? '' : 'R'}">${e.ganado ? 'Habéis llegado a Aureole' : 'El viaje termina aquí'}</b>
    <div class="chips4"><span class="chip">${anos(e.anos)}</span><span class="chip">${ico('espadas', 2.6)}${e.victorias} ${e.victorias === 1 ? 'victoria' : 'victorias'}</span><span class="chip">${ico('corona', 2.6)}${e.recuerdos.length} recuerdos</span>${e.cristales ? `<span class="chip">${ico('cristal', 2.6)}+${e.cristales}</span>` : ''}</div>
    <div class="panel desenlace4"><b class="t">${t(fin.titulo)}</b><p>${t(fin.texto)}</p>${e.ganado ? '' : `<small>Llegasteis hasta «${t(ERAS[Math.min(e.era, ERAS.length - 1)].nombre)}».</small>`}</div>
    <div class="panel todos4 ${gente.length > 7 ? '' : 'pocos4'}" style="--n:${gente.length > 7 ? 7 : gente.length}">${gente.map((g) => `<button data-a="ficha:${g.id}" class="${g.r ? 'ido4' : ''}"><span class="px" style="${gente.length > 7 ? busto(g.id, 9) : cuerpo(g.id, 24)}"></span><b class="t" style="font-size:${letra(g.id, 1.9, 12)}rem">${t(nombre(g.id))}</b><i>${g.n}</i><i>${g.s}</i></button>`).join('')}</div>
    ${e.aviso ? `<p class="panel nota3">${t(e.aviso)}</p>` : ''}
    <div class="fila3">${e.cartas ? '<button class="btn chico" data-a="diario">Leer el diario</button>' : ''}<button class="btn chico" data-a="historias">Historias</button><button class="btn chico" data-a="pueblos">Pueblos</button><button class="btn ver" data-a="nuevo">Nuevo viaje</button><button class="btn chico" data-a="salir">A la aldea</button></div></div>`, {
    clase: 'viaje4 final4', acciones: {
      ficha: (id) => abrirFicha(s, id, { tiene: true }), diario: () => { s.leerCartas = true; s.mostrar(); }, historias: () => s.abrir('historias'), pueblos: () => s.abrir('pueblos'), nuevo: () => s.otroViaje(), salir: () => volverAldea(s),
    },
  });
}
