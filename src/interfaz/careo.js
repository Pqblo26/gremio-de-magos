// Piezas de los modos: dos grupos cara a cara a toda pantalla, gente que se ofrece de pie, premios que flotan
// sobre un círculo, el camino de rombos y los accesos en hexágono.
import { ico, t, nombre, letra } from './capa.js';
import { persona, circulo, constela, pentagono, runas, auraDe, LUZ } from './magia.js';
import { DATA } from '../core/data.js';
import { ROL, mediaCon } from '../core/tarjeta.js';

/** Reparte a los titulares como en la batalla: cada hueco toma al primero de su rol o, si no hay, al siguiente. */
export function repartir(titulares, formacion) {
  const libres = [...titulares], justo = titulares.length === 5;
  const huecos = DATA.formaciones[formacion].map((s) => { const k = libres.findIndex((id) => DATA.personajes[id].rol === s.rol); return k < 0 ? (justo ? libres.shift() : null) : libres.splice(k, 1)[0]; });
  return huecos.map((id) => id || libres.shift() || null);
}
/** Un grupo entero en su formación. der = a la derecha y mirando a la izquierda. */
export function hueste(ids, f, { der = false, a = 'ficha:', cl = 'muda12', rot = () => '', s = 13.5 } = {}) {
  const F = DATA.formaciones[f], xs = F.map((p) => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs);
  return repartir(ids, f).map((q, i) => { const p = F[i], x = 5 + (p.x - x0) / (x1 - x0) * 27 - (p.y - .5) * 8, X = der ? 100 - x : x, y = 30 + p.y * 68; return q ? persona(q, { x: X, y, s: s + p.y * 7, c: LUZ[p.rol], gira: der, a: `${a}${q}`, cl, sub: rot(q, p) }) : `<i class="falta13" style="left:${X}%;top:${y}%;--c:${LUZ[p.rol]}">${circulo(11, { c: LUZ[p.rol], suelo: true })}</i>`; }).join('');
}
/** Nombre, línea de datos y media enorme de un bando. antes = lo que va pegado al borde (escudo, flechas…). */
export const bando = (nom, linea, media, { der = false, antes = '', cl = '' } = {}) => `<div class="abs bando12 ${der ? 'der' : ''} ${cl}">${antes}<div><b class="nomb12" style="font-size:${Math.min(4, 4 * 17 / nom.length).toFixed(2)}rem">${t(nom)}</b><span class="luz12">${linea}</span></div><u class="t">${media}</u></div>`;
/** El duelo entero: tajo de luz, los dos grupos y el VS. */
export const careo = (izq, der, { cl = '' } = {}) => `<div class="abs tajo12"><i></i></div><div class="abs lid12 ${cl}">${izq}${der}</div><b class="abs vs12">VS</b>`;

/** Las formaciones como constelaciones que se pulsan. */
export const formas = (elegida, extra = '') => `<div class="abs formas13">${Object.keys(DATA.formaciones).map((f) => `<button class="${f === elegida ? 'si' : ''}" data-a="forma:${f}" title="Formación ${f}">${constela(f)}</button>`).join('')}${extra}</div>`;

/** Gente que se ofrece, de pie y en grande. lista: [{ id, sub, nota, pie, a }] */
export const eleccion = (lista, { cl = '', s = 27 } = {}) => `<div class="abs fila12b elige13 ${cl}">${lista.map(({ id, sub = '', nota = '', pie = '', a = `ficha:${id}`, si }) => `<div class="viaj12 visto12 ${si ? 'si' : ''}" style="--c:${auraDe(id)}"><div class="sitio12">${persona(id, { x: 50, y: 100, s, a, cl: si ? 'si' : '' })}</div>
  <div class="dice12"><b class="nomb12" style="font-size:${letra(id, 3.2, 13)}rem">${t(nombre(id))}</b><span class="luz12">${sub || `<b style="color:${LUZ[DATA.personajes[id].rol]}">${ROL[DATA.personajes[id].rol]}</b>`}</span>${nota ? `<p class="luz12">${nota}</p>` : ''}<div>${pie}</div></div></div>`).join('')}</div>`;

/** Cosas que se eligen: un icono enorme flotando sobre su círculo. lista: [{ icono, nombre, texto, pie, c, cl }] */
export const ofrendas = (lista, { cl = '' } = {}) => `<div class="abs ofrendas13 ${cl}">${lista.map((o) => `<div class="${o.cl || ''}" style="--c:${o.c || '#ffe08a'}"><span>${circulo(25, { c: o.c || '#ffe08a', suelo: true })}${ico(o.icono, o.s || 17)}</span><b class="nomb12">${t(o.nombre)}</b><p class="luz12">${o.texto || ''}</p>${o.pie || ''}</div>`).join('')}</div>`;

/** Camino de rombos. tramos: [{ nombre, puntos: ['si' | 'yo' | '' (+ ' jefe')] , cl }] */
export const senda = (tramos, cl = '') => `<div class="abs senda13 ${cl}">${tramos.map((q) => `<span class="${q.cl || ''}">${q.nombre ? `<small>${t(q.nombre)}</small>` : ''}<u>${q.puntos.map((x) => `<i class="${x}"></i>`).join('')}</u></span>`).join('')}</div>`;

/** Accesos en hexágono, uno debajo de otro. lista: [{ a, icono, nombre, nota, cl, no }] */
export const accesos = (lista, cl = '') => `<nav class="abs accesos13 ${cl}">${lista.filter(Boolean).map((b) => `<button data-a="${b.a}" class="${b.cl || ''}" ${b.no ? 'disabled' : ''}><i class="hexa12">${ico(b.icono, 3.8)}</i><span><b class="t">${t(b.nombre)}</b>${b.nota ? `<small>${t(b.nota)}</small>` : ''}</span></button>`).join('')}</nav>`;

/** Quién es: nombre, media, papel, una frase, el pentágono y sus runas. Columna de la derecha. */
export const quien = (id, m = {}, { frase = '', abajo = '' } = {}) => { const c = DATA.personajes[id]; return `<div class="abs quien12c quien13c"><b class="nomb12" style="font-size:${letra(id, 4.6, 13)}rem">${t(nombre(id))}</b><span class="luz12"><b style="color:var(--oro)">${mediaCon(id, m.nivel || 0, m.extra)}</b> · <b style="color:${LUZ[c.rol]}">${ROL[c.rol]}</b>${m.nivel ? ` · nivel ${m.nivel}` : ''}</span>${frase ? `<p class="luz12">${t(frase)}</p>` : ''}
  <div class="pen12">${pentagono(id, m, 17, auraDe(id))}</div>${runas(id, m)}${abajo}</div>`; };
