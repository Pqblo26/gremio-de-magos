// Pantallas del Viaje que se consultan aparte: cartas y diario, historias y reliquias, desvío secreto,
// campamento, guía de pueblos, aprendiz y relevos. Volver no cambia la fase ni gasta nada.
import { ico, t, cromo, nombre, encuadre, conVentana } from './capa.js';
import { pantalla, grupo, chipsViaje, efectos, anos } from './viaje.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { abrirFicha } from '../core/ficha.js';
import { ERAS, TIPOS } from '../core/viaje.js';
import { disponible, elegirCarta, decision } from '../core/cartasViaje.js';
import { asignarAprendiz, mentorDe } from '../core/aprendizViaje.js';
import { preparaciones, prepararCampamento, preparacionActiva, demoraCombate, modsCampamento } from '../core/campamentoViaje.js';
import { decisionPueblo, efectoPueblo, encuentro, avisoMejora, formarRelevo, planRelevo, relevo, topeRelevo } from '../core/puebloViaje.js';
import { eras, reliquias, limite, hallazgos, alternarReliquia, elegirHistoria, desvio } from '../core/historiasViaje.js';

const volverA = (e) => (e.fase === 'fin' ? 'Volver al final' : 'Volver al camino');
const pie = (frase, botones) => `<div class="panel pie4"><p>${t(frase)}</p>${botones}</div>`;
const atras = (e) => `<button class="btn chico" data-a="volver">${volverA(e)}</button>`;

// ===== Cartas y diario =====
export function mostrarCartas(s) {
  const e = s.e, i = e.era, cap = DATA.cartasViaje[i], final = e.fase === 'fin';
  const volver = () => { if (final) s.leerCartas = false; else e.fase = 'mapa'; s.mostrar(); };
  if (final || decision(e, i)) {
    return pantalla(s, 'diario', 'Diario del viaje', chipsViaje(e), `<div class="cuatro4">${DATA.cartasViaje.map((c, j) => {
      const o = decision(e, j);
      return `<div class="panel hoja4 ${o ? '' : 'nada4'}"><span><b class="t">${t(c.titulo)}</b><small>${o ? `Año ${e.cartas[j].ano}` : t(ERAS[j].nombre)}</small></span><p>${t(o ? o.eco : j > i ? 'Aún no habéis llegado.' : 'La carta se quedó en el camino.')}</p>${o ? `<span><b class="t">${t(o.nombre)}</b><i>${t(o.efecto)}</i></span>` : ''}</div>`;
    }).join('')}</div>${pie('Una carta por era. Al cambiar de era se cierra la anterior.', atras(e))}`, { volver });
  }
  const antes = decision(e, i - 1);
  pantalla(s, 'carta', 'Carta del norte', chipsViaje(e), `<div class="panel carta4"><b class="t">${t(cap.titulo)}</b>${antes ? `<p class="azul4">${t(antes.eco)}</p>` : ''}<p>${t(cap.texto)}</p></div>
    <div class="tres4">${cap.opciones.map((o, j) => { const si = disponible(e, o); return `<div class="panel opcion4"><b class="t">${t(o.nombre)}</b><i class="gran4">${t(o.efecto)}</i><button class="btn ver" data-a="elegir:${j}" ${si ? '' : 'disabled'}>${si ? 'Elegir' : e.oro + (o.oro || 0) < 0 ? 'Falta oro' : 'Intentos al máximo'}</button></div>`; }).join('')}</div>
    ${pie('Las mejoras son para todo el grupo. Si pasa un año, tus compañeros envejecen. Elegir no gasta una parada y puedes volver antes de decidir.', atras(e))}`, {
    volver, elegir: (j) => { if (elegirCarta(e, +j)) { s.guardar(); s.mostrar(); } },
  });
}

