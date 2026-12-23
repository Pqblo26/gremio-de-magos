// Marco común de las secciones del gremio: barra de arriba y menú de la izquierda.
import { pintar, ico, t } from './capa.js';
import { disponible } from '../core/descubrimiento.js';
import { cristales } from '../core/cristales.js';
import { candidatos } from '../core/busqueda.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { volverAldea } from '../core/salida.js';
import { rueda, colaSuave } from './magia.js';

/** Secciones del gremio y sus pestañas. Lo usan este marco y el menú de las pantallas de Phaser. */
export const GRUPOS = [
  ['Sede', { sede: 'Resumen', agenda: 'Agenda', blason: 'Escudo', estrategia: 'Estrategia', ordenes: 'Órdenes automáticas' }],
  ['Equipo', { alineacion: 'Alineación', progreso: 'Mejorar', equipos: 'Mis equipos', vinculos: 'Vínculos', despensa: 'Despensa', escuela: 'Trayectorias' }],
  ['Liga', { liga: 'Clasificación', calendario: 'Calendario', copa: 'Copa', lideres: 'Líderes', temporada: 'Temporada' }],
  ['Edificios', { aldea: 'Edificios', obras: 'Obras públicas', encargos: 'Encargos' }],
  ['Viajeros', { carruaje: 'Carruaje', busqueda: 'Buscar viajeros', banners: 'Banners' }],
  ['Colección', { coleccion: 'Colección' }],
];
export const avisosMenu = (e) => [
  (e.oferta || (e.carruajes.listos && candidatos(e).length)) && (e.oferta ? 'Viajeros esperando' : 'Carruaje listo'),
  e.regresoReciente && 'Encargo de vuelta', e.obraReciente && 'Obra terminada', e.busqueda?.restantes === 0 && 'Viajero en la posada',
].filter(Boolean);

/** Botones con icono para saltar a cualquier sección desde las pantallas que no llevan el menú de la izquierda. */
export const atajos = (e, tab) => `<nav class="atajos0"><button data-a="ir:plaza" aria-label="Aldea">${ico('posada', 3.6)}<i>Aldea</i></button>${GRUPOS.filter(([, p]) => disponible(e, Object.keys(p)[0])).map(([n, p]) => `<button data-a="ir:${Object.keys(p)[0]}" class="${tab in p ? 'si' : ''}" aria-label="${n}">${ico(Object.keys(p)[0], 3.6)}<i>${n}</i></button>`).join('')}</nav>`;

/** Bolsa con el oro y los cristales de maná. cuales: 'oro', 'cristal' o los dos. */
export const bolsa = (e, cuales = 'oro cristal') => `<span class="bolsa8">${[['oro', 'moneda', 'Oro', () => e.oro], ['cristal', 'gema', 'Cristales de maná', cristales]].filter(([k]) => cuales.includes(k)).map(([k, f, n, v]) => `<span class="${k}8" title="${n}" aria-label="${n}"><i class="px" style="background-image:url(assets/${f}.png)"></i><b>${v().toLocaleString('es-ES')}</b></span>`).join('')}</span>`;

/** Escudo de un gremio como imagen. i = 0 es el tuyo. */
export function urlEscudo(scene, i) {
  const e = scene.e, g = e.gremios[i - 1];
  return scene.textures.getBase64(g ? escudo(scene, g.nombre, g.color, {}) : escudo(scene, e.nombre, e.blason?.color || COLOR_PROPIO, { propio: true, ...e.blason }));
}
export const blason = (scene, i, s) => `<span class="px bla0" style="width:${s}rem;height:${s * 9 / 8}rem;background-image:url(${urlEscudo(scene, i)})"></span>`;

/** Avisos por grupo de la rueda. */
const avisosRueda = (e) => ({
  Viajeros: e.oferta ? 'Viajeros esperando' : e.carruajes.listos && candidatos(e).length ? 'Carruaje listo' : e.busqueda?.restantes === 0 ? 'Viajero en la posada' : '',
  Edificios: e.regresoReciente ? 'Encargo de vuelta' : e.obraReciente ? 'Obra terminada' : '',
});

/**
 * Pinta una sección: la rueda a la izquierda, las pestañas arriba (la elegida es el título), los datos sueltos
 * debajo y el contenido. libre = el contenido se coloca solo, sin el hueco de siempre.
 */
export function pintarSeccion(scene, titulo, chips, html, { acciones = {}, clase = '', quieta = false, libre = false, vela = '', bolsas = 'oro cristal' } = {}) {
  const e = scene.e, tab = scene.tab, g = GRUPOS.find(([, p]) => tab in p)?.[1] || {}, sub = Object.keys(g).filter((k) => k === tab || disponible(e, k));
  const ui = pintar(scene, `<div class="abs vela12 ${vela}"></div>
    ${libre ? html : `<div class="abs seccion0">${html}</div>`}
    <div class="abs tab12">${sub.map((k) => `<button data-a="ir:${k}" class="${k === tab ? 'si' : ''}">${k === tab ? titulo : g[k]}</button>`).join('') || `<button class="si" data-a="ir:${tab}">${titulo}</button>`}</div>
    <div class="abs dato12 luz12">${chips.filter(Boolean).map((c) => `<span>${c}</span>`).join('')}</div>
    <div class="abs bolsa12">${bolsas ? bolsa(e, bolsas) : ''}</div>
    ${rueda(e, tab, GRUPOS, avisosRueda(e))}
    ${scene.aviso ? `<div class="abs panel toast" data-a="cerrar-toast">${t(scene.aviso)}</div>` : ''}`, {
    quieta, clase: `seccion ${clase}`,
    acciones: { ir: (k) => scene.navegar(k), 'cerrar-toast': (_, b) => { scene.aviso = null; b.remove(); }, ...acciones },
  });
  colaSuave(ui);
  return ui;
}

/** Pantalla de dentro de un modo: título arriba y el resto libre. libre = el contenido se coloca solo. */
export function pintarModo(scene, titulo, chips, html, { acciones = {}, clase = '', quieta = false, libre = false, vela = '' } = {}) {
  const ui = pintar(scene, `<div class="abs vela12 ${vela}"></div>
    ${libre ? html : `<div class="abs dentro3">${html}</div>`}
    <b class="abs titulo13 t">${titulo}</b>
    <div class="abs dato12 dato13 luz12">${chips.filter(Boolean).map((c) => `<span>${c}</span>`).join('')}</div>
    <button class="abs btn chico sale13" data-a="salir">A la aldea</button>
    ${scene.aviso ? `<div class="abs panel toast" data-a="cerrar-toast">${t(scene.aviso)}</div>` : ''}`, {
    quieta, clase: `seccion modo13 ${clase}`,
    acciones: { salir: () => volverAldea(scene), 'cerrar-toast': (_, b) => { scene.aviso = null; b.remove(); }, ...acciones },
  });
  colaSuave(ui);
  return ui;
}
