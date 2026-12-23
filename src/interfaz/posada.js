// La Posada: llega el carruaje y los viajeros bajan y se plantan delante. Primero se ve su sombra; al acercarse,
// quiénes son. Aceptar es gratis; despedir da oro.
import { ico, t, nombre, letra } from './capa.js';
import { pintarSeccion } from './marco.js';
import { persona, pentagono, runas, auraDe, LUZ } from './magia.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { candidatos } from '../core/busqueda.js';
import { bannersActivos } from '../core/gacha.js';
import { disponible } from '../core/descubrimiento.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

export const PRECIO_DESPIDO = { bronce: 50, plata: 120, oro: 300, leyenda: 800 };
const RAR = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' };

export function mostrarPosada(scene, { quieta = false } = {}) {
  const e = scene.e, quedan = candidatos(e).length, listo = e.carruajes.listos > 0 && quedan > 0, llegan = scene.animCarruaje;
  scene.animCarruaje = false;
  if (!quieta) fondo(scene, 'posada', { ancla: 1 });
  const coche = scene.textures.getBase64('aldea_atlas', 'carruaje'), of = e.oferta || [], sel = of.includes(scene.verViajero) ? scene.verViajero : of[0];
  const viajero = (id, i) => { const c = DATA.personajes[id]; return `<div class="viaj12 ${llegan ? '' : 'visto12'} ${id === sel ? 'si' : ''}" data-i="${i}" style="--c:${auraDe(id)}">
      <div class="sitio12">${persona(id, { x: 50, y: 100, s: 27, a: `ver:${id}`, cl: id === sel ? 'si' : '' })}<b class="quien12b t">?</b></div>
      <div class="dice12"><b class="nomb12" style="font-size:${letra(id, 3, 13)}rem">${t(nombre(id))}</b><span class="luz12"><b style="color:var(--c)">${RAR[c.rareza]} ${mediaCon(id, 0, {})}</b> · <b style="color:${LUZ[c.rol]}">${ROL[c.rol]}</b></span>
      <div><button class="btn chico ver" data-a="aceptar:${id}">Aceptar</button><button class="btn chico" data-a="despedir:${id}" title="Se va y deja ${PRECIO_DESPIDO[c.rareza]} de oro">${ico('oro', 2.2)}${PRECIO_DESPIDO[c.rareza]}</button></div></div></div>`; };
  const cuerpo = of.length ? `<img class="px abs coche12b lejos" src="${coche}" alt=""><div class="abs fila12b">${of.map(viajero).join('')}</div>
      <div class="abs lee12 ${llegan ? 'oculto12' : ''}"><b class="nomb12" style="font-size:${letra(sel, 4.4, 13)}rem">${t(nombre(sel))}</b><div>${pentagono(sel, {}, 20, auraDe(sel))}</div>${runas(sel)}<button class="btn chico" data-a="ficha:${sel}">Ver ficha</button></div>`
    : `<img class="px abs coche12b ${listo ? 'listo' : ''}" src="${coche}" alt="">
      <div class="abs llega12"><b class="nomb12">${listo ? 'Ha llegado un carruaje' : quedan ? 'El carruaje está en camino' : 'No queda nadie por llegar'}</b><p class="luz12">${t(scene.textoCarruaje())}</p>
      ${quedan ? `<button class="btn ver jugar12" data-a="recibir" ${listo ? '' : 'disabled'}>Recibir el carruaje</button>` : ''}</div>
      <div class="abs otros12">${disponible(e, 'busqueda') ? `<button data-a="ir:busqueda">${ico('posada', 8)}<b class="t luz12">Buscar a alguien</b></button>` : ''}<button data-a="ir:banners">${ico('cristal', 8)}<b class="t luz12">Fuente de los deseos</b><small>${bannersActivos().length ? t(bannersActivos()[0].nombre) : 'Sin banner abierto'}</small></button></div>`;
  const ui = pintarSeccion(scene, 'Posada', [`${e.plantel.length} en el gremio`, quedan && candidatos(e).every((id) => DATA.personajes[id].rareza === 'leyenda') && `${ico('corona', 2.4)}Rastro de leyenda: ${e.carruajes.rastro || 0} de 6`], cuerpo, {
    quieta, clase: 'posada12', libre: true, vela: of.length ? 'der12' : '', bolsas: of.length ? '' : 'oro cristal',
    acciones: {
      recibir: () => scene.abrirCarruaje(), aceptar: (id) => scene.aceptarViajero(id), despedir: (id) => scene.despedirViajero(id),
      ver: (id, b) => { const c = b.closest('.viaj12'); if (!c.classList.contains('visto12')) return descubrir(+c.dataset.i); scene.verViajero = id; mostrarPosada(scene, { quieta: true }); },
      ficha: (q) => abrirFicha(scene, q, { tiene: false }), runa: () => {},
    },
  });
  function descubrir(i) {
    const x = ui.querySelector(`.viaj12[data-i="${i}"]`);
    if (!x || x.classList.contains('visto12')) return;
    x.classList.add('visto12', 'luce12');
    const r = DATA.personajes[of[i]].rareza;
    sfx(r === 'oro' || r === 'leyenda' ? 'firma' : r === 'plata' ? 'magia' : 'moneda');
    if (!ui.querySelector('.viaj12:not(.visto12)')) ui.querySelector('.lee12')?.classList.remove('oculto12');
  }
  if (llegan) of.forEach((_, i) => setTimeout(() => { if (ui.querySelector('.fila12b')) descubrir(i); }, 900 + i * 650));
}
