// Edificios: la aldea pintada a toda pantalla, con el rótulo de cada edificio en su solar, y la lista de mejoras.
import { pintar, ico, t, barrah } from './capa.js';
import { fondo } from '../core/fondos.js';
import { alCambiarVista } from '../core/pantalla.js';
import { pintarAldea, SOLAR, VALLE } from '../core/dibujoAldea.js';
import { EDIFICIOS, FASES, nivel, nivelMaximo, costeMejora, puedeMejorar, comprobarFase, faltaParaFase, efecto, sumaNiveles } from '../core/aldea.js';
import { disponible } from '../core/descubrimiento.js';
import { cristales } from '../core/cristales.js';
import { sfx } from '../core/sonido.js';

const num = (n) => n.toLocaleString('es-ES');
export function mostrarEdificios(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, a = e.aldea, abiertos = EDIFICIOS.filter((b) => disponible(e, b.id)), max = nivelMaximo(a), falta = faltaParaFase(a), sig = FASES[a.fase + 1];
  if (!quieta) fondo(scene, 'valle');
  const filas = abiertos.map((b) => {
    const n = nivel(a, b.id), tope = n >= max;
    return `<div data-e="${b.id}" class="${n ? '' : 'ruina'}">${ico(b.id, 4)}<span><b class="t">${b.nombre}</b><small>${t(n ? efecto(b.id, n) : b.desc)}</small>${tope || !n ? '' : `<small class="mas">Después: ${t(efecto(b.id, n + 1))}</small>`}</span>
      <span class="obr0">${n ? `<i>${'★'.repeat(n)}${'☆'.repeat(Math.max(0, max - n))}</i>` : ''}<button class="btn chico ${tope ? '' : 'ver'}" data-a="mejorar:${b.id}" ${puedeMejorar(a, b.id, e.oro) ? '' : 'disabled'}>${tope ? (n >= 6 ? 'Al máximo' : 'Sube de fase') : `<span>${n ? 'Mejorar' : 'Construir'}</span><em>${ico('oro', 2)}${costeMejora(a, b.id)}</em>`}</button></span></div>`;
  }).join('');
  const meta = (n, tiene, pide) => `<div><small>${n}: ${num(tiene)} de ${num(pide)}</small>${barrah(tiene / pide * 100)}</div>`;
  const ui = pintar(scene, `<div class="chips"><b class="tit" style="font-size:4.4rem">${FASES[a.fase].nombre}</b><span class="chip">${ico('habitantes', 2.8)}${num(a.habitantes)}</span>
      <span class="barraeq" style="align-items:center">${disponible(e, 'obras') ? `<button class="btn chico" data-a="ir:obras">Obras públicas</button>` : ''}${disponible(e, 'encargos') ? '<button class="btn chico" data-a="ir:encargos">Encargos</button>' : ''}<span class="chip">${ico('oro', 2.8)}${num(e.oro)}</span><span class="chip">${ico('cristal', 2.8)}${num(cristales())}</span><button class="btn chico" data-a="ir:plaza">Volver a la aldea</button></span></div>
    <div class="abs panel fase0">${falta ? `<b class="t">Para ser ${sig.nombre}</b>${meta('Habitantes', a.habitantes, sig.habitantes)}${meta('Niveles de edificios', sumaNiveles(a), sig.niveles)}` : '<b class="t">Ya es la capital del reino</b>'}${a.construccion ? `<small>Obra en curso: quedan ${a.construccion.restantes} ${a.construccion.restantes === 1 ? 'jornada' : 'jornadas'}</small>` : ''}</div>
    <div id="solares">${abiertos.map((b) => `<button class="lug" data-a="mirar:${b.id}" data-s="${b.id}"><span>${b.nombre.split(' ')[0]}</span></button>`).join('')}</div>
    <div class="abs panel edif0">${filas}</div>
    ${scene.aviso ? `<div class="abs panel toast" style="left:35rem;right:auto;bottom:2.8rem;top:auto" data-a="cerrar-toast">${t(scene.aviso)}</div>` : ''}`, {
    quieta, clase: 'edificios',
    acciones: {
      ir: (k) => scene.navegar(k), 'cerrar-toast': (_, b) => { scene.aviso = null; b.remove(); },
      mirar: (id) => ui.querySelectorAll('.edif0>div').forEach((d) => d.classList.toggle('si', d.dataset.e === id)),
      mejorar: (id) => {
        if (!puedeMejorar(a, id, e.oro)) return;
        const b = EDIFICIOS.find((x) => x.id === id);
        e.oro -= costeMejora(a, id);
        a.edificios[id]++;
        const nueva = comprobarFase(a);
        sfx(nueva ? 'victoria' : 'construir');
        scene.aviso = nueva ? `¡${b.nombre} al nivel ${a.edificios[id]}! Tu aldea ya es ${nueva === 'Pueblo' ? 'un' : 'una'} ${nueva}.` : `${b.nombre}: ahora ${efecto(id, a.edificios[id]).toLowerCase()}.`;
        guardar(e); scene.mostrar({ quieta: true });
      },
    },
  });
  // La aldea la pinta Phaser debajo: se coloca para que los solares queden a la izquierda de la lista.
  const dibujo = scene.add2(pintarAldea(scene, a, {}));
  alCambiarVista(dibujo, (v) => {
    const s = Math.max(v.h / VALLE.h, v.w * 1.165 / VALLE.w), x = v.x0 - v.w * .165, y = v.y1 - VALLE.h * s;
    dibujo.setPosition(x, y).setScale(s);
    ui.querySelectorAll('[data-s]').forEach((r) => { const [sx, sy] = SOLAR[r.dataset.s]; r.style.left = `min(${(x + sx * s - v.x0) / v.w * 100}%, 100% - 44rem)`; r.style.top = `${(y + (sy - 58) * s - v.y0) / v.h * 100}%`; });
  });
}
