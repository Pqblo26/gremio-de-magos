// Pantallas del Viaje que se consultan aparte: cartas y diario, historias y reliquias, desvío secreto,
// campamento, guía de pueblos, aprendiz y relevos. Volver no cambia la fase ni gasta nada.
import { ico, t, cromo, nombre } from './capa.js';
import { pantalla, grupo, chipsViaje, anos, corro, PAISAJE, PUEBLO } from './viaje.js';
import { estampa, muneco, efectos8, efecto, pago } from './estampa.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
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
      return `<div class="postal8 ${o ? '' : 'cerrada8'}">${estampa(PAISAJE[j], o ? muneco(e.grupo[0]?.id || e.retirados[0].id, 82, { alto: 13, pie: 4 }) : ico('encargos', 9), { cl: 'llena8', y: 80 })}<span class="sello8 t">${o ? `Año ${e.cartas[j].ano}` : `Era ${j + 1}`}</span><div class="panel"><b class="t">${t(c.titulo)}</b>${o ? `<p>${t(o.eco)}</p><span class="efs8"><b class="t">${t(o.nombre)}</b>${pago(o)}</span>` : `<p>${j > i ? 'Aún no habéis llegado.' : 'La carta se quedó en el camino.'}</p>`}</div></div>`;
    }).join('')}</div>${pie('Una carta por era. Al cambiar de era se cierra la anterior.', atras(e))}`, { volver });
  }
  const antes = decision(e, i - 1);
  pantalla(s, 'carta', 'Carta del norte', chipsViaje(e), `${estampa(PAISAJE[i], `${corro(e.titulares, { alto: 14, de: 48, ancho: 48 })}<div class="papel8"><b class="t">${t(cap.titulo)}</b><p>${t(cap.texto)}</p>${antes ? `<p class="azul4">${t(antes.eco)}</p>` : ''}</div>`, { cl: 'llena8', y: 90 })}
    <div class="tres4 justo4">${cap.opciones.map((o, j) => { const si = disponible(e, o); return `<div class="panel opcion4 centro8"><b class="t">${t(o.nombre)}</b>${pago(o)}<button class="btn ver" data-a="elegir:${j}" ${si ? '' : 'disabled'}>${si ? 'Elegir' : e.oro + (o.oro || 0) < 0 ? 'Falta oro' : 'Intentos al máximo'}</button></div>`; }).join('')}</div>
    ${pie('Las mejoras son para todo el grupo y no gastas una parada.', atras(e))}`, {
    volver, elegir: (j) => { if (elegirCarta(e, +j)) { s.guardar(); s.mostrar(); } },
  });
}

// ===== Historias, reliquias y desvío =====
export function mostrarHistorias(s, pagina = s.e.fase === 'fin' ? 'reliquias' : s.e.era) {
  const e = s.e, final = e.fase === 'fin', abrir = (p) => mostrarHistorias(s, p), hay = hallazgos(e), llena = e.equipadas?.length >= limite;
  const pest = `<div class="fila3 pest4">${eras.map((_, i) => `<button class="btn chico ${pagina === i ? 'oro' : ''}" data-a="pagina:${i}" ${e.historias?.[i] ? '' : 'disabled'}>Era ${i + 1}</button>`).join('')}<button class="btn chico ${pagina === 'reliquias' ? 'oro' : ''}" data-a="pagina:reliquias">${ico('corona', 2.6)}Reliquias ${e.equipadas?.length || 0} de ${limite}</button><button class="btn chico" style="margin-left:auto" data-a="volver">${volverA(e)}</button></div>`;
  const acc = { volver: () => s.mostrar(), pagina: (p) => abrir(p === 'reliquias' ? p : +p) };
  if (pagina === 'reliquias') {
    return pantalla(s, 'reliquias', 'Historias del camino', chipsViaje(e), `${pest}<div class="vitrina8">${Array.from({ length: limite }, (_, k) => { const id = e.equipadas?.[k]; return id ? `<div class="hueco8 lleno8">${ico('corona', 12)}<b class="t">${t(reliquias[id].nombre)}</b><span class="efs8">${efectos8(reliquias[id].extra)}</span><button class="btn chico" data-a="reliquia:${id}" ${final ? 'disabled' : ''}>${final ? 'Equipada' : 'Quitar'}</button></div>` : `<div class="hueco8">${ico('corona', 12)}<b class="t">Hueco libre</b></div>`; }).join('')}</div>
      ${hay.some((id) => !e.equipadas?.includes(id)) ? `<div class="reliq4">${hay.filter((id) => !e.equipadas?.includes(id)).map((id) => `<div class="panel">${ico('corona', 5)}<span><b class="t">${t(reliquias[id].nombre)}</b><span class="efs8">${efectos8(reliquias[id].extra)}</span></span><button class="btn chico ver" data-a="reliquia:${id}" ${final || llena ? 'disabled' : ''}>${final ? 'Guardada' : llena ? 'Sin hueco' : 'Equipar'}</button></div>`).join('')}</div>` : ''}<p class="panel nota3">${hay.length ? 'Lo que lleves puesto mejora a todo el grupo al combatir.' : 'Resuelve una historia para conseguir la primera reliquia.'}</p>`, {
      ...acc, reliquia: (id) => { if (alternarReliquia(e, id)) { s.guardar(); abrir(pagina); } },
    });
  }
  const era = eras[pagina], h = e.historias[pagina], q = era.sucesos[h.indice], ahora = !final && pagina === e.era, sec = era.secreto;
  let abajo;
  if (h.eleccion == null) {
    abajo = ahora ? `<div class="dos4 iguales4">${q.opciones.map(([n], i) => { const r = reliquias[era.premios[i]]; return `<div class="panel opcion4"><b class="t">${t(n)}</b><span class="efs8"><small>${t(r.nombre)}</small>${efectos8(r.extra)}</span><button class="btn chico ver" data-a="responder:${i}">Elegir</button></div>`; }).join('')}</div><p class="panel nota3">Una respuesta por era. ${llena ? 'No tienes hueco: la reliquia irá a la colección.' : 'La reliquia se equipa sola.'}</p>` : '<p class="panel nota3">El encuentro quedó atrás.</p>';
  } else {
    const [n, eco] = q.opciones[h.eleccion], r = reliquias[era.premios[h.eleccion]];
    abajo = `<div class="panel carta4"><b class="t">${t(n)}</b><p>${t(eco)}</p><span class="efs8"><small>${t(r.nombre)}</small>${efectos8(r.extra)}</span></div>`;
    if (h.duelo) abajo += `<p class="panel nota3">${t(sec.nombre)}: ${h.duelo === 'L' ? `victoria. Conseguisteis «${t(reliquias[sec.premio].nombre)}».` : 'el paso se cerró.'}</p>`;
    else if (ahora && sec) abajo += pie(sec.pista, `<button class="btn chico oro" data-a="desvio" ${desvio(e) ? '' : 'disabled'}>${desvio(e) ? 'Investigar el desvío' : 'Más adelante'}</button>`);
  }
  pantalla(s, `historia-${pagina}`, 'Historias del camino', chipsViaje(e), `${pest}${estampa(PAISAJE[pagina], `<div class="papel8 ancho8"><small>${t(ERAS[pagina].nombre)}, año ${h.ano}</small><b class="t">${t(q.titulo)}</b><p>${t(q.escena)}</p></div>${h.voces.map((id, i) => { const r = e.retirados.find((x) => x.id === id && x.ano >= h.ano); return `${muneco(id, i ? 90 : 10, { alto: 19, pie: 5, gira: !!i, a: `ficha:${id}` })}<div class="dice8 ${i ? 'der' : ''}"><b class="t">${t(nombre(id))}</b>${r ? `<small>Se retiró en el año ${r.ano}</small>` : ''}<p>${t(q.dialogo[i])}</p></div>`; }).join('')}`, { cl: 'llena8', y: 95 })}${abajo}`, {
    ...acc, responder: (i) => { if (elegirHistoria(e, +i)) { s.guardar(); abrir(pagina); } }, desvio: () => mostrarDesvio(s),
  });
}
function mostrarDesvio(s) {
  const e = s.e, o = desvio(e);
  if (!o) return;
  const plan = preparacionActiva(e), r = reliquias[eras[e.era].secreto.premio], demora = o.anos + demoraCombate(plan);
  pantalla(s, 'desvio', o.rival.nombre, chipsViaje(e), `${estampa('bt_torre', `${corro(e.titulares, { alto: 14, de: 2, ancho: 40 })}${corro(o.rival.titulares, { a: 'rival', alto: 15, de: 56, ancho: 42, gira: true })}<div class="vs8"><span><b class="t">${s.mediaGrupo()}</b><small>Tu grupo</small></span><strong class="t">VS</strong><span class="duro8"><b class="t">${Math.round(o.rival.titulares.reduce((n, id) => n + mediaCon(id, o.rival.mods[id].nivel), 0) / o.rival.titulares.length)}</b><small>Jefe secreto</small></span></div>`, { cl: 'llena8', y: 92 })}
    <div class="dos4 iguales4"><div class="panel opcion4 bien5"><b class="t">Si ganáis</b><span class="efs8">${efecto('xp', 1)}<small>${t(r.nombre)}</small>${efectos8(r.extra)}${efecto('anos', 1)}</span></div><div class="panel opcion4 mal5"><b class="t">Si perdéis o empatáis</b><span class="efs8">${efecto('intentos', -1)}${efecto('anos', demora)}</span>${e.intentos === 1 ? '<p>Es vuestro último intento: el viaje terminaría.</p>' : ''}</div></div>
    ${pie(plan ? `Se gastará la preparación «${plan.nombre}».` : 'Solo hay un desafío por era. Puedes marcharte y volver.', '<button class="btn chico" data-a="volver">Volver a la historia</button><button class="btn chico oro" data-a="luchar">Desafiar al guardián</button>')}`, {
    volver: () => mostrarHistorias(s), rival: (id) => abrirFicha(s, id, { mods: o.rival.mods[id] }), luchar: () => { const x = desvio(e); if (x) s.elegirOpcion(x); },
  });
}

// ===== Campamento =====
export function mostrarCampamento(s, elegida = preparacionActiva(s.e)) {
  const e = s.e, reg = e.campamentos?.[e.era], antes = modsCampamento(e, null), luego = modsCampamento(e, elegida);
  let aviso = 'Elige una para ver cuánto cambia tu equipo. Volver sin confirmar no cuesta nada.';
  if (reg) aviso = reg.resultado ? `Ya usasteis el campamento en esta era (${{ L: 'victoria', R: 'derrota', empate: 'empate' }[reg.resultado]}).` : 'Preparado. Se conserva hasta el próximo combate.';
  else if (elegida) aviso = elegida.oro > e.oro ? `Faltan ${elegida.oro - e.oro} de oro.` : `Te quedarán ${e.oro - elegida.oro} de oro.`;
  pantalla(s, 'campamento', 'Campamento', chipsViaje(e), `<p class="panel nota3">Una preparación por era. Se gasta al terminar el próximo combate, ganéis o perdáis.</p>
    <div class="tres4">${preparaciones.map((o) => { const si = reg ? reg.id === o.id : o === elegida; return `<div class="panel plan4 ${si ? 'si' : ''}">${ico(o.icono, 6)}<b class="t">${t(o.nombre)}</b><span class="efs8" title="${t(o.texto)}">${o.extra ? efectos8(o.extra) : `${efecto('xp', o.xp)}${efecto('anos', `−${demoraCombate()}`)}<small>si perdéis</small>`}</span><button class="btn chico ${si ? 'oro' : ''}" data-a="plan:${o.id}" ${reg ? 'disabled' : ''}>${reg && si ? (reg.resultado ? 'Utilizada' : 'Preparada') : `${ico('oro', 2.6)}${o.oro}`}</button></div>`; }).join('')}</div>
    ${estampa(PAISAJE[e.era], corro(e.titulares, { alto: 15, de: 6, ancho: 88, pie: 14, rotulo: (id) => { const m = (x) => mediaCon(id, x[id].nivel, x[id].extra), a = m(antes), b = m(luego); return `<b class="t ${b > a ? 'sube9' : b < a ? 'baja9' : ''}">${b === a ? a : `${a} → ${b}`}</b>`; } }), { cl: 'llena8', y: 100 })}
    ${pie(aviso, `${atras(e)}<button class="btn chico ver" data-a="confirmar" ${!reg && elegida && e.oro >= elegida.oro ? '' : 'disabled'}>Confirmar</button>`)}`, {
    plan: (id) => mostrarCampamento(s, preparaciones.find((o) => o.id === id)), volver: () => s.mostrar(), confirmar: () => { if (prepararCampamento(e, elegida.id)) { s.guardar(); s.mostrar(); } },
  });
}

// ===== Guía de pueblos =====
export function mostrarPueblos(s) {
  const e = s.e, final = e.fase === 'fin', visita = e.opciones.some((o) => o.tipo === 'pueblo');
  pantalla(s, 'pueblos', 'Pueblos del camino', chipsViaje(e), `<div class="cuatro4">${ERAS.map((era, i) => {
    const d = decisionPueblo(e, i), q = d?.lugar || encuentro(e, i), aqui = !final && i === e.era, f = e.relevos?.[i];
    const lejos = !d && (final || i !== e.era), ops = d ? [d.opcion] : q.opciones;
    const estado = d ? (d.ano == null ? 'Hecho' : `Hecho, año ${d.ano}`) : aqui ? (visita ? 'Puedes ir ahora' : 'Cuando salga en el camino') : i > e.era ? (final ? 'No llegasteis' : 'Más adelante') : 'Pasasteis de largo';
    return `<div class="postal8 ${aqui ? 'aqui8' : ''} ${lejos ? 'cerrada8' : ''}">${estampa(PUEBLO[i], (d?.id ? [d.id] : aqui ? e.titulares : []).map((id, k, l) => muneco(id, (k + .5) / l.length * 80 + 10, { alto: 12, pie: 4 + (k % 2) * 8, a: `ficha:${id}` })).join(''), { cl: 'llena8', y: 75 })}<span class="sello8 t">${estado}</span><div class="panel"><b class="t">${t(q.titulo)}</b>${ops.map((o) => `<span class="ops8"><b class="t">${t(o.nombre)}</b>${pago(o)}</span>`).join('')}${f ? `<small>${t(nombre(f.guia))} enseñó a ${t(nombre(f.id))}: +${f.niveles} de nivel</small>` : ''}</div></div>`;
  }).join('')}</div>${pie(final ? 'Las decisiones de esta expedición.' : `Ir a un pueblo cuesta ${anos(TIPOS.pueblo.anos[0])}. El precio de cada encargo se suma aparte.`, atras(e))}`, { volver: () => s.mostrar() });
}

// ===== Aprendiz =====
export function mostrarAprendices(s, id = null) {
  const e = s.e, mentor = mentorDe(e, id), cerrar = () => { s.guardar(); s.mostrar(); };
  pantalla(s, 'aprendices', 'Aprendiz de viaje', chipsViaje(e), `${estampa('patio', mentor ? `${muneco(mentor.id, 38, { alto: 24, pie: 6 })}${muneco(id, 62, { alto: 24, pie: 6, gira: true })}<div class="medias8"><b class="t">${t(nombre(mentor.id))}</b><strong class="t">enseña a</strong><b class="t">${t(nombre(id))}</b></div>` : `${corro(e.titulares, { alto: 15, de: 10, ancho: 80 })}<p class="cartel8 arriba8">En cada victoria, un titular le pasa 1 de experiencia a un suplente de su mismo rol.</p>`, { cl: 'llena8', y: 90 })}
    ${grupo(s, (m) => { const g = mentorDe(e, m.id); return { a: `quien:${m.id}`, no: !g, cl: m.id === id ? 'si' : '', nota: g ? `Aprendería de ${nombre(g.id)}` : e.titulares.includes(m.id) ? 'Ya es titular' : 'Nadie de su rol con más nivel', tono: g ? 'bien4' : 'gris4' }; })}
    ${pie(mentor ? `${nombre(mentor.id)} enseñará a ${nombre(id)}.` : `Aprendiz actual: ${e.aprendiz ? nombre(e.aprendiz) : 'nadie'}.`, `<button class="btn chico" data-a="volver">Volver al grupo</button><button class="btn chico" data-a="libre" ${e.aprendiz ? '' : 'disabled'}>Dejar la plaza libre</button><button class="btn chico ver" data-a="asignar" ${mentor ? '' : 'disabled'}>Asignar aprendiz</button>`)}`, {
    quien: (x) => mostrarAprendices(s, x), volver: () => s.mostrar(), libre: () => { delete e.aprendiz; cerrar(); }, asignar: () => { if (asignarAprendiz(e, id)) cerrar(); },
  });
}

// ===== Relevos =====
export function mostrarRelevos(s, id = null) {
  const e = s.e, plan = planRelevo(e, id), m = e.grupo.find((x) => x.id === id), retiro = m && avisoMejora(m);
  pantalla(s, 'relevos', relevo.titulo, chipsViaje(e), `${estampa('biblioteca', `${plan ? `<span class="fantasma8">${muneco(plan.guia, 42, { alto: 13, pie: 5 })}</span>${muneco(id, 58, { alto: 13, pie: 5, gira: true })}` : ''}<p class="cartel8 arriba8">${plan ? `Las notas de ${t(nombre(plan.guia))} siguen aquí.` : `Alguien estudia las notas de un retirado de su mismo rol. Una vez por era, hasta el nivel ${topeRelevo(e)}.`}</p>`, { cl: 'llena8', y: 80 })}
    ${grupo(s, (x) => { const o = planRelevo(e, x.id); return { a: `quien:${x.id}`, no: !o, cl: x.id === id ? 'si' : '', nota: o ? `Notas de ${nombre(o.guia)}` : x.nivel >= topeRelevo(e) ? 'Ya tiene nivel suficiente' : 'Sin recuerdo de su rol', tono: o ? 'bien4' : 'gris4' }; })}
    ${plan ? `<div class="tres4 justo4">${Array.from({ length: plan.niveles }, (_, k) => { const n = k + 1, c = n * relevo.precioNivel; return `<div class="panel opcion4"><b class="t">Subir a nivel ${plan.desde + n}</b><button class="btn chico ver" data-a="pagar:${n}" ${e.oro < c ? 'disabled' : ''}>Pagar ${c}</button></div>`; }).join('')}</div>` : ''}
    ${pie(plan ? `${nombre(id)}, nivel ${plan.desde}. ${retiro || ''}` : 'Elige a alguien que tenga notas disponibles.', '<button class="btn chico" data-a="volver">Volver al pueblo</button>')}`, {
    quien: (x) => mostrarRelevos(s, x), volver: () => s.mostrar(), pagar: (n) => { if (formarRelevo(e, id, +n)) { s.guardar(); s.mostrar(); } },
  });
}
