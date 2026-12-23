// Pantallas del Examen que se abren aparte: guía, simulacro, diplomas, acta, oral, pergaminos, retos y
// lecciones, mesa táctica, ensayo, grimorio personal y duelo de honor.
import { ico, t, viva, cromo, nombre, retrato, encuadre, icoHechizo } from './capa.js';
import { pantalla, persona, grupo, media, vida, costeDe, careo, MESA, N } from './examen.js';
import { DATA } from '../core/data.js';
import { ROL } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
import { INICIALES, codigoValido } from '../core/convocatoriaExamen.js';
import { diplomas, expediente, obtenidos } from '../core/diplomasExamen.js';
import { prepararHonor, iniciarHonor } from '../core/honorExamen.js';
import { aciertos, minimoOral, pregunta, responder } from '../core/oralExamen.js';
import { retos, elegirReto, creditos, leccionDe, estudiar, prepararPrueba, retoActual } from '../core/meritosExamen.js';
import { analizarEquipo, aplicarEquipo, apoyoDe, puedenPracticar } from '../core/tacticaExamen.js';
import { equipar, pergamino } from '../core/pergaminos.js';
import { tecnicas, reserva, recuperar } from '../core/recompensasExamen.js';

import { estampa, muneco, efectos8, efecto, tablero, miniFormacion } from './estampa.js';
import { medalla } from './campal.js';
import { TECNICAS } from '../battle/rules.js';

const X = DATA.examen;
const pie = (frase, botones = '') => `<div class="panel pie4"><p>${frase}</p>${botones}<button class="btn chico" data-a="volver">Volver</button></div>`;
const volver = (s) => ({ volver: () => s.mostrar() });
const nombres = (ids) => t(ids.map(nombre).join(', '));

const MAESTRA = ['fern', 'stark', 'frieren', 'heiter'];
export function mostrarGuia(s, i = 0) {
  pantalla(s, 'guia5', 'Guía del aspirante', [], `<div class="fila3">${X.guia.map((g, j) => `<button class="btn chico ${i === j ? 'oro' : ''}" data-a="pagina:${j}">${ico(g.icono, 2.6)}${t(g.titulo)}</button>`).join('')}</div>
    <div class="clase8">${estampa('aula', viva(MAESTRA[i], 44, 'left:50%;translate:-50% 0;bottom:-6rem'), { y: 40 })}<div>${X.guia[i].apartados.map((a, j) => `<div class="panel"><span class="num8 t">${j + 1}</span>${ico(a.icono, 8)}<span><b class="t">${t(a.titulo)}</b><p>${t(a.texto)}</p></span></div>`).join('')}</div></div>${pie('')}`, { ...volver(s), pagina: (j) => mostrarGuia(s, +j) });
}

