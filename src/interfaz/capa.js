// Capa de interfaz en HTML para las pantallas grandes (portada, aldea, entrada a los modos, equipo
// y mapa del viaje). Va encima del lienzo de Phaser. La ficha y el sonido están en
// ventana.js. Las medidas van en rem: 128 × 72 rem caben siempre en la ventana.
import './interfaz.css';
import './magia.css';
import './modos.css';
import { DATA } from '../core/data.js';
import { texturaDe, caraDe } from '../core/sprites.js';
import { media } from '../core/data.js';
import { sfx } from '../core/sonido.js';
import { sinLig } from '../core/ui.js';
import { escenario } from './escenario.js';

let raiz = null, ui = null, escena = null, manejar = {};

function medir() { document.documentElement.style.fontSize = `${Math.min(innerWidth / 128, innerHeight / 72)}px`; }

function preparar() {
  if (raiz) return;
  raiz = document.createElement('div'); raiz.id = 'capa'; raiz.hidden = true;
  ui = document.createElement('div'); ui.id = 'ui';
  raiz.append(escenario().pin, ui); document.body.append(raiz);
  medir();
  addEventListener('resize', () => { medir(); escenario().medir(); ajustes.forEach((f) => f()); });
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a]');
    if (!b) { manejar.fuera?.(ev); return; }
    if (b.disabled) return;
    const [a, ...r] = b.dataset.a.split(':'), arg = r.join(':');
    if (b.dataset.mudo === undefined) sfx('ok');
    manejar[a]?.(arg, b, ev);
  });
  // Escape hace lo mismo que el botón de volver que haya en pantalla
  addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape' || ev.defaultPrevented || ev.repeat || raiz.hidden || raiz.querySelector('.ventana7')) return;
    if (ev.target.matches?.('input')) { ev.target.blur(); return; }
    for (const a of ['calla', 'cerrar', 'volver', 'ir:plaza', 'salir']) { const b = ui.querySelector(`[data-a="${a}"]:not(:disabled)`); if (b) { b.click(); return; } }
  });
  raiz.addEventListener('contextmenu', (ev) => { const b = ev.target.closest('[data-ficha]'); ev.preventDefault(); if (b) manejar.ficha?.(b.dataset.ficha, b, ev); });
}

const ajustes = new Set();
/** Ejecuta fn ahora y al cambiar el tamaño de la ventana, hasta que se pinte otra pantalla. */
export function alMedir(fn) { ajustes.add(fn); fn(); }

/**
 * Pinta una pantalla. html: contenido; pin: lo que va sujeto al dibujo del fondo; acciones: { nombre(arg, boton) }
 * para los elementos con data-a="nombre:arg". quieta = sin animación de entrada (al refrescar).
 */
export function pintar(scene, html, { pin = '', acciones = {}, clase = '', estilo = '', quieta = false, conserva = false } = {}) {
  preparar();
  if (escena !== scene) { escena = scene; scene.events.once('shutdown', () => { if (escena === scene) quitar(); }); }
  manejar = acciones; ajustes.clear();
  raiz.querySelectorAll('.ventana7').forEach((e) => e.remove());
  raiz.hidden = false; raiz.className = clase; raiz.style.cssText = estilo;
  if (!conserva) escenario().pin.innerHTML = pin;
  ui.className = quieta ? '' : 'en';
  ui.innerHTML = html;
  [...ui.children].forEach((e, i) => e.style.setProperty('--i', i));
  if (!quieta) { raiz.querySelectorAll('.cortina,.consejo0').forEach((e) => e.remove()); const c = document.createElement('div'); c.className = 'cortina'; raiz.append(c); setTimeout(() => c.remove(), 450); }
  escenario().medir();
  animarVivas(); alMedir(() => encuadrar(raiz));
  return ui;
}
export function quitar() { if (!raiz) return; raiz.hidden = true; ui.innerHTML = ''; raiz.querySelectorAll('.consejo0,.ventana7').forEach((e) => e.remove()); escenario().pin.innerHTML = ''; manejar = {}; escena = null; ajustes.clear(); }
/** La capa para poner una ventana encima. Si estaba escondida (combates), solo sale mientras dura la ventana. */
export function capaVisible() {
  preparar();
  if (!raiz.hidden) return { raiz, soltar() {} };
  raiz.className = 'suelta'; raiz.style.cssText = ''; raiz.hidden = false;
  return { raiz, soltar: () => { if (raiz.className === 'suelta' && !raiz.querySelector('.ventana7')) raiz.hidden = true; } };
}
export const visible = () => !!raiz && !raiz.hidden;
/** Vuelve a pintar sin perder por dónde iba el desplazamiento de una lista. */
export function enSuSitio(sel, pintarOtraVez) { const y = ui.querySelector(sel)?.scrollTop || 0; pintarOtraVez(); const c = ui.querySelector(sel); if (c) c.scrollTop = y; }

