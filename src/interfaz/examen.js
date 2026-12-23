// Pantallas del Examen de magos: inicial, aspirantes, preparación, recompensas y final.
// La lógica está en scenes/ExamenScene.js y core/*Examen.js; la mesa táctica, el oral, el acta y demás, en examenAparte.js.
import { pintar, ico, t, cromo, retrato, nombre, letra, encuadre, urlSprite, icoHechizo } from './capa.js';
import { pintarModo } from './marco.js';
import { consejoCapa } from './guia.js';
import { DATA } from '../core/data.js';
import { ROL, RAREZA, mediaCon, resumenHabilidades } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
import { volverAldea } from '../core/salida.js';
import { INICIALES, ROLES } from '../core/convocatoriaExamen.js';
import { candidatos, afinidades } from '../core/seleccionExamen.js';
import { MAX_PLANTEL, compararFichaje, compararCopia, tecnicas, reserva } from '../core/recompensasExamen.js';
import { analizarEquipo, compararPuestos, practicaActiva } from '../core/tacticaExamen.js';
import { prepararPrueba, creditos, retoActual, leccionDe } from '../core/meritosExamen.js';
import { honorDe, prepararHonor } from '../core/honorExamen.js';
import { aciertos } from '../core/oralExamen.js';
import { pergamino } from '../core/pergaminos.js';
import { escudo } from '../core/escudos.js';
import { estampa, muneco, miniFormacion } from './estampa.js';

const X = DATA.examen;
export const N = X.pruebas.length;
export const vida = (e) => `${ico('corazon', 2.6)}${e.vidas ? `${e.vidas} ${e.vidas === 1 ? 'vida extra' : 'vidas extra'}` : 'Última oportunidad'}`;
const codigoDe = (e) => e.codigo && `${e.simulacro ? 'Simulacro' : 'Código'} ${e.codigo}`;
export const costeDe = (h) => (h.coste ? `${h.coste} de maná · recarga ${h.cd} s` : `Recarga ${h.cd} s`);

/** Pinta una pantalla del Examen; si es la misma que ya estaba, la refresca sin animación. */
export function pantalla(s, clave, titulo, chips, html, acciones = {}) {
  const quieta = s.ultima === clave;
  s.ultima = clave;
  return pintarModo(s, titulo, chips, html, {
    quieta, clase: `viaje4 examen4 ${clave}4`,
    acciones: { ficha: (id) => abrirFicha(s, id, { mods: s.e?.mods?.[id], tiene: true }), ...acciones },
  });
}
export const media = (id, m) => mediaCon(id, m?.nivel, m?.extra);

/** Una persona del grupo. o: a (acción), nota, tono, cl, no (apagada), mods. */
export function persona(s, id, o = {}) {
  const e = s.e, c = DATA.personajes[id], tit = e.titulares.includes(id), nv = e.mods[id]?.nivel || 0, le = leccionDe(e, id);
  return `<button class="gente4 ${tit ? 'tit4' : ''} ${o.cl || ''}" data-a="${o.a || `ficha:${id}`}" data-ficha="${id}" ${o.no ? 'disabled' : ''}>${retrato(s, id, 7.2, '#bfe0f7')}<span><b class="t" style="font-size:${letra(id, 2.1, 13)}rem">${t(c.nombre)}</b>
    <i>${ROL[c.rol]} · ${media(id, (o.mods || e.mods)[id])}${nv ? ` · nivel ${nv}` : ''}</i><i class="${o.tono || (tit ? 'bien4' : 'gris4')}">${t(o.nota || (tit ? 'Titular' : e.apoyo === id ? 'Da apoyo' : 'Suplente') + (le ? ` · ${le.nombre}` : ''))}</i></span></button>`;
}
export const grupo = (s, op = () => ({}), col = 0) => { const p = s.e.plantel; return `<div class="grupo4 ${p.length > 6 ? 'lleno4' : ''}" style="--n:${col || (p.length <= 5 ? 5 : 4)}">${p.map((id, i) => persona(s, id, op(id, i))).join('')}</div>`; };
const tuGrupo = (s) => `<div><div class="cabg4"><b class="t">Tu grupo, ${s.e.plantel.length} de ${MAX_PLANTEL}</b></div>${grupo(s)}</div>`;

