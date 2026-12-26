// Mejorar: un santuario con el personaje en su círculo. Aquí se gasta lo que traen los demás modos. Nivel (experiencia del Viaje), hechizos
// (pergaminos del Examen) y reliquia (guardianes de la Torre) del personaje elegido abajo.
import { viva, retrato, ico, t, nombre, letra } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fila, runa, pentagono, circulo, pasear, auraDe } from './magia.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';
import { tecnicas, reserva } from '../core/recompensasExamen.js';
import { bolsa, tope, nivelDe, costeNivel, expDe, puedeSubir, subirNivel, recuperarExp, reliquiasDe, portador, equipar, modDe, aprender, cambiarHechizo, conoce } from '../core/progreso.js';

const HAB = (h) => DATA.habilidades[h];

export function mostrarProgreso(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, S = (scene.pr ??= {}), id = e.plantel.includes(S.id) ? S.id : e.titulares[0] || e.plantel[0];
  if (S.id !== id) Object.assign(S, { id, hueco: null, leer: false });
  const b = bolsa(e), m = modDe(e, id), n = nivelDe(e, id), T = tope(e), med = (q) => { const x = modDe(e, q); return mediaCon(q, x.nivel, x.extra); };
  if (!quieta) fondo(scene, 'santuario', { ancla: 1 });
  const re = (v = {}) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; pasear(() => mostrarProgreso(scene, guardar, { quieta: true })); const c = document.querySelector('.cinta0'); if (c) c.scrollLeft = x || 0; };
  const hecho = (ok, v) => { if (!ok) return; guardar(e); sfx('magia'); re(v); const h = document.querySelector('.altar12'); h?.classList.add('sube12'); };
  const c = auraDe(id), cuesta = costeNivel(n), alTope = n >= T, max = DATA.progreso.topeMaximo;

  // Los niveles, un arco de luces sobre su cabeza: encendidas las que tiene, apagadas las que puede y con niebla las de otras temporadas
  const arco = Array.from({ length: max }, (_, i) => { const a = (-150 + 120 * (max > 1 ? i / (max - 1) : .5)) * Math.PI / 180; return `<i class="${i < n ? 'si' : i < T ? '' : 'no'}" style="left:${(50 + Math.cos(a) * 50).toFixed(1)}%;top:${(50 + Math.sin(a) * 50).toFixed(1)}%"></i>`; }).join('');

  // Hechizos: los activos, los que ya conoce y el pergamino abierto
  const activos = tecnicas(e, id), otros = reserva(e, id), firma = DATA.personajes[id].firma;
  let hz, tit, sub = '';
  if (S.leer && b.pergaminos.length) {
    tit = 'Pergamino'; sub = 'Aprende uno. Los otros dos se pierden.';
    hz = b.pergaminos[0].map((h) => runa(h, `aprender:${h}`, { s: 7 }).replace('<button', `<button ${conoce(e, id, h) ? 'disabled title="Ya lo conoce"' : ''}`)).join('') + '<button class="btn chico" data-a="leer">Dejarlo para luego</button>';
  } else if (S.hueco != null && otros.length) {
    tit = `Cambiar ${t(HAB(activos[S.hueco]).nombre)}`; sub = 'Elige cuál ocupa su sitio.';
    hz = otros.map((h) => runa(h, `poner:${h}`)).join('') + `<button class="btn chico" data-a="hueco:${S.hueco}">Cancelar</button>`;
  } else {
    tit = 'Hechizos'; if (otros.length) sub = `Sabe ${otros.length === 1 ? 'otro' : `otros ${otros.length}`}. Pulsa el que quieras cambiar.`;
    hz = activos.map((h, i) => runa(h, `hueco:${i}`, { quieto: !otros.length }).replace('<button', otros.length ? '<button title="Cambiar"' : '<button disabled')).join('') + (firma ? runa(firma, 'nada', { firma: true, quieto: true }) : '');
  }
  const rel = reliquiasDe(e), lleva = e.mods[id]?.reliquia, puesta = rel.find((r) => r.id === lleva);
  const reli = `<div class="abs reli12"><b class="t luz12">Reliquia</b><div>${rel.map((r) => { const q = portador(e, r.id); return `<button data-a="reliquia:${r.id}" class="${r.id === lleva ? 'si' : ''}" title="${t(r.nombre)}: ${t(r.texto)}"><i class="hexa12">${ico(r.icono, 3.6)}</i>${q && q !== id ? retrato(scene, q, 2.8, '#2b2560') : ''}</button>`; }).join('') || '<i class="hexa12 hueco12"></i>'}<span class="luz12">${puesta ? `<b>${t(puesta.nombre)}</b> ${t(puesta.texto)}` : rel.length ? 'Pulsa una para llevarla.' : 'Los guardianes de la Torre las custodian.'}</span></div></div>`;

  const orden = [...e.titulares, ...e.plantel.filter((q) => !e.titulares.includes(q)).sort((x, y) => med(y) - med(x))];
  pintarSeccion(scene, 'Mejorar', [`<span title="Experiencia">${ico('habitantes', 2.8)}${b.exp} de experiencia</span>`, `<span title="Pergaminos de hechizo">${ico('grimorio', 2.8)}${b.pergaminos.length}</span>`, `<span title="Reliquias">${ico('corona', 2.8)}${rel.length} de ${DATA.progreso.reliquias.ids.length}</span>`], `
    <div class="abs altar12" style="--c:${c}">${circulo(46, { n: 8, c, v: 90, cl: 'detras12' })}<div class="arco12">${arco}</div>${viva(id, 40, '')}</div>
    <div class="abs nivel12">
      <b class="nomb12" style="font-size:${letra(id, 5, 15)}rem">${t(nombre(id))}</b>
      <div class="fuerza12">${pentagono(id, m, 23, c)}<b class="abs num12 t" title="Nivel">${n}</b></div>
      <span class="luz12 dato">${alTope ? (T >= max ? 'Nivel máximo' : 'El tope sube cada temporada') : `Media ${med(id)} <b style="color:#8bf08f">→ ${mediaCon(id, n + 1, m.extra)}</b>`}</span>
      <div class="ex12"><i style="width:${alTope ? 100 : Math.min(100, b.exp / cuesta * 100)}%"></i></div>
      <button class="btn oro" data-a="subir" ${puedeSubir(e, id) ? '' : 'disabled'}>${alTope ? 'En el tope' : `Nivel ${n + 1} <small>${ico('habitantes', 2.4)}${cuesta}</small>`}</button>
      ${n ? `<button class="lnk12 luz12" data-a="recuperar" title="Vuelve a nivel 0 y devuelve toda la experiencia">Recuperar ${expDe(n)} de experiencia</button>` : ''}</div>
    <div class="abs saber12"><div class="cab12"><b class="t luz12">${tit}</b>${b.pergaminos.length && !S.leer && S.hueco == null ? `<button class="btn chico azu" data-a="leer">Leer pergamino</button>` : ''}</div>${sub ? `<p class="luz12">${sub}</p>` : ''}<div class="runas12 rueda">${hz}</div></div>
    ${S.leer || S.hueco != null ? '' : reli}
    ${fila(orden, 'ver', med, { si: id, nota: (q) => (nivelDe(e, q) ? `<em class="t nv12">+${nivelDe(e, q)}</em>` : '') })}`, {
    quieta, clase: 'mejorar12', libre: true, vela: 'der12', bolsas: '',
    acciones: {
      ver: (q) => re({ id: q, hueco: null, leer: false }), nada: () => {},
      ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true }),
      subir: () => hecho(subirNivel(e, id)), recuperar: () => hecho(recuperarExp(e, id)),
      leer: () => re({ leer: !S.leer, hueco: null }), aprender: (h) => hecho(aprender(e, id, 0, h), { leer: false }),
      hueco: (i) => re({ hueco: S.hueco === +i ? null : +i }), poner: (h) => hecho(cambiarHechizo(e, id, S.hueco, h), { hueco: null }),
      reliquia: (r) => hecho(equipar(e, id, r === lleva ? null : r)),
    },
  });
}