/** Un personaje da un consejo abajo del todo. Aguanta los refrescos de la pantalla y se va al cambiar. */
export function bocadillo(id, frase, apagar) {
  raiz.querySelector('.consejo0')?.remove();
  raiz.insertAdjacentHTML('beforeend', `<div class="consejo0 panel">${retrato(escena, id, 7.4, '#7fc4f5')}<span><b class="t">${t(nombre(id))}</b><p>${t(frase)}</p></span><span class="bt"><button class="btn chico ver">Entendido</button><button class="lnk">No más consejos</button></span></div>`);
  const c = raiz.lastElementChild, [ok, no] = c.querySelectorAll('button');
  ok.onclick = () => { sfx('ok'); c.remove(); }; no.onclick = () => { sfx('atras'); apagar(); c.remove(); };
}

// ===== Piezas =====
export const t = (s) => sinLig(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ICO = 'plaza posada entreno iglesia murallas biblioteca sede alineacion liga carruaje coleccion temporada encargos despensa espadas rayo ruinas farolillo calavera oro cristal banners estofado crepes te pan grimorio habitantes baston corazon pocion corona'.split(' ');
/** Un botón que pide confirmación: el primer clic avisa y el segundo, antes de tres segundos, lo hace. */
export function asegurar(q, hacer) {
  if (q.dataset.seguro) { hacer(); return; }
  const antes = q.textContent;
  q.dataset.seguro = 1; q.textContent = '¿Seguro?';
  setTimeout(() => { delete q.dataset.seguro; if (q.isConnected) q.textContent = antes; }, 3000);
}
export const ico = (n, s = 3.6) => { const i = Math.max(0, ICO.indexOf(n)); return `<span class="px ico" style="width:${s}rem;height:${s}rem;background-image:url(assets/iconos.png);background-size:800% 400%;background-position:${i % 8 / 7 * 100}% ${(i >> 3) / 3 * 100}%"></span>`; };

/** Dirección del muñeco de una carta; si no tiene PNG, el dibujo provisional. */
export function urlSprite(id) {
  const c = DATA.personajes[id], r = DATA.sprites[id] || DATA.sprites[c.base];
  return r || escena?.textures.getBase64(texturaDe(escena, id)) || '';
}
/** Cara recortada del muñeco: solo para los combates. */
export function retratoChibi(scene, id, s, fondo = '#7fc4f5', extra = '', zona = 27) {
  const cara = caraDe(scene, texturaDe(scene, id)), z = zona * cara.W / 64, k = s / z;
  return `<span class="px ico" style="width:${s}rem;height:${s}rem;background-color:${fondo};background-image:url(${urlSprite(id)});background-size:${cara.W * k}rem auto;background-position:${-(cara.x - z / 2) * k}rem ${-(cara.y - 1) * k}rem;${extra}"></span>`;
}
/** Ilustración grande de una carta: [clave, ruta], o null si no la tiene ni ella ni su personaje. */
export function arteDe(id) {
  const c = DATA.personajes[id], I = DATA.ilustraciones, k = I[id] ? id : c.base;
  return I[k] ? [k, I[k]] : null;
}
const LADO = 256; // lado de las ilustraciones
/** Al reducir una ilustración se suaviza; al ampliarla se conservan los píxeles. */
const filtro = (rem, trozo) => `image-rendering:${rem * parseFloat(getComputedStyle(document.documentElement).fontSize) * devicePixelRatio < trozo ? 'auto' : 'pixelated'};`;
/** Estilo de fondo con un trozo cuadrado de la ilustración (z píxeles de lado) que llena su caja. */
function trozo(id, veces, alto, arriba) {
  const a = arteDe(id);
  if (!a) return `background-image:url(${urlSprite(id)});`;
  const [x, y, s] = DATA.caras[a[0]] || [128, 46, 50], z = Math.min(LADO - 1, s * veces), p = (v) => (v / (LADO - z) * 100).toFixed(1);
  return `background-image:url(${a[1]});background-repeat:no-repeat;background-size:${(LADO / z * 100).toFixed(1)}% auto;background-position:${p(x - z / 2)}% ${p(y - z * arriba)}%;${filtro(alto, z)}`;
}
/** Figura entera, de pie en una caja de `alto` rem. */
export function cuerpo(id, alto) {
  const a = arteDe(id);
  return a ? `background-image:url(${a[1]});background-size:contain;background-repeat:no-repeat;background-position:50% 100%;${filtro(alto, LADO)}` : `background-image:url(${urlSprite(id)});`;
}
/** De la cabeza al pecho, para cajas pequeñas. */
export const busto = (id, alto) => trozo(id, 1.75, alto, .4) + (arteDe(id) ? 'mask-image:linear-gradient(#000 78%,transparent),linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask-composite:intersect;' : '');
/** Cara recortada de la ilustración. */
export function retrato(scene, id, s, fondo = '#7fc4f5', extra = '', zona = 27) {
  if (!arteDe(id)) return retratoChibi(scene, id, s, fondo, extra, zona);
  return `<span class="px ico" style="width:${s}rem;height:${s}rem;background-color:${fondo};${trozo(id, 1.12 * zona / 27, s, .54)}${extra}"></span>`;
}
export const nombre = (id) => DATA.personajes[id].nombre;
/** Tamaño de letra para que un nombre largo quepa en una línea: tam vale hasta `cabe` letras. */
export const letra = (id, tam, cabe) => `${Math.min(tam, tam * cabe / nombre(id).length).toFixed(2)}`;

// Ilustraciones vivas: el pelo y la ropa se mueven con el viento desplazando píxeles enteros.
const ramp = (v) => Math.max(0, Math.min(1, v));
const VIENTO = {
  frieren: (x, y) => x < 62 && y < 116 ? ramp((62 - x) / 42) * 2.4 : x > 122 && y > 24 && y < 118 ? ramp((x - 122) / 42) * 2.4 : y > 96 && y < 137 && x > 50 ? ramp((y - 96) / 38) * 1.5 : 0,
  fern: (x, y) => x < 78 && y > 28 && y < 101 ? ramp((78 - x) / 55) * 3.2 : y > 118 && y < 178 ? ramp((y - 118) / 50) * 1.8 : 0,
  stark: (x, y) => x > 122 && y > 142 ? ramp((y - 142) / 50) * 2.6 : x > 128 && y > 88 ? ramp((x - 128) / 40) * 1.6 : 0,
  himmel: (x, y) => x < 96 && y > 66 && !(y > 150 && x > 38) ? ramp((96 - x) / 80) * 3 : 0,
  heiter: (x, y) => y > 140 && y < 224 ? ramp((y - 140) / 70) * 1.5 : 0,
  eisen: (x, y) => y > 100 && (x < 72 || x > 180) ? ramp((y - 100) / 90) * 2.4 : 0,
  ubel: (x, y) => x > 84 && x < 118 && y > 24 && y < 84 ? ramp((118 - x) / 28) * 2 : y > 126 && y < 186 && x > 60 && x < 150 ? ramp((y - 126) / 50) * 1.4 : 0,
};
const FIJO = { frieren: (r, g, b) => r > b + 46 }; // el bastón no se dobla
const TELAS = new Map(), MARGEN = 6;
function tela(clave, ruta) {
  if (!TELAS.has(clave)) TELAS.set(clave, new Promise((ok) => {
    const i = new Image();
    i.onerror = () => { TELAS.delete(clave); ok(null); };
    i.onload = () => {
      // La ilustración viene centrada en 256 × 256: se quitan los márgenes de los lados y de abajo, y queda el de
      // arriba, para que los personajes bajitos se vean más bajitos que los demás.
      const m = MARGEN, p = document.createElement('canvas'); p.width = i.width; p.height = i.height;
      const q = p.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0);
      const al = q.getImageData(0, 0, i.width, i.height).data; let x0 = i.width, x1 = 0, y0 = i.height, y1 = 0;
      for (let y = 0; y < i.height; y++) for (let X = 0; X < i.width; X++) if (al[(y * i.width + X) * 4 + 3] > 40) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2);
      const c = document.createElement('canvas'), w = c.width = Math.min(i.width, x1 + 3) - x0 + m * 2, h = c.height = Math.min(i.height, y1 + 3), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(p, m - x0, 0);
      const d = x.getImageData(0, 0, w, h), pts = [], f = VIENTO[clave], fij = FIJO[clave];
      const fijo = (k) => fij && d.data[k * 4 + 3] > 40 && fij(d.data[k * 4], d.data[k * 4 + 1], d.data[k * 4 + 2]) && k % w < 96;
      if (f) for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const a = f(X - m, y - y0), k = y * w + X; if (a > .2 && !fijo(k)) pts.push(k, X, y, a); }
      ok({ w, h, src: new Uint32Array(d.data.buffer), pts, fijo });
    };
    i.src = ruta;
  }));
  return TELAS.get(clave);
}
/** Hueco para una ilustración viva de `alto` rem. Las cartas sin ilustración enseñan su muñeco. */
export function viva(id, alto, extra = '', cl = '') {
  const a = arteDe(id);
  if (!a) return `<span class="abs figura px ${cl}" style="width:${alto * .7}rem;height:${alto * .7}rem;background-image:url(${urlSprite(id)});${extra}"></span>`;
  return `<span class="viva abs ${cl}" data-viva="${a[0]}" data-ruta="${a[1]}" style="height:${alto}rem;${extra}"></span>`;
}
const vivas = new Set();
export async function animarVivas(base = ui) {
  for (const e of base.querySelectorAll('.viva:not([data-ok])')) {
    e.dataset.ok = 1;
    tela(e.dataset.viva, e.dataset.ruta).then((d) => {
      if (!d || !e.isConnected) return;
      const ancho = d.w - 2 * MARGEN, c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = d.w; c.height = d.h; c.className = 'px';
      e.style.aspectRatio = `${ancho}/${d.h}`;
      c.style.cssText = `position:absolute;top:0;height:100%;left:${-MARGEN / ancho * 100}%;width:${d.w / ancho * 100}%`;
      e.append(c); e.classList.add('lista');
      const im = x.createImageData(d.w, d.h);
      vivas.add({ e, x, im, out: new Uint32Array(im.data.buffer), t: d, f: Math.random() * 6 });
      mover(performance.now(), true);
    });
  }
}
let ultimo = 0, girando = false;
function mover(ahora, ya) {
  if (!girando) { girando = true; const paso = (a) => { mover(a); if (vivas.size) requestAnimationFrame(paso); else girando = false; }; requestAnimationFrame(paso); }
  if (!ya && ahora - ultimo < 80) return;
  ultimo = ahora;
  for (const v of vivas) {
    if (!v.e.isConnected) { vivas.delete(v); continue; }
    const { t: d, out } = v, { src, pts, w } = d, T = ahora / 1000 * 2.1 + v.f;
    out.set(src);
    for (let i = 0; i < pts.length; i += 4) {
      const X = pts[i + 1], y = pts[i + 2], am = pts[i + 3], k = pts[i];
      const o = Math.round((Math.sin(T - y * .055 + X * .02) + .35) * am), oy = Math.round(Math.cos(T * .8 - X * .05) * am * .35), k2 = k - o - oy * w;
      if (k2 >= 0 && k2 < src.length && !d.fijo(k2)) out[k] = src[k2];
    }
    v.x.putImageData(v.im, 0, 0);
  }
}