// ===== Inicio =====
export function mostrarInicio(s, rec) {
  pantalla(s, 'salida', 'Examen de magos', [rec && `Mejor resultado: ${rec.pruebas} de ${N}`], `<div class="fila3 intro5"><p class="panel nota3">Cinco pruebas seguidas. La primera derrota gasta tu vida extra y la segunda acaba el examen. Elige con quién te presentas y después a cuatro aspirantes.</p><button class="btn chico azu" data-a="guia">Guía</button><button class="btn chico" data-a="simulacro">Simulacro</button><button class="btn chico" data-a="diplomas">Diplomas</button></div>
    <div class="tres4">${INICIALES.map((id) => `<div class="panel inicio4"><button class="ventana4" data-a="ficha:${id}" aria-label="Ver ficha">${encuadre(id)}</button><b class="t">${t(nombre(id))}</b><i>Media ${media(id, X.iniciales[id])} · ${ROL[DATA.personajes[id].rol]}</i><p>${t(X.iniciales[id].nota)}</p><button class="btn ver" data-a="empezar:${id}">Elegir a ${t(nombre(id))}</button></div>`).join('')}</div>`, {
    empezar: (id) => s.empezar(id), guia: () => s.abrir('guia'), simulacro: () => s.abrir('convocatoria'), diplomas: () => s.abrir('diplomas'),
  });
}

// ===== Aspirantes =====
const cuadro = (id, extra, boton) => `<div class="panel oferta4"><button class="ventana4" data-a="ficha:${id}" aria-label="Ver ficha">${encuadre(id)}</button><div class="que3"><b class="t" style="font-size:${letra(id, 2.9, 11)}rem">${t(nombre(id))}</b><i><b>${ROL[DATA.personajes[id].rol]}</b> · ${RAREZA[DATA.personajes[id].rareza].nombre} · media ${mediaCon(id)}</i><p>${t(resumenHabilidades(id))}</p>${extra}${boton}</div></div>`;
export function mostrarDraft(s) {
  const e = s.e, plazas = DATA.formaciones[e.formacion].map((p) => p.rol), a = e.alternativa;
  for (const id of e.titulares) { const i = plazas.indexOf(DATA.personajes[id].rol); if (i >= 0) plazas.splice(i, 1); }
  const faltan = ROLES.filter((r) => plazas.includes(r)).map((r) => `${plazas.filter((x) => x === r).length} de ${ROL[r].toLowerCase()}`).join(', ');
  pantalla(s, `companeros-${e.draft}`, `Aspirantes, ${e.draft + 1} de 4`, [codigoDe(e)], `<p class="panel nota3">Con la formación ${e.formacion} te faltan: ${faltan}. Una vez por examen puedes cambiar una oferta por otra persona del mismo rol.</p>
    <div class="tres4 copiar4">${e.ofertas.map((id, i) => {
    const socios = afinidades(e.plantel, id).map(nombre), canje = a?.draft === e.draft && a.indice === i, puede = canje || (!a && candidatos(e, i).length > 0);
    return cuadro(id, `<i class="${socios.length ? 'bien4' : 'gris4'}">${socios.length ? `Vínculo con ${t(socios.join(', '))}` : 'Sin vínculos en tu grupo'}</i>`, `<span class="fila3 dosb5"><button class="btn chico ver" data-a="elige:${id}">Elegir</button>${!a || canje ? `<button class="btn chico" data-a="cambio:${i}" ${puede ? '' : 'disabled'}>${canje ? `Ver a ${t(nombre(a.reserva))}` : 'Buscar otra'}</button>` : ''}</span>`);
  }).join('')}</div>${tuGrupo(s)}`, { elige: (id) => s.elegirAspirante(id), cambio: (i) => s.cambiarOferta(+i) });
}

