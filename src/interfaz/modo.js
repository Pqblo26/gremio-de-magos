// Entrada a un modo: panel en diagonal que lo explica, personaje grande con su ficha y selector.
import { pintar, viva, retrato, ico, t, nombre, atributos, hechizos, verHechizo, conVentana, letra } from './capa.js';
import { MODOS, COLOR } from './modos.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { VENTAJAS, CLAVE_VIAJE } from '../core/viaje.js';
import { torreNueva, grupoDe, grupoGremio } from '../core/torre.js';
import { desafio, marca, recuperarEquipo } from '../core/semanal.js';
import { abrirFicha } from '../core/ficha.js';

const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];

/** Lo que cambia en cada modo: quién sale en el selector, por dónde vas y qué hace el botón. */
function estado(scene, i) {
  const M = MODOS[i], g = scene.e;
  const ir = (escena, datos) => () => scene.scene.start(escena, datos);
  if (i === 1) {
    const v = leer(CLAVE_VIAJE);
    if (v?.fase && v.fase !== 'fin') return { ids: v.titulares, mods: Object.fromEntries(v.grupo.map((m) => [m.id, m])), paso: v.era, boton: 'Seguir el viaje', nota: `Año ${v.anos} · quedan ${v.intentos} intentos`, entrar: () => ir('Viaje') };
    return { ids: INICIALES, mods: VENTAJAS, frase: (id) => VENTAJAS[id].nota, nota: 'Elige con quién empiezas. Luego se unen cuatro más.', entrar: (id) => ir('Viaje', { inicial: id }) };
  }
  if (i === 2) {
    const x = leer('gremio_examen'), extra = [['Guía y diplomas', ir('Examen', { portada: true })]];
    if (x?.fase && !['fin', 'inicio'].includes(x.fase)) return { ids: x.titulares, mods: x.mods, paso: x.ronda, boton: 'Seguir el examen', nota: `Prueba ${Math.min(x.ronda + 1, 5)} de 5 · ${x.vidas ? 'aún puedes fallar una' : 'sin fallos de sobra'}`, entrar: () => ir('Examen') };
    return { ids: INICIALES, mods: DATA.examen.iniciales, frase: (id) => DATA.examen.iniciales[id].nota, nota: 'Elige con quién te presentas. Luego escoges a cuatro aspirantes.', extra, entrar: (id) => ir('Examen', { inicial: id }) };
  }
  if (i === 3) {
    const p = leer('gremio_torre') || {}, a = p.actual, T = DATA.torre, G = (n) => T.grupos[n], mods = (gr) => Object.fromEntries(gr.cartas.map((id) => [id, { nivel: gr.nivel, extra: gr.extra }]));
    if (a && a.fase !== 'fin') return { ids: grupoDe(a).cartas, mods: grupoDe(a).mods || mods(grupoDe(a)), boton: 'Seguir subiendo', nota: `Planta ${a.piso} · quedan ${a.intentos} intentos · récord ${p.record || 0}`, entrar: () => ir('Torre') };
    const lideres = T.grupos.map((gr) => gr.cartas[gr.nombre === 'Archivo errante' ? 1 : gr.nombre === 'Jardín nocturno' ? 1 : 0]);
    // Primero tu gremio, representado por un titular que no encabece ya un grupo prestado.
    const mio = grupoGremio(g), cara = mio?.cartas.find((id) => !lideres.includes(id)), de = (id) => (id === cara ? mio : G(lideres.indexOf(id)));
    return { ids: mio ? [cara, ...lideres] : lideres, mods: Object.assign({}, ...T.grupos.map(mods), mio ? { [cara]: mio.mods[cara] } : {}), frase: (id) => `${de(id).nombre}: ${de(id).estilo}`, grupo: (id) => de(id).cartas,
      nota: `Elige un grupo para subir · récord: ${p.record || 0} plantas`, entrar: (id) => () => { p.actual = torreNueva(id === cara ? mio : lideres.indexOf(id)); poner('gremio_torre', p); scene.scene.start('Torre'); } };
  }
  if (i === 4) {
    const d = desafio(), m = marca(d.semana), r = d.regla, eq = recuperarEquipo(d, m), fecha = new Date(d.cambio).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    M.r = [['semanal', r.nombre, r.descripcion, 'Regla de la semana'], ['bt_examen', r.reto.replace(/\.$/, ''), 'Si lo consigues te llevas el premio extra.', m.reto ? 'Reto extra: conseguido' : `Reto extra: +${DATA.semanal.extra} cristales`], ['valle', `${DATA.semanal.primera} cristales al ganar`, `Se cobran una vez por semana. Se renueva el ${fecha}.`, m.ganado ? 'Premio: cobrado' : 'Premio: sin cobrar']];
    return { ids: eq, mods: Object.fromEntries(eq.map((id) => [id, { extra: r.extra }])), nota: `Personajes prestados para esta semana · ${m.rondas ? `mejor victoria: ${m.rondas} rondas` : 'aún sin victoria'}`, entrar: () => ir('Semanal') };
  }
  return { ids: g.titulares, mods: g.mods, cerrado: true, nota: 'Todavía se está construyendo. Mientras, puedes jugar un duelo en este ordenador.', extra: [['Duelo local', ir('Menu')]], entrar: () => () => {} };
}