// Encuadre de cada ilustración en una ventana: centro de la cara (x, y) y cuántos anchos ocupa
const zoomDe = (k) => { const [x, y, s] = DATA.caras[k] || [128, 46, 50]; return [x / LADO, y / LADO, .42 * LADO / s]; };
/** Ventana con la ilustración encuadrada (o el muñeco) que llena su caja. */
export function encuadre(id) {
  const a = arteDe(id);
  return a ? `<img class="px im" data-z="${zoomDe(a[0]).map((v) => v.toFixed(3)).join()}" src="${a[1]}" alt="">` : `<img class="px im" data-z=".5,.3,1.1" src="${urlSprite(id)}" alt="">`;
}
export function encuadrar(base = ui) {
  base.querySelectorAll('[data-z]').forEach((e) => {
    const poner = () => { const [x, y, z] = e.dataset.z.split(',').map(Number), W = e.parentNode.clientWidth, H = e.parentNode.clientHeight, b = W * z, a = b * e.naturalHeight / e.naturalWidth; Object.assign(e.style, { width: `${b}px`, height: `${a}px`, left: `${W / 2 - b * x}px`, top: `${Math.min(H * .06, H * .42 - a * y)}px`, visibility: 'visible' }); };
    if (e.complete && e.naturalWidth) poner(); else e.onload = poner;
  });
}
export const ROL3 = { vanguardia: 'VAN', media: 'MED', retaguardia: 'RET' };
/** Cromo pequeño de una carta. */
export const cromo = (scene, id, med, w, atributos = '') => { const c = DATA.personajes[id], v = c.origen && c.origen !== 'obra'; return `<button class="cromo r-${v ? 'promo' : c.rareza}" style="--w:${w}rem" data-ficha="${id}" ${atributos}><b>${med}</b><i>${ROL3[c.rol]}</i><span class="cara">${retrato(scene, id, w * .86, 'transparent', 'position:absolute;left:0;top:0;height:100%', 30)}</span><u style="font-size:${letra(id, 1.95, 13)}em">${t(c.nombre)}</u></button>`; };
export const barrah = (p) => `<div class="barrah"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;

const COLST = { vida: ['Vida', 220, '#5fd35a'], mana: ['Maná', 200, '#4a7bf0'], poder: ['Poder', 60, '#ff8a4a'], defensa: ['Defensa', 60, '#4aa3f0'], velocidad: ['Velocidad', 110, '#ffc93c'], control: ['Control', 60, '#b98aff'] };
/** Barras de atributos. extra = mejoras permanentes; nivel = +8 % por nivel. */
export const atributos = (id, m = {}, conMana = false) => Object.entries(COLST).filter(([k]) => k !== 'mana' || conMana).map(([k, [n, max, c]]) => { const v = Math.round((DATA.personajes[id].stats[k] + (m.extra?.[k] || 0)) * (1 + .08 * (m.nivel || 0))); return `<div class="st"><span>${n}</span><i><b style="width:${Math.min(100, v / max * 100)}%;background:${c}"></b></i><u>${v}</u></div>`; }).join('');
export const icoHechizo = (h) => ICOH[DATA.habilidades[h].tipo] || 'baston';
const ICOH = { heal: 'corazon', barrier: 'murallas', buff: 'estofado', strike: 'espadas', dash: 'espadas', taunt: 'murallas' };
/** Botones de hechizos: al pulsarlos, su descripción sale en #hzd. */
export function hechizos(id, m = {}) {
  const c = DATA.personajes[id];
  return `<div class="hz">${(m.habilidades || c.habilidades).concat(c.firma || []).map((h) => { const q = DATA.habilidades[h], firma = h === c.firma; return `<button data-a="hechizo:${h}" class="${firma ? 'firma' : ''}">${ico(firma ? 'corona' : ICOH[q.tipo] || 'baston', 2.8)}<span>${t(q.nombre)}</span></button>`; }).join('')}</div>`;
}
export function verHechizo(h, b) {
  const q = DATA.habilidades[h];
  ui.querySelectorAll('.hz button').forEach((z) => z.classList.toggle('si', z === b));
  ui.querySelector('#hzd').textContent = `${q.desc} ${q.coste ? `Cuesta ${q.coste} de maná.` : 'Es su Ulti.'}`;
}
