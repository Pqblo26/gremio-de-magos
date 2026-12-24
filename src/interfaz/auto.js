// Órdenes del Auto: una columna por personaje con su papel, a quién busca y si gasta la firma.
// Se usa en la sección «Órdenes» y en una ventana encima del combate.
import { ico, t, nombre, encuadre, encuadrar, letra } from './capa.js';
import { DATA } from '../core/data.js';
import { ROL } from '../core/tarjeta.js';
import { PAPELES, leerAuto, guardarAuto, borrarAuto, puedeApoyar } from '../core/auto.js';
import { ventana } from './ventana.js';
import { ultisEnteras, cambiarUltis } from './escena.js';

const SUAVE = { vanguardia: '#ff9f8a', media: '#ffd673', retaguardia: '#8fd6a0' };
/** Columnas de los personajes. ordenes: las antiguas por rol, que valen mientras no se elija otra cosa. */
export function columnasAuto(ids, { mods = {}, ordenes = {} } = {}) {
  const auto = leerAuto();
  return `<div class="auto0">${ids.map((id) => {
    const c = DATA.personajes[id], a = auto[id] || {}, apoya = puedeApoyar(id, mods[id]), p = PAPELES.find((x) => x.id === a.papel && (apoya || !x.apoyo)) || PAPELES[0];
    const o = DATA.ordenes.objetivos.find((x) => x.id === (a.objetivo || ordenes[c.rol])) || DATA.ordenes.objetivos[0];
    return `<div class="panel"><div class="cara8" style="--f:${SUAVE[c.rol]}">${encuadre(id)}<b class="t" style="font-size:${letra(id, 2.1, 12)}rem">${t(nombre(id))}</b></div>
      ${PAPELES.map((x) => `<button data-a="papel:${id}:${x.id}" class="${x === p ? 'si' : ''}" title="${x.apoyo && !apoya ? `${ROL[c.rol]} sin hechizos de apoyo` : x.ayuda}" ${x.apoyo && !apoya ? 'disabled' : ''}>${ico(x.icono, 2.6)}<b class="t">${x.nombre}</b></button>`).join('')}
      <button class="obj1" data-a="busca:${id}:${o.id}" title="${t(o.ayuda)}" ${p.id === 'cura' ? 'disabled' : ''}><small>Busca a</small><b class="t">${t(o.nombre)}</b></button>
      ${c.firma ? `<button class="obj1 ${a.firma === false ? 'no' : ''}" data-a="firma:${id}" title="${t(DATA.habilidades[c.firma].nombre)}"><small>Ulti</small><b class="t">${a.firma === false ? 'La guarda' : 'La usa'}</b></button>` : '<span class="obj1"><small>Ulti</small><b class="t">No tiene</b></span>'}</div>`;
  }).join('')}</div>`;
}
export function accionesAuto(ids, re) {
  return {
    papel: (x) => { const [id, papel] = x.split(':'); guardarAuto(id, { papel }); re(); },
    busca: (x) => { const [id, o] = x.split(':'), l = DATA.ordenes.objetivos; guardarAuto(id, { objetivo: l[(l.findIndex((k) => k.id === o) + 1) % l.length].id }); re(); },
    firma: (id) => { guardarAuto(id, { firma: leerAuto()[id]?.firma === false }); re(); },
    borrar: () => { borrarAuto(ids); re(); },
  };
}

const rotuloUltis = () => `Ultis: ${ultisEnteras() ? 'enteras' : 'cortas'}`;
export function abrirAuto(ids, opciones, alCerrar) {
  const { v } = ventana(`<div class="panel vauto0"><div class="cab8"><b class="t">Órdenes del Auto</b><button class="btn chico" data-a="ultis">${rotuloUltis()}</button><button class="btn chico" data-a="borrar">Restablecer</button><button class="btn chico ver" data-a="cerrar">Listo</button></div><div id="colauto">${columnasAuto(ids, opciones)}</div></div>`, {
    alCerrar, acciones: { ultis: (_, b) => { cambiarUltis(); b.textContent = rotuloUltis(); }, ...accionesAuto(ids, () => { const c = v.querySelector('#colauto'); c.innerHTML = columnasAuto(ids, opciones); encuadrar(c); }) },
  });
}
