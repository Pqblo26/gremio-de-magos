// Mercado: la cocina. Los platos están en el mostrador con su precio; se elige plato, quién se lo come y listo.
import { viva, ico, t, nombre, letra } from './capa.js';
import { fila, pentagono, pasear, auraDe } from './magia.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { nivel } from '../core/aldea.js';
import { modDe } from '../core/progreso.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

export function mostrarMercado(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, S = (scene.merc ??= {}), C = DATA.liga.comidas, c = C.find((x) => x.id === S.c) || C[0], med = (q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
  const orden = [...e.titulares, ...e.plantel.filter((q) => !e.titulares.includes(q)).sort((x, y) => med(y) - med(x))], id = e.plantel.includes(S.id) ? S.id : orden[0], m = modDe(e, id), precio = scene.precioComida(c), dto = nivel(e.aldea, 'iglesia');
  if (!quieta) fondo(scene, 'cocina', { ancla: 1 });
  const re = (v) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; pasear(() => mostrarMercado(scene, guardar, { quieta: true })); const z = document.querySelector('.cinta0'); if (z) z.scrollLeft = x || 0; };
  const luego = { ...m, extra: { ...m.extra, [c.stat]: (m.extra?.[c.stat] || 0) + c.valor } };
  const COSA = { vida: ['corazon', 'vida'], poder: ['baston', 'poder'], defensa: ['murallas', 'defensa'], velocidad: ['rayo', 'velocidad'], control: ['grimorio', 'control'] };
  pintarSeccion(scene, 'Mercado', [dto && `${ico('iglesia', 2.6)}Un ${8 * dto} % más barato gracias a la iglesia`], `
    <div class="abs come12" style="--c:${auraDe(id)}">${viva(id, 40, '')}<b class="nomb12" style="font-size:${letra(id, 4, 14)}rem">${t(nombre(id))}</b></div>
    <div class="abs platos12">${C.map((x) => { const p = scene.precioComida(x); return `<button data-a="comida:${x.id}" class="${x === c ? 'si' : ''}"><b class="t luz12">${t(x.nombre)}</b>${ico(x.id, 9)}<span class="mas12">+${x.valor}${ico(COSA[x.stat][0], 2.6)}</span><u class="t ${e.oro < p ? 'caro' : ''}">${ico('oro', 2.2)}${p}</u></button>`; }).join('')}</div>
    <div class="abs mejora12">${pentagono(id, luego, 21, auraDe(id)).replace(`data-k="${c.stat}"`, `data-k="${c.stat}" class="sube12b"`)}<button class="btn ver" data-a="comprar" ${e.oro >= precio ? '' : 'disabled'}>Comprar <small>${ico('oro', 2.6)}${precio}</small></button></div>
    ${fila(orden, 'ver', med, { si: id })}`, {
    quieta, clase: 'mercado12', libre: true,
    acciones: {
      comida: (k) => re({ c: k }), ver: (q) => re({ id: q }),
      ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true }),
      comprar: () => { if (e.oro < precio) return; scene.comprar(c, id); guardar(e); sfx('moneda'); scene.aviso = `${nombre(id)}: ${c.desc}.`; re({ id }); },
    },
  });
}
