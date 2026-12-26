// El lenguaje de los menús: la escena es el menú y la magia es la interfaz. Aquí viven las piezas comunes:
// círculos mágicos en píxeles, gente de pie sobre ellos, el pentágono de atributos, las runas de los
// hechizos, la rueda para moverse por el gremio y los paseos cuando alguien cambia de sitio.
import { ico, t, nombre, letra, icoHechizo, busto, cuerpo } from './capa.js';
import { DATA } from '../core/data.js';
import { disponible } from '../core/descubrimiento.js';

const HECHOS = {};
/** Círculo mágico dibujado píxel a píxel, como máscara: el color lo pone el CSS. n = puntas de la estrella. */
export function sello(n = 6, lado = 176) {
  const k = `${n}/${lado}`;
  if (HECHOS[k]) return HECHOS[k];
  const c = document.createElement('canvas'); c.width = c.height = lado;
  const x = c.getContext('2d'), m = (lado - 1) / 2, R = m - 1, p = (a, b) => x.fillRect(Math.round(a), Math.round(b), 1, 1);
  x.fillStyle = '#fff';
  const aro = (r, g = 1, hueco = 0) => { for (let j = 0; j < g; j++) for (let i = 0, N = r * 8; i < N; i++) { if (hueco && Math.floor(i / N * hueco) % 2) continue; const a = i / N * Math.PI * 2; p(m + Math.cos(a) * (r - j), m + Math.sin(a) * (r - j)); } };
  const raya = (a, b, d, e, g = 1) => { const L = Math.hypot(d - a, e - b) * 2; for (let i = 0; i <= L; i++) for (let j = 0; j < g; j++) p(a + (d - a) * i / L + j, b + (e - b) * i / L); };
  const pt = (r, a) => [m + Math.cos(a) * r, m + Math.sin(a) * r];
  aro(R, 2); aro(R * .82, 1); aro(R * .78, 1, n * 8); aro(R * .42, 1); aro(R * .37, 2);
  // Runas entre los dos aros de fuera
  let s = n * 97 + 13; const azar = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const N = n * 5;
  for (let i = 0; i < N; i++) { const [cx, cy] = pt(R * .905, i / N * Math.PI * 2); for (let u = 0; u < 3; u++) for (let v = 0; v < 5; v++) if (u === 0 || azar() < .45) p(cx - 1 + u, cy - 2 + v); }
  // Estrella
  const salto = n === 5 ? 2 : n === 6 ? 2 : n === 7 ? 3 : 3;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, b = (i + salto) / n * Math.PI * 2 - Math.PI / 2; raya(...pt(R * .78, a), ...pt(R * .78, b), 2); const [q, w] = pt(R * .78, a); for (let j = 0; j < 40; j++) p(q + Math.cos(j) * 4, w + Math.sin(j) * 4); }
  return (HECHOS[k] = `url(${c.toDataURL()})`);
}
/** Un círculo que gira. s = tamaño en rem; suelo = tumbado en el suelo. */
export const circulo = (s, { n = 6, c = '#ffe08a', suelo = false, cl = '', v = 40, estilo = '' } = {}) => `<i class="sello12 ${suelo ? 'suelo12' : ''} ${cl}" style="--s:${s}rem;--c:${c};--v:${v}s;${estilo}"><i style="mask-image:${sello(n)};-webkit-mask-image:${sello(n)}"></i></i>`;

export const LUZ = { vanguardia: '#ff8b7a', media: '#ffd45c', retaguardia: '#8ff0a8' };
export const AURA = { bronce: '#e0a06a', plata: '#cfe0ff', oro: '#ffd45c', leyenda: '#d9a0ff', promo: '#8fe6ff' };
export const auraDe = (id) => { const c = DATA.personajes[id]; return AURA[c.origen && c.origen !== 'obra' ? 'promo' : c.rareza]; };

