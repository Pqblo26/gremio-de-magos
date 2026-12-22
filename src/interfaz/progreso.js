// Mejorar: donde se gasta lo que traen los demás modos. Nivel (experiencia del Viaje), hechizos
// (pergaminos del Examen) y reliquia (guardianes de la Torre) del personaje elegido abajo.
import { pintar, viva, retrato, ico, t, nombre, atributos, conVentana, cromo, barrah, icoHechizo, letra } from './capa.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { disponible } from '../core/descubrimiento.js';
import { abrirFicha } from '../core/ficha.js';
import { sfx } from '../core/sonido.js';
import { tecnicas, reserva } from '../core/recompensasExamen.js';
import { bolsa, tope, nivelDe, costeNivel, expDe, puedeSubir, subirNivel, recuperarExp, reliquiasDe, portador, equipar, modDe, aprender, cambiarHechizo, conoce } from '../core/progreso.js';

const HAB = (h) => DATA.habilidades[h];

export function mostrarProgreso(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, S = (scene.pr ??= {}), id = e.plantel.includes(S.id) ? S.id : e.titulares[0] || e.plantel[0];
  if (S.id !== id) Object.assign(S, { id, hueco: null, leer: false });
  const b = bolsa(e), m = modDe(e, id), n = nivelDe(e, id), T = tope(e), med = (q) => { const x = modDe(e, q); return mediaCon(q, x.nivel, x.extra); };
  if (!quieta) fondo(scene, 'aula');
  const re = (v = {}) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; mostrarProgreso(scene, guardar, { quieta: true }); const c = document.querySelector('.cinta0'); if (c) c.scrollLeft = x || 0; };
  const hecho = (ok, v) => { if (!ok) return; guardar(e); sfx('magia'); re(v); };

  // Nivel
  const cuesta = costeNivel(n), alTope = n >= T;
  const nivel = `<div class="abs panel" style="left:2.6rem;top:9rem;width:35rem;height:44rem">
    <b class="t" style="font-size:2.6rem">Nivel ${n}</b> <small>tope de esta temporada: ${T}</small>
    <div style="margin:1rem 0 .5rem">${barrah(alTope ? 100 : b.exp / cuesta * 100)}</div>
    <small>${alTope ? (T >= DATA.progreso.topeMaximo ? 'Ha llegado al nivel máximo.' : 'El tope sube uno cada temporada.') : `Tienes ${b.exp} de experiencia y necesita ${cuesta}.`}</small>
    <div style="height:.8rem"></div>${atributos(id, m)}
    <button class="btn ver" style="width:100%;justify-content:center;margin-top:1.4rem;font-size:2.4rem" data-a="subir" ${puedeSubir(e, id) ? '' : 'disabled'}>${alTope ? 'En el tope' : `Subir a nivel ${n + 1} · ${cuesta}`}</button>
    ${alTope ? '' : `<p class="sub" style="margin-top:1.4rem">Media ${med(id)} → ${mediaCon(id, n + 1, m.extra)}. Un nivel da un 8 % de vida, poder y defensa.</p>`}
    <div class="abs" style="left:1.6rem;right:1.6rem;bottom:1.8rem;display:flex;gap:1.4rem"><button class="btn chico" data-a="recuperar" ${n ? '' : 'disabled'} title="Vuelve a nivel 0 y devuelve toda la experiencia">${n ? `Recuperar ${expDe(n)}` : 'Recuperar'}</button><button class="btn chico oro" data-a="ir:despensa" ${disponible(e, 'despensa') ? '' : 'disabled'}>Comidas</button></div></div>`;

  // Hechizos: los activos, los que ya conoce y el pergamino abierto
  const activos = tecnicas(e, id), otros = reserva(e, id), firma = DATA.personajes[id].firma;
  const fila = (h, a, x = '', dis = '') => `<button class="${x}" data-a="${a}" ${dis}>${ico(icoHechizo(h), 2.8)}<span><b class="t">${t(HAB(h).nombre)}</b><small title="${t(HAB(h).desc)}">${t(HAB(h).desc)}</small></span>${HAB(h).coste ? `<u class="t" title="Maná">${HAB(h).coste}</u>` : ''}</button>`;
  let hz;
  if (S.leer && b.pergaminos.length) {
    hz = `<b class="t" style="font-size:2.4rem">Pergamino de hechizo</b><p class="sub">Elige uno para ${t(nombre(id))}. Los otros dos se pierden.</p><div class="lista0">${b.pergaminos[0].map((h) => fila(h, `aprender:${h}`, 'promo', conoce(e, id, h) ? 'disabled' : '')).join('')}</div><button class="btn chico" data-a="leer">Dejarlo para luego</button>`;
  } else if (S.hueco != null && otros.length) {
    hz = `<b class="t" style="font-size:2.4rem">Cambiar ${t(HAB(activos[S.hueco]).nombre)}</b><p class="sub">Elige cuál ocupa su sitio. No se pierde ninguno.</p><div class="lista0 rueda">${otros.map((h) => fila(h, `poner:${h}`)).join('')}</div><button class="btn chico" data-a="hueco:${S.hueco}">Cancelar</button>`;
  } else {
    hz = `<div class="cab0"><b class="t" style="font-size:2.4rem">Hechizos</b>${b.pergaminos.length && otros.length ? '' : `<small>${otros.length ? 'Pulsa uno para cambiarlo' : b.pergaminos.length ? '' : 'El Examen da pergaminos'}</small>`}${b.pergaminos.length ? `<button class="btn chico azu" data-a="leer">Leer pergamino</button>` : ''}</div><div class="lista0">${activos.map((h, i) => fila(h, `hueco:${i}`, '', otros.length ? '' : 'disabled')).join('')}${firma ? fila(firma, 'nada', 'firma', 'disabled') : ''}</div>`;
  }
  // Reliquias
  const rel = reliquiasDe(e), lleva = e.mods[id]?.reliquia;
  const reli = `<b class="t" style="font-size:2.4rem">Reliquia</b> <small>una por personaje</small><div class="reli0">${rel.map((r) => { const q = portador(e, r.id); return `<button data-a="reliquia:${r.id}" class="${r.id === lleva ? 'si' : ''}">${ico(r.icono, 2.8)}<span><b class="t">${t(r.nombre)}</b><small>${t(r.texto)}</small></span>${q && q !== id ? retrato(scene, q, 2.8, '#bfe0f7') : ''}</button>`; }).join('') || '<small style="white-space:normal;grid-column:1/-1">Vence a un guardián de la Torre (cada cinco plantas) para conseguir la primera.</small>'}</div>`;

  const orden = [...e.titulares, ...e.plantel.filter((q) => !e.titulares.includes(q)).sort((x, y) => med(y) - med(x))];
  pintar(scene, `<div class="abs velo0"></div>
    <div class="chips"><b class="tit" style="font-size:4.6rem">Mejorar</b><span class="chip" title="Experiencia">${ico('habitantes', 2.8)}${b.exp} exp.</span><span class="chip" title="Pergaminos de hechizo">${ico('grimorio', 2.8)}${b.pergaminos.length}</span><span class="chip" title="Reliquias">${ico('corona', 2.8)}${rel.length}/${DATA.progreso.reliquias.ids.length}</span>
      <span class="barraeq"><button class="btn chico" data-a="ir:alineacion">Equipo</button><button class="btn chico" data-a="ir:plaza">Volver a la aldea</button></span></div>
    <div class="abs heroe" style="left:39rem;right:44rem;top:13rem;bottom:20rem"><div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:end">${viva(id, 40, 'position:relative')}</div></div>
    <b class="abs tit" style="left:39rem;right:44rem;top:9.4rem;font-size:${letra(id, 3.6, 20)}rem;text-align:center">${t(nombre(id))}</b>
    ${nivel}
    <div class="abs panel mejora0" style="right:2.6rem;top:9rem;width:40rem;height:44rem">${hz}${S.leer || S.hueco != null ? '' : reli}</div>
    <div class="abs reserva0"><div class="rol0"><b class="t" style="font-size:2.2rem">Tu gente</b></div><div class="cinta0">${orden.map((q) => `<span class="${q === id ? 'elegido' : ''}">${cromo(scene, q, med(q), 9, `data-a="ver:${q}"`)}${nivelDe(e, q) ? `<em class="t">Nv. ${nivelDe(e, q)}</em>` : ''}</span>`).join('')}</div></div>`, {
    quieta, clase: 'equipo progreso',
    acciones: {
      ir: (k) => scene.navegar(k), ver: (q) => re({ id: q, hueco: null, leer: false }),
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true })),
      subir: () => hecho(subirNivel(e, id)), recuperar: () => hecho(recuperarExp(e, id)),
      leer: () => re({ leer: !S.leer, hueco: null }), aprender: (h) => hecho(aprender(e, id, 0, h), { leer: false }),
      hueco: (i) => re({ hueco: S.hueco === +i ? null : +i }), poner: (h) => hecho(cambiarHechizo(e, id, S.hueco, h), { hueco: null }),
      reliquia: (r) => hecho(equipar(e, id, r === lleva ? null : r)),
    },
  });
}
