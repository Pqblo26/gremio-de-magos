// Fundar el gremio: el escudo y el nombre a la izquierda, tu fundador en grande y lo que sabe hacer a la derecha.
import { pintar, viva, t, ico } from './capa.js';
import { fila, circulo } from './magia.js';
import { quien } from './careo.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { abrirFicha } from './ventana.js';

const DICHO = {
  frieren_inicio: 'Mil años de magia, aunque aún no se acuerda de toda.',
  fern_inicio: 'Aprendiz aplicada: dispara antes de que el rival se dé cuenta.',
  stark_inicio: 'Dice que tiembla de miedo, pero nadie aguanta los golpes como él.',
};
const LLEGAN = [['carruaje', 'Tres carruajes', 'Con tus primeros nueve aventureros'], ['corona', 'Una liga', 'Dieciséis gremios y treinta jornadas'], ['plaza', 'Una aldea en ruinas', 'Crece con cada victoria']];

/** ids: fundadores; nombres: propuestas para el dado; fundar(id) crea la partida con scene.nombre. */
export function mostrarFundar(scene, ids, nombres, { quieta = false } = {}) {
  scene.nombre ??= nombres[0];
  const id = ids.includes(scene.fundador) ? scene.fundador : ids[0], c = DATA.personajes[id];
  if (!quieta) fondo(scene, 'pradera');
  const re = () => mostrarFundar(scene, ids, nombres, { quieta: true });
  const blason = () => scene.textures.getBase64(escudo(scene, scene.nombre || nombres[0], COLOR_PROPIO, { propio: true }));
  const ui = pintar(scene, `<div class="abs vela12 modo13v"></div>
    <b class="abs titulo13 t">Nuevo gremio</b><p class="abs dice13 luz12">Los demonios arrasaron tu aldea. Toca empezar de nuevo.</p>
    <div class="abs funda13"><span class="px" id="blason" style="background-image:url(${blason()})"></span><input id="nombre" aria-label="Nombre del gremio" class="t" maxlength="24" autocomplete="off" spellcheck="false" value="${t(scene.nombre)}"><button class="btn chico" data-a="otro">Proponer otro</button></div>
    <div class="abs llegan13">${LLEGAN.map(([i, n, d]) => `<div>${ico(i, 5)}<span><b class="t">${n}</b><small>${d}</small></span></div>`).join('')}</div>
    <div class="abs heroe13">${circulo(46, { n: 7, c: 'var(--l)', suelo: true })}${viva(id, 58, 'position:relative')}</div>
    ${quien(id, {}, { frase: DICHO[id] || c.variante })}
    ${fila(ids, 'ver', (q) => mediaCon(q, 0), { si: id })}
    <button class="abs btn ver jugar13" data-a="fundar">Fundar con ${t(c.nombre)}</button>
    <div class="abs salidas13"><button class="btn chico" data-a="volver">Volver</button></div>`, {
    quieta, clase: 'modo13 entrada13', estilo: '--c:#3b8fe0;--d:#2563b0;--l:#ffe28a',
    acciones: {
      ver: (q) => { scene.fundador = q; re(); }, runa: () => {}, volver: () => scene.scene.start('Title'),
      ficha: (q) => abrirFicha(scene, q, { tiene: true }),
      otro: () => { scene.nombre = nombres[(nombres.indexOf(scene.nombre) + 1) % nombres.length]; re(); },
      fundar: () => { scene.nombre = scene.nombre.trim() || nombres[0]; scene.fundar(id); },
    },
  });
  ui.querySelector('#nombre').addEventListener('input', (ev) => { scene.nombre = ev.target.value; ui.querySelector('#blason').style.backgroundImage = `url(${blason()})`; });
}