const ALTO = { eisen: 56, himmel: 56, heiter: 66 };
export function mostrarModo(scene, i, { quieta = false } = {}) {
  const S = (scene.modoSel ??= {}), P = estado(scene, i), M = MODOS[i], c = COLOR[i];
  const paso = Math.min(S.k ?? P.paso ?? 0, M.r.length - 1), id = P.ids.includes(S.id) ? S.id : P.ids[0], carta = DATA.personajes[id], m = P.mods[id] || {};
  if (!quieta) fondo(scene, M.f);
  const re = (v) => { Object.assign(S, v); mostrarModo(scene, i, { quieta: true }); };
  const seg = P.grupo?.(id);
  const alto = ALTO[carta.base] || 64;
  pintar(scene, `<div class="abs diag" style="background:var(--c)"></div><div class="abs diag" style="background:var(--d);width:49rem"></div>
    <div class="abs" style="left:4rem;top:2.6rem;width:46rem;color:#fff"><b class="tit" style="font-size:5.5rem;line-height:1;display:block;white-space:nowrap">${M.n}</b><p style="font-size:1.9rem;margin-top:.5rem;max-width:40rem;line-height:1.25">${t(M.d)}</p></div>
    <div class="abs ruta" style="left:4rem;top:15.6rem"><b class="t" style="font-size:2.5rem;color:var(--l)">${M.q}</b>${M.r.map(([f, n, d, x], j) => `<button data-a="paso:${j}" class="${j === paso ? 'si' : ''} ${j < P.paso ? 'hecha' : j === P.paso ? 'aqui' : ''}" style="--w:${39.5 - j * 1.6}rem"><i class="num0 t">${j + 1}</i><span class="mini px" style="background-image:url(assets/fondos/${f}.png)"></span><span class="tx"><b class="t">${t(n)}</b>${j === paso ? `<span>${t(d)}</span>` : ''}<small>${t(x)}</small></span></button>`).join('')}</div>
    <div class="abs premio0" style="left:4rem;bottom:2.6rem">${ico(M.ico, 3.6)}<span><small>Para tu gremio</small><br><b>${t(M.p)}</b></span></div>
    <div class="abs heroe"><div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:end">${viva(id, alto, 'position:relative')}</div></div>
    <div class="abs panel ficha0" style="right:3rem;top:9.6rem;width:33rem"><b class="abs t med">${mediaCon(id, m.nivel || 0, m.extra)}</b><b class="t" style="font-size:${letra(id, 4.4, 11)}rem;display:block;max-width:25rem;white-space:nowrap;line-height:1.1">${t(carta.nombre)}</b><small>${t(P.frase?.(id) || carta.variante)}</small><div class="nvl"><b class="t">${m.nivel ? `Nivel ${m.nivel}` : ROL[carta.rol]}</b></div>${atributos(id, m)}<b class="t" style="font-size:2.1rem;display:block;margin:1.3rem 0 .7rem">Hechizos</b>${hechizos(id, m)}<p id="hzd" class="sub">Pulsa un hechizo para ver qué hace.</p>${seg ? `<div style="display:flex;gap:.8rem;margin-top:.8rem">${seg.map((q) => `<button data-a="ficha:${q}" data-ficha="${q}" title="${t(nombre(q))}" style="box-shadow:0 0 0 .2rem var(--ink);line-height:0">${retrato(scene, q, 4.6, '#bfe0f7')}</button>`).join('')}</div>` : ''}</div>
    <div class="abs filas0" style="bottom:2.6rem">${P.ids.map((q) => `<button data-a="ver:${q}" data-ficha="${q}" class="${q === id ? 'si' : ''}" aria-label="${t(nombre(q))}">${retrato(scene, q, 7, q === id ? '#ffe28a' : '#bfe0f7')}</button>`).join('')}</div>
    <div class="abs nota0">${t(P.nota)}</div>
    <button class="btn ver abs" style="right:3rem;bottom:2.8rem;font-size:3.4rem;padding:1.7rem 1rem 2.2rem;width:33rem;justify-content:center" data-a="entrar" ${P.cerrado ? 'disabled' : ''}>${P.boton || M.b}</button>
    <div class="abs" style="right:3rem;top:2.4rem;display:flex;gap:1.6rem">${(P.extra || []).map(([n], j) => `<button class="btn chico oro" data-a="extra:${j}">${n}</button>`).join('')}<button class="btn chico" data-a="volver">Volver a la aldea</button></div>`, {
    quieta, clase: 'modo', estilo: `--c:${c[0]};--d:${c[1]};--l:${c[2]}`,
    acciones: {
      paso: (j) => re({ k: +j }), ver: (q) => re({ id: q }), hechizo: verHechizo,
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: P.mods[q], tiene: true })),
      entrar: () => P.entrar(id)(), extra: (j) => P.extra[j][1](), volver: () => { scene.modoSel = null; scene.navegar('plaza'); },
    },
  });
}
