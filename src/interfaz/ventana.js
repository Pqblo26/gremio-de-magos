// Ventanas que se abren encima de la pantalla: la ficha de un personaje y el sonido.
// Se cierran con su botón, pulsando fuera o con Escape.
import { ico, t, nombre, encuadrar, arteDe, urlSprite, letra, capaVisible } from './capa.js';
import { circulo, pentagono, runas, auraDe, LUZ } from './magia.js';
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
  const deBase = (b) => Object.keys(DATA.personajes).find((k) => DATA.personajes[k].base === b && DATA.personajes[k].origen === 'obra' && !k.endsWith('_inicio'));
  const vinc = DATA.vinculos.filter((v) => v.a === c.base || v.b === c.base).map((v) => [deBase(v.a === c.base ? v.b : v.a), v.nombre]).filter(([q]) => q);
  const nota = tiene === false ? '<b class="falta7">Todavía no lo tienes</b>' : m.despertar ? `<b>Despertar ${m.despertar} de ${DATA.banners.despertarMax}</b>` : '';
  const c2 = auraDe(id), nv = m.nivel || 0, mana = Math.round((c.stats.mana + (m.extra?.mana || 0)) * (1 + .08 * nv));
  ventana(`<div class="ficha13" style="--c:${c2}">
    <div class="arte13">${circulo(44, { n: 7, c: c2, suelo: true })}<${arte ? 'button data-a="ampliar" title="Ver la ilustración entera"' : 'div'} class="px" style="background-image:url(${arte?.[1] || urlSprite(id)})"></${arte ? 'button' : 'div'}>${rutaEscena(id) ? '<button class="btn azu" data-a="ataque">Ver ataque</button>' : ''}</div>
    <div class="datos13"><b class="nomb12" style="font-size:${letra(id, 5.4, 16)}rem">${t(nombre(id))}</b><p class="luz12">${t(c.variante || '')}</p>
      <p class="luz12 rasgo13"><b style="color:${c2}">${r.nombre} ${mediaCon(id, nv, m.extra)}</b><b style="color:${LUZ[c.rol]}">${ROL[c.rol]}</b>${nv ? `<b>Nivel ${nv}</b>` : ''}<span>${ESPECIE[c.especie] || t(c.especie)}</span><span>${ico('pocion', 2.4)}${mana} de maná</span></p>
      <p class="luz12 nota7">${t(c.collab ? `Collab: ${c.collab}` : ORIGEN[c.origen] || '')}${nota ? ` · ${nota}` : ''}</p>
      <div class="medio13">${pentagono(id, m, 19, c2)}${runas(id, m)}</div>
      <p class="luz12 esc13"><i style="background:${esc.color}"></i>Escuela ${t(esc.nombre)}: fuerte contra ${t(esc.fuerte.map((k) => DATA.escuelas.escuelas[k].nombre.toLowerCase()).join(' y '))}</p>
      <div class="lazos13">${vinc.map(([q, n]) => `<span><i class="px" style="background-image:url(${urlSprite(q)})"></i><small><b>${t(nombre(q))}</b>${t(n)}</small></span>`).join('')}</div>
    </div><button class="btn chico cierra13" data-a="cerrar">Cerrar</button></div>`, {
    clase: 'fichas13', acciones: { runa: () => {}, ataque: () => abrirAtaque(id, rutaEscena(id)), ampliar: () => ventana(`<img class="px grande7" src="${arte?.[1] || urlSprite(id)}" alt="${t(nombre(id))}"><button class="btn" data-a="cerrar">Volver a la ficha</button>`, { clase: 'arteAbierto7' }) },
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