/** Alguien de pie en la escena, sobre su círculo. x e y en % del hueco (y = los pies). */
export const persona = (id, { x = 50, y = 90, s = 18, a = '', cl = '', c = auraDe(id), sub = '', n = 6, extra = '', gira = false } = {}) => `<button class="gente12 ${cl}" ${a ? `data-a="${a}"` : 'tabindex="-1"'} data-ficha="${id}" data-p="${id}" aria-label="${t(nombre(id))}" style="left:${x}%;top:${y}%;--h:${s}rem;--c:${c};z-index:${Math.round(y)}">${circulo(s * 1.02, { n, c, suelo: true })}<i class="px cuerpo12 ${gira ? 'gira12' : ''}" style="${cuerpo(id, s * 1.2)};--d:${-(id.length * 7 % 17) / 10}s"></i><span class="rot12">${sub}</span>${extra}</button>`;

/** La fila de gente que espera delante de la escena. med(id) = cifra; accion:id al pulsar. */
export const fila = (ids, accion, med, { si = '', nota = () => '', vacio = 'Aún no hay nadie aquí.' } = {}) => `<div class="cinta0 cola12">${ids.map((id) => `<button data-a="${accion}:${id}" data-ficha="${id}" data-p="${id}" class="${si === id || si?.includes?.(id) && Array.isArray(si) ? 'si' : ''}" style="--c:${auraDe(id)}" aria-label="${t(nombre(id))}"><i class="px cuerpo12" style="${busto(id, 11)}"></i><b>${med(id)}</b><u style="--u:${letra(id, 1.7, 12)}rem">${t(nombre(id))}</u>${nota(id)}</button>`).join('') || `<p class="nadie12">${vacio}</p>`}</div>`;

const EJES = [['vida', 'corazon', 'Vida', 220], ['poder', 'baston', 'Poder', 60], ['velocidad', 'rayo', 'Velocidad', 110], ['control', 'grimorio', 'Control', 60], ['defensa', 'murallas', 'Defensa', 60]];
export const valores = (id, m = {}) => EJES.map(([k, i, n, max]) => { const v = Math.round((DATA.personajes[id].stats[k] + (m.extra?.[k] || 0)) * (1 + .08 * (m.nivel || 0))); return { k, i, n, v, p: Math.min(1, .16 + .84 * v / max) }; });
/** Los cinco atributos como un pentágono de luz dentro de un círculo mágico. */
export function pentagono(id, m, s, c = '#ffe08a') {
  const V = valores(id, m), P = (r, i) => { const a = i / 5 * Math.PI * 2 - Math.PI / 2; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; }, L = (f) => V.map((v, i) => P(f(v), i).map((q) => q.toFixed(1)).join()).join(' ');
  return `<div class="penta12" style="--s:${s}rem;--c:${c}">${circulo(s, { n: 5, c, v: 0 })}<svg viewBox="0 0 100 100"><polygon points="${L(() => 37)}" class="base"/><polygon points="${L((v) => 37 * v.p)}" class="luz"/></svg>${V.map((v, i) => { const [x, y] = P(50, i); return `<span style="left:${x}%;top:${y}%" title="${v.n}" data-k="${v.k}">${ico(v.i, s * .13)}<b>${v.v}</b><small>${v.n}</small></span>`; }).join('')}</div>`;
}

/** Un hechizo como runa hexagonal. */
export const runa = (h, a, { firma = false, si = false, quieto = false, s = 6 } = {}) => { const q = DATA.habilidades[h]; return `<button class="runa12 ${firma ? 'ulti12' : ''} ${si ? 'si' : ''}" data-a="${a}" ${quieto ? 'data-mudo' : ''} style="--s:${s}rem"><i class="hexa12">${ico(firma ? 'corona' : icoHechizo(h), s * .56)}</i><span><b class="t">${t(q.nombre)}</b><small>${t(q.desc)}${q.coste ? ` <em>${q.coste} de maná</em>` : ''}</small></span></button>`; };
export const runas = (id, m = {}) => { const c = DATA.personajes[id]; return `<div class="runas12">${(m.habilidades || c.habilidades).map((h) => runa(h, `runa:${h}`, { quieto: true })).join('')}${c.firma ? runa(c.firma, `runa:${c.firma}`, { firma: true, quieto: true }) : ''}</div>`; };

