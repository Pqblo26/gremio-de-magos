// Ventanas que se abren encima de la pantalla: la ficha de un personaje y el sonido.
// Se cierran con su botón, pulsando fuera o con Escape.
import { ico, t, nombre, atributos, encuadre, encuadrar, arteDe, urlSprite, retrato, icoHechizo, letra, capaVisible } from './capa.js';
import { DATA } from '../core/data.js';
import { rutaEscena, CON_CARA, caraNormal, cambiarCara } from './escena.js';
import { RAREZA, ROL, mediaCon } from '../core/tarjeta.js';
import { opciones, cambiar, sfx } from '../core/sonido.js';

const ESPECIE = { humano: 'Humano', elfo: 'Elfo', enano: 'Enano', demonio: 'Demonio', diosa: 'Diosa', angel: 'Ángel' };
const ORIGEN = { obra: 'Personaje de la obra', variante: 'Variante de temporada', collab: 'Collab' };

/** Abre una ventana con ese contenido. acciones: { nombre(arg, boton) } para sus data-a; «cerrar» ya existe. */
export function ventana(html, { clase = '', acciones = {}, alCerrar } = {}) {
  const capa = capaVisible(), antes = document.activeElement, v = document.createElement('div');
  v.className = `ventana7 ${clase}`; v.innerHTML = html;
  v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
  const cerrar = () => { if (!v.isConnected) return; v.remove(); capa.soltar(); removeEventListener('keydown', tecla, true); if (antes?.isConnected) antes.focus({ preventScroll: true }); alCerrar?.(); };
  const tecla = (ev) => {
    if (!v.isConnected) { removeEventListener('keydown', tecla, true); return; }
    if (v !== [...document.querySelectorAll('.ventana7')].pop()) return;
    if (ev.key === 'Escape') { ev.preventDefault(); sfx('atras'); cerrar(); } else if (ev.key === 'Tab') {
      const f = [...v.querySelectorAll('button:not(:disabled),input')], i = f.indexOf(document.activeElement), n = f[(i + (ev.shiftKey ? -1 : 1) + f.length) % f.length];
      ev.preventDefault(); n?.focus();
    }
    ev.stopImmediatePropagation();
  };
  addEventListener('keydown', tecla, true);
  v.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (ev.target === v) { sfx('atras'); cerrar(); return; }
    const b = ev.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const [a, ...r] = b.dataset.a.split(':');
    sfx(a === 'cerrar' ? 'atras' : 'ok');
    if (a === 'cerrar') cerrar(); else acciones[a]?.(r.join(':'), b);
  });
  capa.raiz.append(v); encuadrar(v);
  v.querySelector('[data-a="cerrar"]')?.focus({ preventScroll: true });
  return { v, cerrar };
}

/** El ataque completo, con todos sus efectos: el mismo que sale en su Ulti. Se descarga al pedirlo. */
function abrirAtaque(id, ruta) {
  const { v, cerrar } = ventana(`<div class="panel ataque7"><b class="t">Ataque de ${t(nombre(id))}</b><div><p>Cargando…</p><img class="px" src="${ruta}" alt="Escena del ataque de ${t(nombre(id))}"></div><span class="fila3">${CON_CARA.includes(id) ? `<button class="btn azu" data-a="cara">${caraNormal(id) ? 'Poner la cara rara' : 'Poner la cara normal'}</button>` : ''}<button class="btn" data-a="cerrar">Volver a la ficha</button></span></div>`, { acciones: { cara: () => { cambiarCara(id); cerrar(); abrirAtaque(id, rutaEscena(id)); } } });
  const img = v.querySelector('img'), p = v.querySelector('p');
  img.onload = () => p.remove();
  img.onerror = () => { img.remove(); p.textContent = 'No se ha podido descargar. Comprueba la conexión y vuelve a intentarlo.'; };
}