// ===== Preparación =====
const ruta = (e) => `<div class="panel camino4 pruebas5">${X.pruebas.map((p, i) => `<span class="${i === e.ronda ? 'aqui' : i < e.ronda ? 'hecha' : ''}"><small>${i + 1}. ${t(p.nombre)}</small><u><i class="${i < e.ronda ? 'si' : i === e.ronda ? 'yo' : ''}"></i></u></span>`).join('')}</div>`;
export const LUGAR = ['bt_bosque', 'aula', 'bt_patio', 'bt_torre', 'bt_examen'], MESA = ['cen_bosque', 'cen_mazmorra', 'cen_plaza', 'cen_mazmorra', 'cen_santuario'];
/** Los dos grupos cara a cara en el lugar de la prueba. */
export function careo(s, { r, mods, extra = '', alto = 27, pulsa = 'ficha' }) {
  const e = s.e, suma = (ids, m) => Math.round(ids.reduce((n, id) => n + media(id, m[id]), 0) / Math.max(1, ids.length)), mia = suma(e.titulares, mods), suya = suma(r.titulares, r.mods);
  const fila = (ids, f, der) => { const l = DATA.formaciones[f]; return ids.map((id, i) => { const p = l[i]; return muneco(id, der ? 93 - p.x * 80 : 7 + p.x * 80, { alto: 13.5, pie: 30 - p.y * 26, gira: der, a: der ? `rival:${id}` : `${pulsa}:${id}` }); }).join(''); };
  const orden = (ids, f, de) => analizarEquipo(ids, f, []).filas.map((q) => q.id);
  const k = escudo(s, r.nombre, DATA.liga.gremios.find((g) => g.nombre === r.nombre)?.color || '#8a3a6a', r.nombre.startsWith('La escolta') ? { simbolo: 'corona', metal: 'oro', forma: 'torneo' } : {});
  return estampa(LUGAR[e.ronda], `${e.titulares.length === 5 ? fila(orden(e.titulares, e.formacion), e.formacion) : ''}${fila(orden(r.titulares, r.formacion), r.formacion, true)}
    <div class="vs8"><span><b class="t">${mia}</b><small>Tu grupo</small></span><strong class="t">VS</strong><span class="${suya > mia + 4 ? 'duro8' : ''}"><b class="t">${suya}</b><small>${t(r.nombre)}</small></span></div>
    <span class="px bla0 escudo8" style="background-image:url(${s.textures.getBase64(k)})"></span>${extra}`, { cl: 'careo8', y: 88, estilo: `height:${alto}rem` });
}
export function mostrarPreparacion(s) {
  const e = s.e, p = X.pruebas[e.ronda], { rival: r, mods } = prepararPrueba(e), listo = e.titulares.length === 5, oral = e.oral?.[e.ronda], per = pergamino(e), pra = practicaActiva(e), reto = retoActual(e);
  const b = (a, i, n, sub = '', cl = '', no = false) => `<button class="util8 ${cl}" data-a="${a}" ${no ? 'disabled' : ''}>${ico(i, 4.4)}<b class="t">${t(n)}</b>${sub ? `<small>${t(sub)}</small>` : ''}</button>`;
  pantalla(s, 'hub', p.nombre, [`Prueba ${e.ronda + 1} de ${N}`, vida(e), codigoDe(e)], `${ruta(e)}${careo(s, { r, mods, extra: `<p class="cartel8">${t(e.aviso || p.desc)}</p>` })}
    <div class="hub8"><div class="panel"><div class="fila8">${e.plantel.map((id) => { const tit = e.titulares.includes(id); return `<span class="${tit ? 'si' : ''}">${cromo(s, id, media(id, mods[id]), 10.6, `data-a="titular:${id}" ${!tit && listo ? 'disabled' : ''}`)}${tit ? '' : `<small>${e.apoyo === id ? 'Apoyo' : 'Suplente'}</small>`}</span>`; }).join('')}</div>
        <div class="formas8">${Object.keys(DATA.formaciones).map((f) => `<button class="${f === e.formacion ? 'si' : ''}" data-a="forma:${f}">${miniFormacion(f)}<b class="t">${f}</b></button>`).join('')}<button class="btn chico" data-a="abandonar">Abandonar</button></div></div>
      <div class="utiles8">${b('tactica', 'alineacion', 'Mesa táctica', pra?.nombre, pra ? 'si' : '', !listo)}${b('pergaminos', per?.icono || 'temporada', 'Pergaminos', per?.nombre || `Quedan ${DATA.pergaminos.length - (e.usados?.length || 0)}`, per ? 'si' : '')}${b('meritos', 'calavera', 'Retos', reto?.nombre || (creditos(e) ? `Lecciones: ${creditos(e)}` : ''), reto || creditos(e) ? 'si' : '')}${b('oral', 'biblioteca', 'Oral', oral ? `${aciertos(e)} de ${N}` : 'Sin responder', oral ? '' : 'nuevo8')}${b('ensayo', 'entreno', 'Ensayo', '', '', !listo)}${e.plantel.some((id) => reserva(e, id).length) ? b('grimorio', 'grimorio', 'Grimorio') : ''}${e.acta || e.oral ? b('acta', 'coleccion', 'Acta') : ''}${b('guia', 'baston', 'Guía')}
        <button class="btn ver" data-a="jugar" ${listo ? '' : 'disabled'}>${listo ? 'A la prueba' : 'Elige cinco titulares'}</button></div></div>`, {
    titular: (id) => s.alternarTitular(id), forma: (f) => s.cambiarFormacion(f), rival: (id) => abrirFicha(s, id, { mods: r.mods[id] }), jugar: () => s.combatir(false), abandonar: () => mostrarAbandono(s),
    ...Object.fromEntries(['tactica', 'pergaminos', 'meritos', 'oral', 'grimorio', 'ensayo', 'acta', 'guia'].map((k) => [k, () => s.abrir(k)])),
  });
  consejoCapa(s, 'examen');
}
function mostrarAbandono(s) {
  pantalla(s, 'abandono', 'Abandonar el examen', [], `<div class="panel vacia4 centro5"><b class="t">¿Quieres terminar aquí este examen?</b><p>Conservas los cristales y las mejoras de tu gremio, pero pierdes este grupo y no podrás retomar las pruebas.</p><span class="fila3"><button class="btn ver" data-a="volver">Seguir preparando</button><button class="btn" data-a="si">Abandonar</button></span></div>`, { volver: () => s.mostrar(), si: () => s.abandonar() });
}