/** Puntos unidos por luz: una formación como constelación. */
export const constela = (f) => { const P = DATA.formaciones[f].map((p) => [10 + (p.x - .08) * 210, 12 + p.y * 76]), o = P.map((p, i) => [p, i]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]).map(([p]) => p); return `<svg class="conste12" viewBox="0 0 100 100"><polyline points="${o.map((p) => p.join()).join(' ')}"/>${P.map(([x, y]) => `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" transform="rotate(45 ${x} ${y})"/>`).join('')}</svg>`; };

/** Rueda del gremio: media rueda mágica en el borde izquierdo con un lugar en cada diente. */
export function rueda(e, tab, grupos, avisos = {}) {
  const L = [['Aldea', { plaza: 1 }, 'posada'], ...grupos.filter(([, p]) => disponible(e, Object.keys(p)[0])).map(([n, p]) => [n, p, Object.keys(p)[0]])], N = L.length;
  return `<nav class="abs rueda12"><i class="aro12"></i>${L.map(([n, p, i], j) => { const a = (j - (N - 1) / 2) * 9.7 * Math.PI / 180; return `<button data-a="ir:${Object.keys(p)[0]}" class="${tab in p ? 'si' : ''}" style="left:${Math.max(3.3, -32 + Math.cos(a) * 39.4).toFixed(2)}rem;top:${(Math.sin(a) * 39.4).toFixed(2)}rem">${ico(i, 4.4)}<b class="t">${n}</b>${avisos[n] ? `<em title="${t(avisos[n])}">!</em>` : ''}</button>`; }).join('')}</nav>`;
}

/** Vuelve a pintar y quien haya cambiado de sitio va andando hasta el nuevo (los que llevan data-p). */
export function pasear(pintarOtraVez, base = document.querySelector('#ui')) {
  const antes = new Map([...base.querySelectorAll('[data-p]')].map((x) => [x.dataset.p, x.getBoundingClientRect()]));
  pintarOtraVez();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const x of base.querySelectorAll('[data-p]')) {
    const a = antes.get(x.dataset.p), b = x.getBoundingClientRect();
    if (!a || !b.width || Math.hypot(a.x - b.x, a.y - b.y) < 6) continue;
    const dx = a.x + a.width / 2 - b.x - b.width / 2, dy = a.bottom - b.bottom, k = a.height / b.height, pasos = 6;
    x.animate(Array.from({ length: pasos + 1 }, (_, i) => { const f = 1 - i / pasos; return { transform: `translate(${dx * f}px,${dy * f - (i % 2 ? 8 : 0)}px) scale(${1 + (k - 1) * f})` }; }), { duration: 420, easing: 'linear' });
  }
}
/** La rueda del ratón mueve la fila de lado. */
export function colaSuave(base = document.querySelector('#ui')) { base.querySelectorAll('.cola12').forEach((c) => c.addEventListener('wheel', (ev) => { if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) { c.scrollLeft += ev.deltaY; ev.preventDefault(); } }, { passive: false })); }

/** Lámina: un paisaje alto con los bordes en diagonal. Varias juntas forman un abanico y la elegida se abre. */
export const lamina = (fondo, dentro, { a = '', si = false, cl = '', y = 60, detras = '' } = {}) => `<div class="lamina12 ${si ? 'si' : ''} ${cl}" ${a ? `data-a="${a}" role="button" tabindex="0"` : ''}><i class="px" style="background-image:url(assets/fondos/${fondo}.png);background-position:50% ${y}%"></i>${detras}<div>${dentro}</div></div>`;