// ===== Historias, reliquias y desvío =====
export function mostrarHistorias(s, pagina = s.e.fase === 'fin' ? 'reliquias' : s.e.era) {
  const e = s.e, final = e.fase === 'fin', abrir = (p) => mostrarHistorias(s, p), hay = hallazgos(e), llena = e.equipadas?.length >= limite;
  const pest = `<div class="fila3 pest4">${eras.map((_, i) => `<button class="btn chico ${pagina === i ? 'oro' : ''}" data-a="pagina:${i}" ${e.historias?.[i] ? '' : 'disabled'}>Era ${i + 1}</button>`).join('')}<button class="btn chico ${pagina === 'reliquias' ? 'oro' : ''}" data-a="pagina:reliquias">${ico('corona', 2.6)}Reliquias ${e.equipadas?.length || 0} de ${limite}</button><button class="btn chico" style="margin-left:auto" data-a="volver">${volverA(e)}</button></div>`;
  const acc = { volver: () => s.mostrar(), pagina: (p) => abrir(p === 'reliquias' ? p : +p) };
  if (pagina === 'reliquias') {
    return pantalla(s, 'reliquias', 'Historias del camino', chipsViaje(e), `${pest}<p class="panel nota3">${final ? 'Reliquias de esta expedición.' : `Las reliquias equipadas mejoran a todo el grupo al combatir. Puedes cambiarlas sin gastar nada.${llena ? ' Quita una para dejar un hueco.' : ''}`}</p>
      <div class="reliq4">${hay.map((id) => { const si = e.equipadas?.includes(id); return `<div class="panel ${si ? 'si' : ''}">${ico('corona', 5)}<span><b class="t">${t(reliquias[id].nombre)}</b><i>${efectos(reliquias[id].extra)}</i></span><button class="btn chico ${si ? '' : 'ver'}" data-a="reliquia:${id}" ${final || (!si && llena) ? 'disabled' : ''}>${final ? (si ? 'Equipada' : 'Guardada') : si ? 'Quitar' : llena ? 'Sin hueco' : 'Equipar'}</button></div>`; }).join('') || '<div class="panel vacia4 ancha4"><b class="t">Todavía no tienes reliquias</b><p>Resuelve una historia para conseguir la primera.</p></div>'}</div>`, {
      ...acc, reliquia: (id) => { if (alternarReliquia(e, id)) { s.guardar(); abrir(pagina); } },
    });
  }
  const era = eras[pagina], h = e.historias[pagina], q = era.sucesos[h.indice], ahora = !final && pagina === e.era, sec = era.secreto;
  let abajo;
  if (h.eleccion == null) {
    abajo = ahora ? `<div class="dos4 iguales4">${q.opciones.map(([n], i) => { const r = reliquias[era.premios[i]]; return `<div class="panel opcion4"><b class="t">${t(n)}</b><i>${t(r.nombre)}: ${efectos(r.extra)}</i><button class="btn chico ver" data-a="responder:${i}">Elegir</button></div>`; }).join('')}</div><p class="panel nota3">Una respuesta por era. ${llena ? 'No tienes hueco: la reliquia irá a la colección.' : 'La reliquia se equipa sola.'}</p>` : '<p class="panel nota3">El encuentro quedó atrás.</p>';
  } else {
    const [n, eco] = q.opciones[h.eleccion], r = reliquias[era.premios[h.eleccion]];
    abajo = `<div class="panel carta4"><b class="t">${t(n)}</b><p>${t(eco)}</p><i class="bien4">${t(r.nombre)}: ${efectos(r.extra)}</i></div>`;
    if (h.duelo) abajo += `<p class="panel nota3">${t(sec.nombre)}: ${h.duelo === 'L' ? `victoria. Conseguisteis «${t(reliquias[sec.premio].nombre)}».` : 'el paso se cerró.'}</p>`;
    else if (ahora && sec) abajo += pie(sec.pista, `<button class="btn chico oro" data-a="desvio" ${desvio(e) ? '' : 'disabled'}>${desvio(e) ? 'Investigar el desvío' : 'Más adelante'}</button>`);
  }
  pantalla(s, `historia-${pagina}`, 'Historias del camino', chipsViaje(e), `${pest}<div class="panel carta4"><small>${t(ERAS[pagina].nombre)}, año ${h.ano}</small><b class="t">${t(q.titulo)}</b><p>${t(q.escena)}</p></div>
    <div class="voces4">${h.voces.map((id, i) => { const r = e.retirados.find((x) => x.id === id && x.ano >= h.ano); return `<div class="${i ? 'der' : ''}"><span class="ventana4">${encuadre(id)}</span><div class="panel"><b class="t">${t(nombre(id))}</b>${r ? `<small>Se retiró en el año ${r.ano}</small>` : ''}<p>${t(q.dialogo[i])}</p></div></div>`; }).join('')}</div>${abajo}`, {
    ...acc, responder: (i) => { if (elegirHistoria(e, +i)) { s.guardar(); abrir(pagina); } }, desvio: () => mostrarDesvio(s),
  });
}
function mostrarDesvio(s) {
  const e = s.e, o = desvio(e);
  if (!o) return;
  const plan = preparacionActiva(e), r = reliquias[eras[e.era].secreto.premio], demora = o.anos + demoraCombate(plan);
  pantalla(s, 'desvio', o.rival.nombre, chipsViaje(e), `<p class="panel nota3">Jefe secreto. Solo hay un desafío por era y no avanza la ruta. Puedes marcharte y volver antes de vencer al jefe obligatorio.</p>
    <div class="panel guardian4"><b class="t">Nivel ${o.rival.nivel}. Tu media: ${s.mediaGrupo()}</b><div class="caras3">${o.rival.titulares.map((id) => cromo(s, id, mediaCon(id, o.rival.mods[id].nivel), 13, `data-a="rival:${id}"`)).join('')}</div></div>
    <div class="dos4 iguales4"><div class="panel opcion4 bien5"><b class="t">Si ganáis</b><i>${t(r.nombre)}: ${efectos(r.extra)}</i><p>Cada titular gana 1 de experiencia y pasa ${anos(1)}.</p></div><div class="panel opcion4 mal5"><b class="t">Si perdéis o empatáis</b><i>Un intento menos y ${demora === 1 ? 'pasa' : 'pasan'} ${anos(demora)}</i><p>${e.intentos === 1 ? 'Es vuestro último intento: el viaje terminaría.' : 'El desvío se cierra para siempre.'}</p></div></div>
    ${pie(plan ? `Se gastará la preparación «${plan.nombre}».` : 'No lleváis ninguna preparación de campamento.', '<button class="btn chico" data-a="volver">Volver a la historia</button><button class="btn chico oro" data-a="luchar">Desafiar al guardián</button>')}`, {
    volver: () => mostrarHistorias(s), rival: (id) => conVentana(() => abrirFicha(s, id, { mods: o.rival.mods[id] })), luchar: () => { const x = desvio(e); if (x) s.elegirOpcion(x); },
  });
}

