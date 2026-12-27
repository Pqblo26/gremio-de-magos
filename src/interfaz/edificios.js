// Edificios: la aldea pintada a toda pantalla, con el rótulo de cada edificio en su solar; el elegido se ve a la derecha.
import { ico, t } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { alCambiarVista } from '../core/pantalla.js';
import { pintarAldea, SOLAR, VALLE } from '../core/dibujoAldea.js';
import { EDIFICIOS, FASES, nivel, nivelMaximo, costeMejora, puedeMejorar, comprobarFase, faltaParaFase, efecto, sumaNiveles } from '../core/aldea.js';
import { disponible } from '../core/descubrimiento.js';
import { sfx } from '../core/sonido.js';

const num = (n) => n.toLocaleString('es-ES');
export function mostrarEdificios(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, a = e.aldea, abiertos = EDIFICIOS.filter((b) => disponible(e, b.id)), max = nivelMaximo(a), falta = faltaParaFase(a), sig = FASES[a.fase + 1];
  if (!quieta) fondo(scene, 'valle');
  const elegido = abiertos.find((x) => x.id === scene.casa) || abiertos.find((x) => puedeMejorar(a, x.id, e.oro)) || abiertos[0], b = elegido, n = nivel(a, b.id), tope = n >= max;
  const meta = (i, titulo, tiene, pide) => `<div title="${titulo}: ${num(tiene)} de ${num(pide)}">${ico(i, 2.8)}<span><i style="width:${Math.min(100, tiene / pide * 100)}%"></i></span></div>`;
  const ui = pintarSeccion(scene, FASES[a.fase].nombre, [`${ico('habitantes', 2.8)}${num(a.habitantes)} habitantes`, a.construccion && `Obra en curso: quedan ${a.construccion.restantes} ${a.construccion.restantes === 1 ? 'jornada' : 'jornadas'}`], `
    <div id="solares">${abiertos.map((x) => `<button class="lug ${x === b ? 'foco' : ''} ${puedeMejorar(a, x.id, e.oro) ? 'sube12c' : ''}" data-a="mirar:${x.id}" data-s="${x.id}"><span>${x.nombre.split(' ')[0]}</span></button>`).join('')}</div>
    <div class="abs casa12"><b class="nomb12">${b.nombre}</b><div class="niv12">${Array.from({ length: Math.max(max, n) }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</div>
      ${ico(b.id, 14)}<p>${t(n ? efecto(b.id, n) : b.desc)}</p>${tope || !n ? '' : `<p class="mas">▲ ${t(efecto(b.id, n + 1))}</p>`}
      <button class="btn ${tope ? '' : 'ver'}" data-a="mejorar:${b.id}" ${puedeMejorar(a, b.id, e.oro) ? '' : 'disabled'}>${tope ? (n >= 6 ? 'Al máximo' : 'Sube de fase') : `${n ? 'Mejorar' : 'Construir'} <small>${ico('oro', 2.4)}${costeMejora(a, b.id)}</small>`}</button>
      <div class="fase12">${falta ? `<b class="t">Para ser ${sig.nombre}</b>${meta('habitantes', 'Habitantes', a.habitantes, sig.habitantes)}${meta('murallas', 'Niveles de edificios', sumaNiveles(a), sig.niveles)}` : '<b class="t">Ya es la capital del reino</b>'}</div></div>`, {
    quieta, clase: 'edificios', libre: true, vela: 'der12 clara12', bolsas: 'oro',
    acciones: {
      mirar: (id) => { scene.casa = id; scene.mostrar({ quieta: true }); },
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
    const s = Math.max(v.h / VALLE.h, v.w * 1.14 / VALLE.w), x = v.x0 - v.w * .14, y = v.y1 - VALLE.h * s;
    dibujo.setPosition(x, y).setScale(s);
    ui.querySelectorAll('[data-s]').forEach((r) => { const [sx, sy] = SOLAR[r.dataset.s]; r.style.left = `min(${(x + sx * s - v.x0) / v.w * 100}%, 100% - 44rem)`; r.style.top = `max(17rem, ${(y + (sy - 58) * s - v.y0) / v.h * 100}%)`; });
  });
}