/** Ficha de un personaje. mods: nivel, extra, despertar y habilidades. tiene: false avisa de que aún no lo tienes. */
export function abrirFicha(scene, id, { mods, tiene } = {}) {
  const c = DATA.personajes[id], m = mods || {}, r = RAREZA[c.rareza] || RAREZA.bronce, esc = DATA.escuelas.escuelas[c.escuela], arte = arteDe(id);
  const hz = [...(m.habilidades || c.habilidades), ...(c.firma ? [c.firma] : [])];
  const deBase = (b) => Object.keys(DATA.personajes).find((k) => DATA.personajes[k].base === b && DATA.personajes[k].origen === 'obra' && !k.endsWith('_inicio'));
  const vinc = DATA.vinculos.filter((v) => v.a === c.base || v.b === c.base).map((v) => [deBase(v.a === c.base ? v.b : v.a), v.nombre]).filter(([q]) => q);
  const nota = tiene === false ? '<b class="falta7">Todavía no lo tienes</b>' : m.despertar ? `<b>Despertar ${m.despertar} de ${DATA.banners.despertarMax}</b>` : '';
  ventana(`<div class="panel ficha7">
    <div class="arte7"><${arte ? 'button data-a="ampliar" title="Ver la ilustración entera"' : 'div'} class="ventana4" style="--r:${r.color}">${encuadre(id)}</${arte ? 'button' : 'div'}><small>${t(c.collab ? `Collab: ${c.collab}` : ORIGEN[c.origen] || '')}</small>${nota}${rutaEscena(id) ? '<button class="btn chico azu" data-a="ataque">Ver ataque</button>' : ''}</div>
    <div class="datos7"><div class="cab7"><span><b class="t" style="font-size:${letra(id, 4, 20)}rem">${t(nombre(id))}</b><small>${t(c.variante || '')}</small></span><b class="media7" style="--r:${r.color}">${mediaCon(id, m.nivel || 0, m.extra)}<small>Media</small></b></div>
      <p class="rasgos7"><b>${r.nombre}</b><b>${ROL[c.rol]}</b>${m.nivel ? `<b>Nivel ${m.nivel}</b>` : ''}<b>${ESPECIE[c.especie] || t(c.especie)}</b></p>
      <div class="stats7">${atributos(id, m, true)}</div>
      <p class="esc7"><i style="background:${esc.color}"></i>Escuela ${t(esc.nombre)}: fuerte contra ${t(esc.fuerte.map((k) => DATA.escuelas.escuelas[k].nombre.toLowerCase()).join(' y '))}</p>
      <div class="hz7">${hz.map((h) => { const q = DATA.habilidades[h], f = h === c.firma; return `<div class="${f ? 'firma' : ''}">${ico(f ? 'corona' : icoHechizo(h), 3)}<span><b>${t(q.nombre)}</b><small>${t(q.desc)} ${f ? '' : `${q.coste} de maná.`}</small></span></div>`; }).join('')}</div>
      <div class="vinc7"><b class="t">Vínculos</b>${vinc.map(([q, n]) => `<span title="${t(nombre(q))}">${retrato(scene, q, 3.6, '#bfe0f7')}<small><b>${t(nombre(q))}</b>${t(n)}</small></span>`).join('') || '<small>Ninguno todavía.</small>'}</div>
    </div><button class="btn chico rojo7" data-a="cerrar">Cerrar</button></div>`, {
    acciones: { ataque: () => abrirAtaque(id, rutaEscena(id)), ampliar: () => ventana(`<img class="px grande7" src="${arte?.[1] || urlSprite(id)}" alt="${t(nombre(id))}"><button class="btn" data-a="cerrar">Volver a la ficha</button>`, { clase: 'arteAbierto7' }) },
  });
}

/** Volumen de la música y de los efectos, de 0 a 100. */
export function abrirSonido(alCerrar) {
  const fila = (k, n, i) => { const v = Math.round(opciones()[k] * 100); return `<label class="vol7">${ico(i, 3.4)}<b class="t">${n}</b><input type="range" min="0" max="100" value="${v}" data-k="${k}" aria-label="${n}"><input type="number" min="0" max="100" value="${v}" data-k="${k}" aria-label="${n}, de 0 a 100"></label>`; };
  const mudo = () => (opciones().mudo ? 'Activar sonido' : 'Silenciar todo');
  const { v } = ventana(`<div class="panel sonido7"><b class="t">Sonido</b>${fila('musica', 'Música', 'te')}${fila('efectos', 'Efectos', 'espadas')}<div class="fila3"><button class="btn chico" data-a="mudo">${mudo()}</button><button class="btn chico ver" data-a="cerrar">Cerrar</button></div></div>`, {
    acciones: { mudo: (_, b) => { cambiar('mudo', !opciones().mudo); b.textContent = mudo(); } }, alCerrar,
  });
  v.addEventListener('input', ({ target: q }) => {
    const n = Math.max(0, Math.min(100, Math.round(Number(q.value) || 0)));
    cambiar(q.dataset.k, n / 100);
    v.querySelectorAll(`[data-k="${q.dataset.k}"]`).forEach((x) => { if (x !== q) x.value = n; });
  });
  v.addEventListener('change', ({ target: q }) => { q.value = Math.round(opciones()[q.dataset.k] * 100); if (q.dataset.k === 'efectos') sfx('ok'); });
}