// ===== Campamento =====
export function mostrarCampamento(s, elegida = preparacionActiva(s.e)) {
  const e = s.e, reg = e.campamentos?.[e.era], antes = modsCampamento(e, null), luego = modsCampamento(e, elegida);
  let aviso = 'Elige una para ver cuánto cambia tu equipo. Volver sin confirmar no cuesta nada.';
  if (reg) aviso = reg.resultado ? `Ya usasteis el campamento en esta era (${{ L: 'victoria', R: 'derrota', empate: 'empate' }[reg.resultado]}).` : 'Preparado. Se conserva hasta el próximo combate.';
  else if (elegida) aviso = elegida.oro > e.oro ? `Faltan ${elegida.oro - e.oro} de oro.` : `Te quedarán ${e.oro - elegida.oro} de oro.`;
  pantalla(s, 'campamento', 'Campamento', chipsViaje(e), `<p class="panel nota3">Una preparación por era. Se gasta al terminar el próximo combate, ganéis o perdáis.</p>
    <div class="tres4">${preparaciones.map((o) => { const si = reg ? reg.id === o.id : o === elegida; return `<div class="panel plan4 ${si ? 'si' : ''}">${ico(o.icono, 6)}<b class="t">${t(o.nombre)}</b><p>${t(o.texto)}</p><i>${o.extra ? efectos(o.extra) : `+${o.xp} de experiencia al grupo. Al perder os ahorráis ${anos(demoraCombate())}.`}</i><button class="btn chico ${si ? 'oro' : ''}" data-a="plan:${o.id}" ${reg ? 'disabled' : ''}>${reg && si ? (reg.resultado ? 'Utilizada' : 'Preparada') : `${o.oro} de oro`}</button></div>`; }).join('')}</div>
    <div class="panel efecto4"><b class="t">Vuestros titulares</b><div class="caras3">${e.titulares.map((id) => { const m = (x) => mediaCon(id, x[id].nivel, x[id].extra), a = m(antes), b = m(luego); return `<span>${cromo(s, id, b, 8, `data-a="ficha:${id}"`)}<i class="${b > a ? 'bien4' : b < a ? 'mal4' : ''}">${b === a ? `Media ${a}` : `${a} → ${b}`}</i></span>`; }).join('')}</div></div>
    ${pie(aviso, `${atras(e)}<button class="btn chico ver" data-a="confirmar" ${!reg && elegida && e.oro >= elegida.oro ? '' : 'disabled'}>Confirmar</button>`)}`, {
    plan: (id) => mostrarCampamento(s, preparaciones.find((o) => o.id === id)), volver: () => s.mostrar(), confirmar: () => { if (prepararCampamento(e, elegida.id)) { s.guardar(); s.mostrar(); } },
  });
}

