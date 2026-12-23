// La Posada: llega el carruaje y bajan hasta tres viajeros. Aceptar es gratis; despedir da oro.
import { ico, t, nombre, letra, encuadre, hechizos, verHechizo } from './capa.js';
import { pintarSeccion } from './marco.js';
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
  if (!quieta) fondo(scene, 'posada');
  const caja = (id, i) => {
    const c = DATA.personajes[id], es = DATA.escuelas.escuelas[c.escuela];
    return `<div class="tira viajero0 ${llegan ? '' : 'vista'}" data-i="${i}"><div class="giro"><button class="dorso" data-a="girar:${i}" style="--c:#4a6fc8;--d:#36529c;width:auto" aria-label="Descubrir viajero">${ico('carruaje', 12)}</button>
      <div class="frente r-${c.rareza}"><b class="t me">${mediaCon(id, 0, {})}</b><em class="t">${RAR[c.rareza]}</em><button class="ven" data-a="ficha:${id}" data-ficha="${id}">${encuadre(id)}</button>
        <div class="datos0"><b class="t" style="font-size:${letra(id, 3, 15)}rem">${t(nombre(id))}</b><small>${ROL[c.rol]} · ${es.nombre}</small>${hechizos(id).replaceAll('data-a="hechizo:', `data-a="hz:${i}:`)}<p class="hzt">Pulsa un hechizo para ver qué hace.</p>
        <div class="dos0"><button class="btn chico ver" data-a="aceptar:${id}">Aceptar</button><button class="btn chico" data-a="despedir:${id}">Despedir ${ico('oro', 2.2)}${PRECIO_DESPIDO[c.rareza]}</button></div></div></div></div></div>`;
  };
  const coche = scene.textures.getBase64('aldea_atlas', 'carruaje');
  const cuerpo = e.oferta ? `<div class="viajeros0">${e.oferta.map(caja).join('')}${e.oferta.length < 3 ? `<img class="px coche11" src="${coche}" alt="" style="grid-column:span ${3 - e.oferta.length}">` : ''}</div>`
    : `<img class="px coche0 ${listo ? 'listo' : ''}" src="${coche}" alt="">
      <div class="panel espera0"><b class="t">${listo ? 'Ha llegado un carruaje' : quedan ? 'El carruaje está en camino' : 'No queda nadie por llegar'}</b><p>${t(scene.textoCarruaje())}</p><p>${quedan ? 'Bajan hasta tres viajeros. Quedarse con ellos es gratis y despedirlos da oro.' : 'Guardaremos el carruaje para futuras incorporaciones.'}</p>
      <button class="btn ver" data-a="recibir" ${listo ? '' : 'disabled'}>Recibir el carruaje</button></div>
      <div class="otras0">${disponible(e, 'busqueda') ? `<button class="panel" data-a="ir:busqueda">${ico('posada', 4.4)}<span><b class="t">Buscar a alguien</b><small>Elige a quién quieres y espéralo</small></span></button>` : ''}<button class="panel" data-a="ir:banners">${ico('cristal', 4.4)}<span><b class="t">Fuente de los deseos</b><small>${bannersActivos().length ? `Banner de ${t(bannersActivos()[0].nombre)}` : 'Sin banner abierto'}</small></span></button></div>`;
  const ui = pintarSeccion(scene, 'Posada', [`${e.plantel.length} en el gremio`], cuerpo, {
    quieta, clase: 'posada',
    acciones: {
      recibir: () => scene.abrirCarruaje(), aceptar: (id) => scene.aceptarViajero(id), despedir: (id) => scene.despedirViajero(id), girar: (i) => girar(+i),
      ficha: (q) => abrirFicha(scene, q, { tiene: false }),
      hz: (arg, b) => { const [i, h] = arg.split(':'), caja0 = ui.querySelector(`.viajero0[data-i="${i}"]`), p = caja0.querySelector('.hzt'); p.id = 'hzd'; verHechizo(h, b); p.removeAttribute('id'); },
    },
  });
  function girar(i) {
    const x = ui.querySelector(`.viajero0[data-i="${i}"]`);
    if (!x || x.classList.contains('vista')) return;
    x.classList.add('vista');
    const r = DATA.personajes[e.oferta[i]].rareza;
    sfx(r === 'oro' || r === 'leyenda' ? 'firma' : r === 'plata' ? 'magia' : 'moneda');
  }
  if (llegan && e.oferta) e.oferta.forEach((_, i) => setTimeout(() => { if (ui.querySelector('.viajeros0')) girar(i); }, 700 + i * 600));
}
