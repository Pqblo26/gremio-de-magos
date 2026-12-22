// Fundar el gremio: nombre a la izquierda, tu fundador en grande y su ficha a la derecha.
import { pintar, viva, retrato, t, nombre, atributos, hechizos, verHechizo, conVentana, ico } from './capa.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { abrirFicha } from '../core/ficha.js';

const DICHO = {
  frieren_inicio: 'Mil años de magia, aunque aún no se acuerda de toda.',
  fern_inicio: 'Aprendiz aplicada: dispara antes de que el rival se dé cuenta.',
  stark_inicio: 'Dice que tiembla de miedo, pero nadie aguanta los golpes como él.',
};
const LLEGAN = [['carruaje', 'Tres carruajes de bienvenida', 'Traen a nueve aventureros para tu primer equipo.'], ['corona', 'Una liga de 16 gremios', 'Treinta jornadas para subir hasta lo más alto.'], ['plaza', 'Una aldea en ruinas', 'Con cada victoria crece, hasta ser la capital.']];

/** ids: fundadores; nombres: propuestas para el dado; fundar(id) crea la partida con scene.nombre. */
export function mostrarFundar(scene, ids, nombres, { quieta = false } = {}) {
  scene.nombre ??= nombres[0];
  const id = ids.includes(scene.fundador) ? scene.fundador : ids[0], c = DATA.personajes[id];
  if (!quieta) fondo(scene, 'pradera');
  const re = () => mostrarFundar(scene, ids, nombres, { quieta: true });
  const blason = () => scene.textures.getBase64(escudo(scene, scene.nombre || nombres[0], COLOR_PROPIO, { propio: true }));
  const ui = pintar(scene, `<div class="abs diag" style="background:var(--c)"></div><div class="abs diag" style="background:var(--d);width:49rem"></div>
    <div class="abs" style="left:4rem;top:2.6rem;width:46rem;color:#fff"><b class="tit" style="font-size:5.5rem;line-height:1;display:block">Nuevo gremio</b><p style="font-size:1.9rem;margin-top:.8rem;max-width:40rem;line-height:1.25">Los demonios arrasaron tu aldea. Funda un gremio, reconstrúyela y compite en la Liga de la Asociación.</p></div>
    <div class="abs panel nombre0" style="left:4rem;top:18rem;width:40rem"><span class="px" id="blason" style="background-image:url(${blason()})"></span><span><label for="nombre">Nombre del gremio</label><input id="nombre" class="t" maxlength="24" autocomplete="off" spellcheck="false" value="${t(scene.nombre)}"><button class="btn chico" data-a="otro">Proponer otro</button></span></div>
    <div class="abs ruta" style="left:4rem;top:36rem">${LLEGAN.map(([i, n, d], j) => `<div style="--w:${36 - j * 1.6}rem">${ico(i, 4.4)}<span class="tx"><b class="t">${n}</b><small>${d}</small></span></div>`).join('')}</div>
    <div class="abs heroe"><div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:end">${viva(id, 64, 'position:relative')}</div></div>
    <div class="abs panel ficha0" style="right:3rem;top:9.6rem;width:33rem"><b class="abs t med">${mediaCon(id, 0)}</b><b class="t" style="font-size:4.4rem;display:block">${t(c.nombre)}</b><small>${t(DICHO[id] || c.variante)}</small><div class="nvl"><b class="t">${ROL[c.rol]}</b></div>${atributos(id, {})}<b class="t" style="font-size:2.1rem;display:block;margin:1.3rem 0 .7rem">Hechizos</b>${hechizos(id)}<p id="hzd" class="sub">Pulsa un hechizo para ver qué hace.</p></div>
    <div class="abs filas0" style="bottom:2.6rem">${ids.map((q) => `<button data-a="ver:${q}" data-ficha="${q}" class="${q === id ? 'si' : ''}" aria-label="${t(nombre(q))}">${retrato(scene, q, 7, q === id ? '#ffe28a' : '#bfe0f7')}</button>`).join('')}</div>
    <div class="abs nota0">Elige con quién fundas el gremio.</div>
    <button class="btn ver abs" style="right:3rem;bottom:2.8rem;font-size:3.4rem;padding:1.7rem 1rem 2.2rem;width:33rem;justify-content:center" data-a="fundar">Fundar con ${t(c.nombre)}</button>
    <button class="btn chico abs" style="right:3rem;top:2.4rem" data-a="volver">Volver</button>`, {
    quieta, clase: 'modo', estilo: '--c:#3b8fe0;--d:#2563b0;--l:#ffe28a',
    acciones: {
      ver: (q) => { scene.fundador = q; re(); }, hechizo: verHechizo, volver: () => scene.scene.start('Title'),
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { tiene: true })),
      otro: () => { scene.nombre = nombres[(nombres.indexOf(scene.nombre) + 1) % nombres.length]; re(); },
      fundar: () => { scene.nombre = scene.nombre.trim() || nombres[0]; scene.fundar(id); },
    },
  });
  ui.querySelector('#nombre').addEventListener('input', (ev) => { scene.nombre = ev.target.value; ui.querySelector('#blason').style.backgroundImage = `url(${blason()})`; });
}