// ===== Guía de pueblos =====
export function mostrarPueblos(s) {
  const e = s.e, final = e.fase === 'fin', visita = e.opciones.some((o) => o.tipo === 'pueblo');
  pantalla(s, 'pueblos', 'Pueblos del camino', chipsViaje(e), `<div class="cuatro4">${ERAS.map((era, i) => {
    const d = decisionPueblo(e, i), q = d?.lugar || encuentro(e, i), aqui = !final && i === e.era, f = e.relevos?.[i];
    const cuerpo = d ? `<p><b>${t(d.opcion.nombre)}${d.id ? `, ${t(nombre(d.id))}` : ''}</b></p><i>${t(efectoPueblo(d.opcion))}</i>` : final || i < e.era ? `<p>${i > e.era ? 'No llegasteis a esta era.' : 'Sin encargo en esta era.'}</p>`
      : q.opciones.map((o) => { const falta = -(e.oro + (o.oro || 0)); return `<p><b>${t(o.nombre)}</b> ${o.individual ? '(una persona)' : o.extra ? '(todo el grupo)' : ''}</p><i>${t(efectoPueblo(o))}${falta > 0 ? ` <em class="mal4">Faltan ${falta} de oro</em>` : ''}</i>`; }).join('');
    return `<div class="panel hoja4 ${aqui ? 'si' : ''}"><span><b class="t">${t(q.titulo)}</b><small>${t(era.nombre)}</small></span><div>${cuerpo}</div>${f ? `<small>Relevo: ${t(nombre(f.guia))} enseñó a ${t(nombre(f.id))}, +${f.niveles} de nivel</small>` : ''}<small class="${d ? 'bien4' : ''}">${d ? (d.ano == null ? 'Resuelto' : `Resuelto en el año ${d.ano}`) : aqui ? (visita ? 'Puedes ir ahora' : 'Cuando salga un pueblo en el camino') : !final && i > e.era ? 'Más adelante' : ''}</small></div>`;
  }).join('')}</div>${pie(final ? 'Las decisiones de esta expedición.' : `Ir a un pueblo cuesta ${anos(TIPOS.pueblo.anos[0])}. El precio de cada encargo se suma aparte.`, atras(e))}`, { volver: () => s.mostrar() });
}