export function mostrarConvocatoria(s, codigo = '', inicial = null) {
  const con = (c, q = inicial) => mostrarConvocatoria(s, c, q);
  pantalla(s, 'simulacro', 'Simulacro con código', [], `<p class="panel nota3">Repite los rivales de otro examen. Con las mismas decisiones salen los mismos aspirantes. Sirve para practicar: no da cristales, diplomas ni récords.</p>
    <div class="dos4 iguales4 simula5"><div class="panel teclas5"><b class="t">Código de cuatro cifras</b><strong class="t">${codigo.padEnd(4, '–').split('').join(' ')}</strong><div>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="btn" data-a="cifra:${n}" ${codigo.length < 4 ? '' : 'disabled'}>${n}</button>`).join('')}<button class="btn chico" data-a="borrar" ${codigo ? '' : 'disabled'}>Borrar</button><button class="btn" data-a="cifra:0" ${codigo.length < 4 ? '' : 'disabled'}>0</button><button class="btn chico" data-a="limpiar" ${codigo ? '' : 'disabled'}>Limpiar</button></div></div>
      <div class="tres4">${INICIALES.map((id) => `<button class="panel elige5 ${id === inicial ? 'si' : ''}" data-a="quien:${id}"><span class="ventana4">${encuadre(id)}</span><b class="t">${t(nombre(id))}</b></button>`).join('')}</div></div>
    ${pie('El código de cada examen aparece en su acta.', `<button class="btn chico ver" data-a="empezar" ${inicial && codigoValido(codigo) ? '' : 'disabled'}>Empezar simulacro</button>`)}`, {
    ...volver(s), cifra: (n) => con(codigo + n), borrar: () => con(codigo.slice(0, -1)), limpiar: () => con(''), quien: (id) => con(codigo, id), empezar: () => s.empezar(inicial, codigo),
  });
}

export function mostrarDiplomas(s) {
  const historial = expediente(s.record()).diplomas, ahora = s.e ? obtenidos(s.e) : [];
  pantalla(s, 'diplomas', 'Mis diplomas', [`${historial.length} de ${diplomas.length}`], `<div class="diplomas5">${diplomas.map((d) => { const si = historial.includes(d.id), ya = ahora.includes(d.id); return `<div class="panel ${ya ? 'si' : ''} ${si || ya ? '' : 'falta5'}">${ico(d.icono, 6)}<span><b class="t">${t(d.nombre)}</b><p>${t(d.texto)}</p></span></div>`; }).join('')}</div>${pie(s.e && ahora.length ? `En este examen: ${ahora.length}. Los diplomas se guardan al terminar.` : 'Los diplomas se guardan al terminar cada examen y no dan ventajas.')}`, volver(s));
}

// ===== Acta y repaso =====
export function mostrarActa(s) {
  const e = s.e, res = { L: 'Victoria', R: 'Derrota', empate: 'Empate' };
  const lec = Object.entries(e.lecciones || {}).map(([id, k]) => `${nombre(id)}: ${X.lecciones.find((l) => l.id === k)?.nombre}`);
  pantalla(s, 'acta', 'Acta del examen', [e.codigo && `Código ${e.codigo}`, `Oral: ${aciertos(e)} de ${N}`], `<div class="acta5">${X.pruebas.map((p, i) => {
    const f = e.acta?.[i];
    if (!f) return `<div class="panel falta5"><span><b class="t">${t(p.nombre)}</b></span><p>${i < e.ronda ? 'Superada, sin más datos.' : 'Sin intentos.'}</p></div>`;
    const extra = [f.reto && `Reto: ${f.reto}`, f.pergamino && `Pergamino: ${f.pergamino}`, f.apoyo && `Apoyo de ${nombre(f.apoyo)}`, f.practica && `Práctica: ${f.practica}`].filter(Boolean).join(' · ');
    return `<div class="panel"><span><b class="t">${t(p.nombre)}</b><i class="${{ L: 'bien4', R: 'mal4' }[f.resultado] || ''}">${res[f.resultado]}, ${f.intentos} ${f.intentos === 1 ? 'intento' : 'intentos'}</i></span><span><p><b>${t(f.rival)}</b>, con ${f.formacion}: ${nombres(f.titulares)}</p><i>${t(extra || 'Sin reto, pergamino ni apoyo')}</i></span>${f.premio ? `<i class="bien4">${t(f.premio)}</i>` : '<i></i>'}</div>`;
  }).join('')}</div>${pie(lec.length ? `Lecciones: ${t(lec.join(' · '))}` : 'Se apunta el último intento oficial de cada prueba. Los ensayos no cuentan.', e.oral ? '<button class="btn chico azu" data-a="repaso">Repasar el oral</button>' : '')}`, { ...volver(s), repaso: () => mostrarRepaso(s) });
}
function mostrarRepaso(s) {
  pantalla(s, 'repaso', 'Repasar el oral', [`${aciertos(s.e)} de ${N}`], `<div class="acta5">${X.oral.map((m, i) => { const r = s.e.oral?.[i]; return r ? `<div class="panel"><span><b class="t">${t(m.nombre)}</b><i class="${r.correcta ? 'bien4' : 'mal4'}">${r.correcta ? 'Acierto' : 'Error'}: ${t(r.opcion)}</i></span><span class="todo5"><p>${t(r.texto || '')}</p><i>${t(r.explicacion || '')}</i></span></div>` : `<div class="panel falta5"><span><b class="t">${t(m.nombre)}</b></span><p>Sin respuesta.</p></div>`; }).join('')}</div>${pie('La nota ya no cambia.')}`, { volver: () => mostrarActa(s) });
}

export function mostrarOral(s) {
  const e = s.e, q = pregunta(e), d = e.oral?.[e.ronda];
  pantalla(s, 'oral', 'Prueba oral', [`Pregunta ${e.ronda + 1} de ${N}`, `${aciertos(e)} ${aciertos(e) === 1 ? 'acierto' : 'aciertos'}`], `<div class="oral5"><div class="ventana4">${encuadre('frieren')}</div><div class="panel carta4"><small>${t(q.titulo)}</small><b class="t">${t(q.texto)}</b>${d ? `<p><b class="${d.correcta ? 'bien4' : 'mal4'}">${d.correcta ? 'Correcto.' : 'No es eso.'}</b> ${t(q.explicacion)}</p>` : '<p>Solo puedes responder una vez en cada prueba.</p>'}</div></div>
    <div class="fila3 opciones5">${q.opciones.map((o, i) => `<button class="btn ${d && o === q.solucion ? 'ver' : d?.opcion === o ? 'rojo5' : ''}" data-a="responder:${i}" ${d ? 'disabled' : ''}>${TECNICAS.some((x) => x.nombre === o) ? medalla(s, TECNICAS.find((x) => x.nombre === o).id, 4.4) : ''}${t(o)}</button>`).join('')}</div>${pie(`Con ${minimoOral} aciertos y el aprobado se abre un rival de honor secreto.`)}`, { ...volver(s), responder: (i) => { if (responder(e, q.opciones[i])) { s.guardar(); mostrarOral(s); } } });
}

export function mostrarPergaminos(s) {
  const e = s.e;
  pantalla(s, 'pergaminos', 'Pergaminos', ['Uno por combate'], `<div class="rollos8">${DATA.pergaminos.map((p) => { const si = pergamino(e) === p, no = e.usados?.includes(p.id); return `<div class="rollo8 ${si ? 'si' : ''} ${no ? 'gastado8' : ''}"><div>${ico(p.icono, 15)}<b class="t">${t(p.nombre)}</b><span class="efs8">${efectos8(p.extra, p.bonus)}</span>${no ? '<strong class="t">Gastado</strong>' : `<button class="btn ${si ? 'oro' : 'ver'}" data-a="equipar:${si ? '' : p.id}">${si ? 'Quitar' : `Equipar ${t(p.nombre)}`}</button>`}</div></div>`; }).join('')}</div>${pie('Tienes estos tres para todo el examen. Se gastan al ganar o al perder, no si empatas.')}`, { ...volver(s), equipar: (id) => { if (equipar(e, id || null)) s.guardar(); s.mostrar(); } });
}

const LECCION = { impacto: 'espadas', guardia: 'murallas', ritmo: 'rayo' };
export function mostrarMeritos(s, alumno = null, tema = null) {
  const e = s.e, hay = retos(e), c = creditos(e);
  const reto = (r) => { const si = e.reto === r.id, l = (n, x) => (x ? `<span class="efs8"><small>${n}</small>${x}</span>` : ''); return `<div class="panel reto8 ${si ? 'si' : ''}">${ico('calavera', 9)}<span><b class="t">${t(r.nombre)}</b>${l('Tú', efectos8({}, r.propio))}${l('Rival', efectos8(r.extra, r.rival))}</span><button class="btn chico ${si ? 'oro' : 'rojo5'}" data-a="reto:${si ? '' : r.id}">${si ? 'Quitar' : 'Aceptar'}</button></div>`; };
  pantalla(s, 'meritos', 'Retos y lecciones', [`${c} ${c === 1 ? 'crédito' : 'créditos'}`], `${hay.length ? `<div class="retos8">${hay.map(reto).join('')}<div class="premio8"><i>Si ganas con uno puesto</i>${efecto('credito', 1)}</div></div>` : '<p class="panel nota3">En la prueba final no hay retos. Usa los créditos que te queden antes de entrar.</p>'}
    <div class="escuela8">${estampa('aula', e.plantel.map((id, i, l) => { const le = leccionDe(e, id); return muneco(id, (i + .5) / l.length * 92 + 4, { alto: 13, pie: 12, a: le || !c ? `ficha:${id}` : `alumno:${id}`, cl: `${alumno === id ? 'elegido8' : ''} ${le || !c ? 'no8' : ''}`, rotulo: `<b class="t">${t(nombre(id))}</b>${le ? `<u>${ico(LECCION[le.id], 3)}</u>` : ''}` }); }).join(''), { y: 60 })}
      <div class="temas8">${X.lecciones.map((l) => `<button class="panel ${tema === l.id ? 'si' : ''}" data-a="tema:${l.id}" ${alumno ? '' : 'disabled'}>${ico(LECCION[l.id], 6)}<span><b class="t">${t(l.nombre)}</b><span class="efs8">${efectos8(l.extra)}</span></span></button>`).join('')}</div></div>
    ${pie(alumno ? `${t(nombre(alumno))} solo puede aprender una lección en este examen.` : c ? 'Elige a quién enseñar y luego la lección.' : 'Gana una prueba con un reto puesto y podrás enseñar una lección.', `<button class="btn chico ver" data-a="estudiar" ${alumno && tema ? '' : 'disabled'}>Enseñar por 1 crédito</button>`)}`, {
    ...volver(s), reto: (id) => { if (elegirReto(e, id || null)) s.guardar(); mostrarMeritos(s); }, alumno: (id) => mostrarMeritos(s, id, tema), tema: (k) => mostrarMeritos(s, alumno, k), estudiar: () => { if (estudiar(e, alumno, tema)) { s.guardar(); mostrarMeritos(s); } },
  });
}

// ===== Mesa táctica: el borrador se descarta al volver =====
export function mostrarTactica(s, b = null) {
  const e = s.e;
  b ??= { ids: [...e.titulares], f: e.formacion, sale: null, apoyo: e.apoyo, practica: e.practica };
  const re = (x) => mostrarTactica(s, { ...b, ...x }), libre = puedenPracticar(e, b.apoyo, b.ids);
  if (!libre) b.practica = null;
  const { mods } = prepararPrueba({ ...e, titulares: b.ids, apoyo: b.apoyo, practica: b.practica }), { filas, fuera, vinculos } = analizarEquipo(b.ids, b.f, e.ultimoRival.titulares), banco = e.plantel.filter((id) => !b.ids.includes(id));
  const r = e.ultimoRival, suyos = analizarEquipo(r.titulares, r.formacion, []).filas, sale = filas.find((q) => q.id === b.sale), lineas = [];
  filas.forEach((q, i) => { filas.forEach((x, j) => { if (j > i && q.aliados.includes(x.id)) lineas.push([i, j, 'lazo8']); }); if (q === sale) suyos.forEach((x, j) => { if (q.ventaja.includes(x.id)) lineas.push([i, 5 + j, 'golpe8']); }); });
  const consejo = b.sale ? (sale.ventaja.length ? `${t(nombre(b.sale))} pega más fuerte a ${nombres(sale.ventaja)}.` : `${t(nombre(b.sale))} no tiene ventaja contra nadie.`) + (banco.length ? ' Pulsa a un suplente para cambiarlos.' : '') : 'Pulsa a uno de los tuyos para ver a quién le gana. Las líneas doradas son vínculos: juntos rinden más.';
  pantalla(s, 'tactica', 'Mesa táctica', [fuera ? `${fuera} fuera de rol` : 'Todos en su rol', `${vinculos.length} ${vinculos.length === 1 ? 'vínculo' : 'vínculos'}`], `<div class="mesa8"><div>${tablero(MESA[e.ronda], filas.map((q) => ({ ...q, media: media(q.id, mods[q.id]), a: `sale:${q.id}`, cl: b.sale === q.id ? 'si' : '' })), suyos.map((q) => ({ ...q, fuera: false, media: media(q.id, r.mods?.[q.id]), a: `rival:${q.id}`, cl: sale?.ventaja.includes(q.id) ? 'gana8' : sale ? 'lejos8' : '' })), b.f, r.formacion, lineas)}<p class="cartel8">${consejo}</p></div>
      <div class="lado8"><div class="formas8">${Object.keys(DATA.formaciones).map((f) => `<button class="${f === b.f ? 'si' : ''}" data-a="forma:${f}">${miniFormacion(f)}<b class="t">${f}</b></button>`).join('')}</div>
        <div class="panel banca8"><b class="t">Banquillo</b>${banco.map((id) => { const ap = apoyoDe(id); return `<button class="${b.apoyo === id ? 'si' : ''}" data-a="banco:${id}" data-ficha="${id}">${retrato(s, id, 6, '#bfe0f7')}<span><b class="t">${t(nombre(id))}</b>${b.sale ? `<small>Entra por ${t(nombre(b.sale))}</small>` : `<span class="efs8">${efectos8(ap.extra, ap.bonus)}</span>`}</span><em class="t">${b.sale ? 'Cambiar' : b.apoyo === id ? 'Apoya' : 'Que apoye'}</em></button>`; }).join('') || '<p>Vacío. Cuando fiches a alguien, podrá apoyar desde aquí.</p>'}</div>
        <div class="panel banca8"><b class="t">Práctica conjunta</b>${X.practicas.map((p) => `<button class="${b.practica === p.id ? 'si' : ''}" data-a="practica:${b.practica === p.id ? '' : p.id}" ${libre ? '' : 'disabled'}>${ico(p.id === 'defensa' ? 'murallas' : 'espadas', 5)}<span><b class="t">${t(p.nombre)}</b><span class="efs8">${efectos8(p.extra)}</span></span></button>`).join('')}${libre ? '' : '<small>Hace falta un suplente que apoye y un hechizo copiado.</small>'}</div></div></div>
    ${pie('', '<button class="btn chico ver" data-a="aplicar">Aplicar plan</button>')}`, {
    rival: (id) => abrirFicha(s, id, { mods: r.mods?.[id] }),
    ...volver(s), forma: (f) => re({ f }), sale: (id) => re({ sale: b.sale === id ? null : id }), practica: (id) => re({ practica: id || null }),
    banco: (id) => { if (!b.sale) return re({ apoyo: b.apoyo === id ? null : id }); re({ ids: b.ids.map((x) => (x === b.sale ? id : x)), sale: null, apoyo: b.apoyo === id ? null : b.apoyo }); },
    aplicar: () => { if (aplicarEquipo(e, b.ids, b.f, b.apoyo, b.practica)) { s.guardar(); s.mostrar(); } },
  });
}

export function mostrarEnsayo(s) {
  const e = s.e, { bonus, rival, mods } = prepararPrueba(e), pra = X.practicas.find((p) => p.id === e.practica), reto = retoActual(e), per = pergamino(e);
  const llevas = [[true, 'alineacion', e.formacion], [per, per?.icono, per?.nombre], [reto, 'calavera', reto?.nombre], [e.apoyo, 'habitantes', e.apoyo && `Apoya ${nombre(e.apoyo)}`], [pra, 'entreno', pra?.nombre]].filter(([si]) => si).map(([, i, n]) => `<span class="efecto8">${ico(i, 2.8)}<b>${t(n)}</b></span>`).join('');
  pantalla(s, 'ensayo', 'Ensayo', [vida(e)], `${careo(s, { r: rival, mods, alto: 40, extra: '<p class="cartel8">Contra el rival de verdad, pero sin gastar nada ni ganar premios.</p>' })}
    <div class="dos4 iguales4"><div class="panel llevas8"><b class="t">Llevas puesto</b><span class="efs8">${llevas}${efectos8({}, bonus)}</span></div><div class="panel llevas8 mal5"><b class="t">El rival lleva</b><span class="efs8">${efectos8({}, rival.bonus) || '<i>Nada especial</i>'}</span></div></div>
    <div class="fila3 grandes8"><button class="btn ver" data-a="jugar">${ico('espadas', 4)}Jugar yo</button><button class="btn azu" data-a="mirar">${ico('biblioteca', 4)}Ver jugar a la IA</button><button class="btn chico" data-a="volver">Volver</button></div>`, { ...volver(s), rival: (id) => abrirFicha(s, id, { mods: rival.mods[id] }), jugar: () => s.combatir(false, true), mirar: () => s.combatir(true, true) });
}

export function mostrarGrimorio(s, id = s.e.plantel.find((x) => reserva(s.e, x).length) || s.e.plantel[0], sale = null, entra = null) {
  const e = s.e, act = tecnicas(e, id), res = reserva(e, id), firma = DATA.personajes[id].firma, listo = sale !== null && !!entra;
  const f = (h, a, si) => { const q = DATA.habilidades[h]; return `<button class="${si ? 'si' : ''}" data-a="${a}">${ico(icoHechizo(h), 4.4)}<span><b class="t">${t(q.nombre)}</b><i>${costeDe(q)}</i><small>${t(q.desc)}</small></span></button>`; };
  pantalla(s, 'grimorio5', 'Grimorio personal', [], `<div class="fila3 pest4">${e.plantel.map((x) => `<button class="btn chico ${x === id ? 'oro' : ''}" data-a="quien:${x}">${t(nombre(x))}${reserva(e, x).length ? ` (${reserva(e, x).length})` : ''}</button>`).join('')}</div>
    <div class="mesa5 pares5"><div class="panel lista3"><b class="t">Equipados</b>${act.map((h, i) => f(h, `sale:${i}`, sale === i)).join('')}${firma ? `<small>Su Ulti, «${t(DATA.habilidades[firma].nombre)}», no se cambia.</small>` : ''}</div><div class="panel lista3"><b class="t">En reserva</b>${res.map((h) => f(h, `entra:${h}`, entra === h)).join('') || '<p>Al copiar un hechizo, el que sustituyes se guarda aquí.</p>'}</div></div>
    ${pie(listo ? `${t(nombre(id))} cambiará ${t(DATA.habilidades[act[sale]].nombre)} por ${t(DATA.habilidades[entra].nombre)}.` : 'Elige un hechizo equipado y otro de la reserva. Cambiarlos no cuesta nada.', `<button class="btn chico ver" data-a="cambiar" ${listo ? '' : 'disabled'}>Cambiar</button>`)}`, {
    ...volver(s), quien: (x) => mostrarGrimorio(s, x), sale: (i) => mostrarGrimorio(s, id, +i, entra), entra: (h) => mostrarGrimorio(s, id, sale, h), cambiar: () => { if (recuperar(e, id, sale, entra)) { s.guardar(); mostrarGrimorio(s, id); } },
  });
}

export function mostrarHonor(s, elegido = null) {
  const ops = X.honor.filter((h) => prepararHonor(s.e, h.id)), secreto = ops.length === 4;
  pantalla(s, 'honor', 'Duelo de honor', [], `<p class="panel nota3">Un duelo opcional con tus cinco titulares, sin banquillo ni pergaminos. El aprobado no se pierde y solo hay una oportunidad. ${secreto ? 'Has desbloqueado la Última lección.' : `Con ${minimoOral} aciertos en el oral aparece un cuarto rival.`}</p>
    <div class="tres4">${ops.map((h) => { const r = prepararHonor(s.e, h.id).rival; return `<div class="panel plan4 honor5 ${elegido === h.id ? 'si' : ''}"><b class="t">${t(h.nombre)}</b><p>${t(h.texto)}</p><div class="caras3">${r.titulares.map((id) => retrato(s, id, 5, '#ffcfca')).join('')}</div><small>${nombres(r.titulares)}</small><i>${r.formacion}${h.nivel != null ? `, nivel ${h.nivel}` : ', con tus niveles'}</i><i class="azul4">${t(h.distincion)}</i><button class="btn chico ${elegido === h.id ? 'oro' : ''}" data-a="elegir:${h.id}">${elegido === h.id ? 'Elegido' : 'Elegir'}</button></div>`; }).join('')}</div>${pie('Ganar da un diploma, no cristales.', `<button class="btn chico ver" data-a="retar" ${elegido ? '' : 'disabled'}>Desafiar</button>`)}`, {
    ...volver(s), elegir: (id) => mostrarHonor(s, id), retar: () => { const cfg = iniciarHonor(s.e, elegido); if (cfg) { s.guardar(); s.scene.start('Battle', cfg); } },
  });
}