// ===== Recompensas =====
export function mostrarRecompensa(s) {
  const e = s.e, lleno = e.plantel.length >= MAX_PLANTEL, valor = (n) => Math.round(e.titulares.reduce((k, id) => k + mediaCon(id, (e.mods[id]?.nivel || 0) + n, e.mods[id]?.extra), 0) / 5);
  const logros = [e.meritos?.[e.ronda - 1] && 'Reto superado: tienes un crédito más para lecciones.', e.gremio?.length && `Para tu gremio: ${e.gremio.join(', ')}.`].filter(Boolean);
  const op = [
    ['fichar', 'habitantes', 'Fichar', 'Elige a alguien nuevo entre tres. Cuanto más avances, mejores serán.', lleno ? `Tu grupo está lleno, ${MAX_PLANTEL} de ${MAX_PLANTEL}` : 'Puedes mirar antes de decidir', 'Ver aspirantes', lleno],
    ['entrenar', 'entreno', 'Entrenar', 'Tus cinco titulares suben un nivel: más vida, poder y defensa.', `Media ${valor(0)} → ${valor(1)}`, 'Entrenar ahora'],
    ['copiar', 'grimorio', 'Copiar hechizo', 'Como Frieren: aprende un hechizo del grupo que acabas de vencer y dáselo a uno de los tuyos.', 'Puedes mirar antes de decidir', 'Ver hechizos'],
  ];
  pantalla(s, 'recompensa', 'Prueba superada', [`${e.ronda} de ${N}`, vida(e)], `<p class="panel nota3 ${logros.length ? 'gana3' : ''}">${logros.length ? t(logros.join(' ')) : 'Elige una recompensa. Las ofertas no cambian aunque salgas.'}</p>
    <div class="tres4">${op.map(([k, i, n, d, x, b, no]) => `<div class="panel plan4 premio5">${ico(i, 12)}<b class="t">${n}</b><p>${d}</p><i class="${no ? 'mal4' : ''}">${x}</i><button class="btn ver" data-a="premio:${k}" ${no ? 'disabled' : ''}>${b}</button></div>`).join('')}</div>${tuGrupo(s)}`, { premio: (k) => s.elegirPremio(k) });
}
export function mostrarFichar(s, formacion = null) {
  const e = s.e, comp = e.ofertas.map((id) => compararFichaje(e, id, mediaCon)), ahora = comp[0].actual, plan = formacion && analizarEquipo(e.titulares, formacion, []), puestos = plan && e.ofertas.map((id) => compararPuestos(e, id, formacion));
  const celda = (i, j) => {
    if (plan) { const { fuera, vinculos } = puestos[i][j]; return `<td class="${fuera > plan.fuera ? 'mal4' : fuera < plan.fuera ? 'bien4' : ''}">${fuera} fuera de rol, ${vinculos} ${vinculos === 1 ? 'vínculo' : 'vínculos'}</td>`; }
    const m = comp[i].relevos[j], d = m - ahora; return `<td class="${d > 0 ? 'bien4' : d < 0 ? 'mal4' : ''}">${m}${d ? ` (${d > 0 ? '+' : ''}${d})` : ' (igual)'}</td>`;
  };
  pantalla(s, 'fichar', 'Fichar', [`Grupo: ${e.plantel.length} de ${MAX_PLANTEL}`], `<div class="tres4 copiar4">${e.ofertas.map((id) => cuadro(id, '', `<button class="btn chico ver" data-a="elige:${id}">Fichar a ${t(nombre(id))}</button>`)).join('')}</div>
    <div class="panel tabla1 tabla5"><div class="cabp3"><b class="t">${plan ? `Roles y vínculos con ${formacion}` : `¿Y si cambias a un titular? Tu media es ${ahora}`}</b><span class="barraeq">${plan ? Object.keys(DATA.formaciones).map((f) => `<button class="btn chico ${f === formacion ? 'oro' : ''}" data-a="comparar:${f}">${f}</button>`).join('') : ''}<button class="btn chico azu" data-a="comparar:${plan ? '' : e.formacion}">${plan ? 'Comparar medias' : 'Comparar roles y vínculos'}</button></span></div>
      <table><thead><tr><th>Sale</th>${e.ofertas.map((id) => `<th>Entra ${t(nombre(id))}</th>`).join('')}</tr></thead><tbody>${e.titulares.map((id, j) => `<tr><td>${t(nombre(id))}, ${ROL[DATA.personajes[id].rol].toLowerCase()}, ${media(id, e.mods[id])}</td>${e.ofertas.map((_, i) => celda(i, j)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="panel pie4"><p>El fichaje entra en el banquillo. Tus cinco titulares siguen igual hasta que los cambies.</p><button class="btn chico" data-a="volver">Volver</button></div>`, {
    elige: (id) => s.ficharA(id), comparar: (f) => mostrarFichar(s, f || null), volver: () => s.irA('recompensa'),
  });
}
const hechizo = (id, extra = '') => { const h = DATA.habilidades[id]; return `${ico(icoHechizo(id), 5)}<b class="t">${t(h.nombre)}</b><i>${costeDe(h)}</i><p>${t(h.desc)}</p>${extra}`; };
export function mostrarCopiar(s) {
  const e = s.e;
  pantalla(s, 'copiar', 'Copiar hechizo', [], `<p class="panel nota3">Elige el hechizo que quieres aprender. Después decides quién se lo queda.</p><div class="tres4 copiar4">${e.ofertas.map((id) => `<div class="panel plan4 premio5">${hechizo(id)}<button class="btn ver chico" data-a="hechizo:${id}">Aprender</button></div>`).join('')}</div>${tuGrupo(s)}<div class="panel pie4"><p>Todavía puedes elegir otra recompensa.</p><button class="btn chico" data-a="volver">Volver</button></div>`, { hechizo: (id) => { s.e.hechizo = id; s.irA('copiarUnidad'); }, volver: () => s.irA('recompensa') });
}
export function mostrarEnsenar(s, cambio = null) {
  const e = s.e, h = DATA.habilidades[e.hechizo];
  for (const id of e.plantel) cambio ??= compararCopia(e, id, 0);
  const filas = e.plantel.map((id) => {
    const tiene = tecnicas(e, id).includes(e.hechizo) ? 'Ya lo tiene equipado' : reserva(e, id).includes(e.hechizo) ? 'Ya lo guarda en su grimorio' : '';
    return `<div class="${cambio?.id === id ? 'si' : ''}">${retrato(s, id, 4.4, '#bfe0f7')}<span><b class="t">${t(nombre(id))}</b><small>Media ${media(id, e.mods[id])} · ${ROL[DATA.personajes[id].rol]}</small></span>${tiene ? `<small>${tiene}</small>` : `<span class="fila3">${tecnicas(e, id).map((x, k) => `<button class="btn chico ${cambio?.id === id && cambio.indice === k ? 'oro' : ''}" data-a="cambia:${id}/${k}">${t(DATA.habilidades[x].nombre)}</button>`).join('')}</span>`}</div>`;
  }).join('');
  pantalla(s, 'ensenar', `Enseñar ${h.nombre}`, [], `<p class="panel nota3">Pulsa el hechizo que quieres sustituir. El antiguo queda en el grimorio de esa persona y su Ulti no cambia.</p><div class="panel lista3 maestro5">${filas}</div>
    ${cambio ? `<div class="dos4 iguales4"><div class="panel plan4 mal5"><small>${t(nombre(cambio.id))} guarda</small>${hechizo(cambio.pierde)}</div><div class="panel plan4 bien5"><small>Y aprende</small>${hechizo(e.hechizo)}</div></div>` : ''}
    <div class="panel pie4"><p>${cambio ? `${t(nombre(cambio.id))} cambia ${t(DATA.habilidades[cambio.pierde].nombre)} por ${t(h.nombre)}.` : 'Todo el grupo domina ya este hechizo. Vuelve y elige otra recompensa.'}</p><button class="btn chico" data-a="volver">Volver</button><button class="btn chico ver" data-a="aprender" ${cambio ? '' : 'disabled'}>Aprender</button></div>`, {
    cambia: (k) => { const [id, i] = k.split('/'); mostrarEnsenar(s, compararCopia(e, id, +i)); }, volver: () => s.irA('copiar'), aprender: () => s.aprender(cambio),
  });
}

// ===== Final =====
export function mostrarFinal(s) {
  const e = s.e, titulo = e.simulacro ? 'Fin del simulacro' : e.ganado ? 'Eres mago de primera clase' : e.abandono ? 'Examen abandonado' : 'Has suspendido el examen';
  const usados = (e.usados || []).map((id) => DATA.pergaminos.find((p) => p.id === id)?.nombre), hon = e.honor?.resultado && honorDe(e.honor.id);
  const honor = hon ? `Duelo de honor contra ${t(hon.nombre)}: ${e.honor.resultado === 'L' ? t(hon.distincion) : e.honor.resultado === 'R' ? 'derrota' : 'empate'}` : '';
  s.ultima = 'fin';
  pintar(s, `${e.ganado ? '<div class="abs rayos3"></div>' : ''}<div class="abs fin4"><b class="tit ${e.ganado ? '' : 'R'}">${titulo}</b>
    <div class="chips4"><span class="chip">${ico('liga', 2.6)}${e.ronda} de ${N} pruebas</span>${e.cristales ? `<span class="chip">${ico('cristal', 2.6)}+${e.cristales}</span>` : ''}${aciertos(e) ? `<span class="chip">${ico('biblioteca', 2.6)}Oral: ${aciertos(e)} de ${N}</span>` : ''}${codigoDe(e) ? `<span class="chip">${codigoDe(e)}</span>` : ''}</div>
    <div class="panel desenlace4"><b class="t">${honor || (usados.length ? `Pergaminos usados: ${t(usados.join(', '))}` : e.ganado && !e.simulacro ? 'Aprobado sin usar pergaminos' : 'Sin pergaminos usados')}</b><p>${e.simulacro ? 'Los simulacros no dan premios ni cuentan para el récord.' : e.ganado ? t(e.gremio?.length ? `Para tu gremio: ${e.gremio.join(', ')}.` : 'La Asociación de Magia ya conoce vuestros nombres.') : 'El examen se convoca siempre: puedes volver a presentarte cuando quieras.'}</p></div>
    <div class="panel todos4" style="--n:${Math.min(8, e.plantel.length)}">${e.plantel.map((id) => `<button data-a="ficha:${id}"><span class="px" style="background-image:url(${urlSprite(id)})"></span><b class="t" style="font-size:${letra(id, 1.9, 12)}rem">${t(nombre(id))}</b><i>Media ${media(id, e.mods[id])}</i><i>${e.mods[id]?.nivel ? `Nivel ${e.mods[id].nivel}` : e.titulares.includes(id) ? 'Titular' : 'Suplente'}</i></button>`).join('')}</div>
    ${!hon && prepararHonor(e, 'espejo') ? '<button class="btn oro" data-a="honor">Duelo de honor (opcional)</button>' : ''}
    <div class="fila3">${e.simulacro ? '' : '<button class="btn chico" data-a="diplomas">Mis diplomas</button>'}<button class="btn chico" data-a="acta">Ver acta</button><button class="btn ver" data-a="nuevo">Nuevo examen</button><button class="btn chico" data-a="salir">A la aldea</button></div></div>`, {
    clase: 'viaje4 examen4 final4', acciones: {
      ficha: (id) => abrirFicha(s, id, { mods: e.mods[id], tiene: true }), diplomas: () => s.abrir('diplomas'), acta: () => s.abrir('acta'), honor: () => s.abrir('honor'), nuevo: () => s.otroExamen(), salir: () => { s.olvidar(); volverAldea(s); },
    },
  });
}