// ===== Aprendiz =====
export function mostrarAprendices(s, id = null) {
  const e = s.e, mentor = mentorDe(e, id), cerrar = () => { s.guardar(); s.mostrar(); };
  pantalla(s, 'aprendices', 'Aprendiz de viaje', chipsViaje(e), `<p class="panel nota3">En cada victoria, el titular de más nivel del mismo rol cede 1 de experiencia al aprendiz. No cuesta oro ni años. Si el aprendiz pasa a titular, la formación se detiene.</p>
    ${grupo(s, (m) => { const g = mentorDe(e, m.id); return { a: `quien:${m.id}`, no: !g, cl: m.id === id ? 'si' : '', nota: g ? `Aprendería de ${nombre(g.id)}` : e.titulares.includes(m.id) ? 'Ya es titular' : 'Nadie de su rol con más nivel', tono: g ? 'bien4' : 'gris4' }; })}
    ${pie(mentor ? `${nombre(mentor.id)} enseñará a ${nombre(id)}.` : `Aprendiz actual: ${e.aprendiz ? nombre(e.aprendiz) : 'nadie'}.`, `<button class="btn chico" data-a="volver">Volver al grupo</button><button class="btn chico" data-a="libre" ${e.aprendiz ? '' : 'disabled'}>Dejar la plaza libre</button><button class="btn chico ver" data-a="asignar" ${mentor ? '' : 'disabled'}>Asignar aprendiz</button>`)}`, {
    quien: (x) => mostrarAprendices(s, x), volver: () => s.mostrar(), libre: () => { delete e.aprendiz; cerrar(); }, asignar: () => { if (asignarAprendiz(e, id)) cerrar(); },
  });
}

// ===== Relevos =====
export function mostrarRelevos(s, id = null) {
  const e = s.e, plan = planRelevo(e, id), m = e.grupo.find((x) => x.id === id), retiro = m && avisoMejora(m);
  pantalla(s, 'relevos', relevo.titulo, chipsViaje(e), `<p class="panel nota3">${t(relevo.texto)} Una vez por era, hasta el nivel ${topeRelevo(e)}. Cada nivel cuesta ${relevo.precioNivel} de oro.</p>
    ${grupo(s, (x) => { const o = planRelevo(e, x.id); return { a: `quien:${x.id}`, no: !o, cl: x.id === id ? 'si' : '', nota: o ? `Notas de ${nombre(o.guia)}` : x.nivel >= topeRelevo(e) ? 'Ya tiene nivel suficiente' : 'Sin recuerdo de su rol', tono: o ? 'bien4' : 'gris4' }; })}
    ${plan ? `<div class="tres4 justo4">${Array.from({ length: plan.niveles }, (_, k) => { const n = k + 1, c = n * relevo.precioNivel; return `<div class="panel opcion4"><b class="t">Subir a nivel ${plan.desde + n}</b><i class="${e.oro < c ? 'mal4' : ''}">${e.oro < c ? `Faltan ${c - e.oro} de oro` : `Te quedarán ${e.oro - c} de oro`}</i><button class="btn chico ver" data-a="pagar:${n}" ${e.oro < c ? 'disabled' : ''}>Pagar ${c}</button></div>`; }).join('')}</div>` : ''}
    ${pie(plan ? `${nombre(id)}, nivel ${plan.desde}. ${retiro || ''}` : 'Elige a alguien que tenga notas disponibles.', '<button class="btn chico" data-a="volver">Volver al pueblo</button>')}`, {
    quien: (x) => mostrarRelevos(s, x), volver: () => s.mostrar(), pagar: (n) => { if (formarRelevo(e, id, +n)) { s.guardar(); s.mostrar(); } },
  });
}
