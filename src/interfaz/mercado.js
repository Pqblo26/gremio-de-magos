// Mercado: comidas y pociones que suben una estadística para siempre. Se elige qué, quién y se compra.
import { viva, ico, t, nombre, letra, atributos, cromo, conVentana } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { nivel } from '../core/aldea.js';
import { modDe } from '../core/progreso.js';
import { abrirFicha } from '../core/ficha.js';
import { sfx } from '../core/sonido.js';

export function mostrarMercado(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, S = (scene.merc ??= {}), C = DATA.liga.comidas, c = C.find((x) => x.id === S.c) || C[0], med = (q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
  const orden = [...e.titulares, ...e.plantel.filter((q) => !e.titulares.includes(q)).sort((x, y) => med(y) - med(x))], id = e.plantel.includes(S.id) ? S.id : orden[0], m = modDe(e, id), precio = scene.precioComida(c), dto = nivel(e.aldea, 'iglesia');
  if (!quieta) fondo(scene, 'cocina');
  const re = (v) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; mostrarMercado(scene, guardar, { quieta: true }); const z = document.querySelector('.cinta0'); if (z) z.scrollLeft = x || 0; };
  const luego = { ...m, extra: { ...m.extra, [c.stat]: (m.extra?.[c.stat] || 0) + c.valor } };
  pintarSeccion(scene, 'Mercado', [dto && `Iglesia: −${8 * dto} %`], `
    <div class="panel comidas0">${C.map((x) => { const p = scene.precioComida(x); return `<button data-a="comida:${x.id}" class="${x === c ? 'si' : ''}">${ico(x.id, 4.4)}<span><b class="t">${t(x.nombre)}</b><small>${t(x.desc)}</small></span><u class="t ${e.oro < p ? 'caro' : ''}">${ico('oro', 2)}${p}</u></button>`; }).join('')}</div>
    <div class="come0">${viva(id, 42, 'left:50%;translate:-50% 0;bottom:0')}</div>
    <div class="panel ficha0 pide0"><b class="abs t med">${med(id)}</b><b class="t" style="font-size:${letra(id, 3.4, 11)}rem;display:block;white-space:nowrap">${t(nombre(id))}</b>${atributos(id, luego).replace(new RegExp(`(<span>${{ vida: 'Vida', poder: 'Poder', defensa: 'Defensa', velocidad: 'Velocidad', control: 'Control' }[c.stat]}</span>)`), '<em class="sube0">▲</em>$1')}<p class="sub">${t(c.nombre)}: ${t(c.desc)} para siempre.</p>
      <button class="btn ver" data-a="comprar" ${e.oro >= precio ? '' : 'disabled'}>Comprar ${ico('oro', 2.6)}${precio}</button></div>
    <div class="panel gente1"><div class="cinta0">${orden.map((q) => `<span class="${q === id ? 'elegido' : ''}">${cromo(scene, q, med(q), 8.6, `data-a="ver:${q}"`)}</span>`).join('')}</div></div>`, {
    quieta, clase: 'mercado progreso',
    acciones: {
      comida: (k) => re({ c: k }), ver: (q) => re({ id: q }),
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true })),
      comprar: () => { if (e.oro < precio) return; scene.comprar(c, id); guardar(e); sfx('moneda'); scene.aviso = `${nombre(id)}: ${c.desc}.`; re({ id }); },
    },
  });
}
