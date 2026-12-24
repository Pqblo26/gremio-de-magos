// Piezas para contar las cosas con dibujos: un paisaje con gente dentro, un tablero con las dos formaciones y
// los efectos como icono y cifra en vez de una frase.
import { ico, t, nombre, ROL3, cuerpo, busto } from './capa.js';
import { DATA } from '../core/data.js';

/** Paisaje con marco. fondo: archivo de assets/fondos; y: qué parte se ve si no cabe entero. */
export const estampa = (fondo, dentro = '', { cl = '', y = 70, estilo = '' } = {}) => `<div class="estampa8 px ${cl}" style="background-image:url(assets/fondos/${fondo}.png);background-position:50% ${y}%;${estilo}">${dentro}</div>`;

/** Muñeco de pie en una estampa: x en % desde la izquierda, pie en % desde abajo. */
export const muneco = (id, x, { alto = 13, pie = 8, gira = false, a = '', cl = '', rotulo = '', pecho = false } = {}) => { const e = a ? 'button' : 'span'; return `<${e} class="mun8 ${gira ? 'gira8b' : ''} ${cl}" ${a ? `data-a="${a}" data-ficha="${id}" aria-label="${t(nombre(id))}"` : ''} style="left:${x}%;bottom:${pie}%;width:${alto}rem;height:${alto}rem;z-index:${100 - Math.round(pie)}"><i class="px" style="${pecho ? busto(id, alto) : cuerpo(id, alto * 1.2)}"></i>${rotulo}</${e}>`; };

const COSA = { vida: ['corazon', 'vida'], mana: ['pocion', 'maná'], poder: ['baston', 'poder'], defensa: ['murallas', 'defensa'], velocidad: ['rayo', 'velocidad'], control: ['grimorio', 'control'], sello: ['cristal', 'sello'], coste: ['pocion', 'coste de maná'], oro: ['oro', 'oro'], anos: ['temporada', 'años'], xp: ['entreno', 'experiencia'], intentos: ['corazon', 'intento'], credito: ['encargos', 'crédito'] };
/** Un efecto como pastilla: icono, cifra y nombre. n puede ser número (se le pone el signo) o texto. */
export const efecto = (k, n, cl = '') => { const [i, nom] = COSA[k]; const malo = typeof n === 'number' && (k === 'anos' || k === 'coste' ? n > 0 : n < 0); return `<span class="efecto8 ${cl || (malo ? 'mal8' : '')}">${ico(i, 2.8)}<b>${typeof n === 'number' ? `${n > 0 ? '+' : ''}${n}` : n}</b><small>${k === 'anos' && Math.abs(n) === 1 ? 'año' : nom}</small></span>`; };
/** Pastillas de un objeto { stat: n }. Con multiplicadores (bonus) se enseñan en tanto por ciento. */
export const efectos8 = (extra = {}, bonus = {}) => Object.entries(extra).map(([k, n]) => efecto(k, n)).join('') + Object.entries(bonus).filter(([k, n]) => COSA[k] && n !== 1).map(([k, n]) => efecto(k, `${n > 1 ? '+' : '−'}${Math.round(Math.abs(n - 1) * 100)} %`, (k === 'coste') === (n > 1) ? 'mal8' : '')).join('');

/** Lo que cuesta y lo que da una elección { anos, oro, intentos, xp, extra }. */
export const pago = (o) => `<span class="efs8">${['anos', 'oro', 'intentos', 'xp'].filter((k) => o[k]).map((k) => efecto(k, o[k])).join('')}${efectos8(o.extra)}</span>`;

const TINTE = { vanguardia: '#ef5a66', media: '#ef8a3a', retaguardia: '#3f9a58' };
/**
 * Tablero con las dos formaciones cara a cara. mios y suyos: [{ id, rol, media, fuera, a, cl }] en el orden de los
 * huecos de su formación. lineas: [[i, j, clase]] une a los tuyos entre sí (j < 5) o con un rival (j − 5).
 */
export function tablero(fondo, mios, suyos, f1, f2, lineas = [], amplio = false) {
  const H = (f) => DATA.formaciones[f], XY = (p) => (amplio ? [p.x * 100 + (p.y - .5) * -9, 54 + (p.y - .5) * 104] : [p.x * 104 + 1, 10 + p.y * 78]), p1 = H(f1).map(XY), p2 = H(f2).map((p) => { const [x, y] = XY(p); return [100 - x, y]; }), todos = [...p1, ...p2];
  const ficha = (u, [x, y], der) => `<button class="peon8 ${der ? 'der8' : ''} ${u.cl || ''}" style="left:${x}%;top:${y}%;--c:${TINTE[u.rol]};z-index:${Math.round(y)}" data-a="${u.a}" data-ficha="${u.id}" aria-label="${t(nombre(u.id))}"><i class="px" style="${cuerpo(u.id, 12)}"></i><b class="t">${t(nombre(u.id))}</b><em>${u.media}</em>${u.fuera ? '<u title="Fuera de su rol: rinde un 10 % menos">!</u>' : ''}<small>${ROL3[u.rol]}</small></button>`;
  return `<div class="tablero8 px" style="background-image:url(assets/fondos/${fondo}.png)"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lineas.map(([i, j, cl]) => { const a = todos[i], b = todos[j]; return `<line class="${cl}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>${mios.map((u, i) => (u ? ficha(u, p1[i]) : '')).join('')}${suyos.map((u, i) => (u ? ficha(u, p2[i], true) : '')).join('')}</div>`;
}
/** Coloca a un grupo en los huecos de una formación: cada uno en su rol y los demás donde quede sitio (null si falta gente). */
export function enPuestos(ids, f, datos) {
  const libres = [...ids], roles = DATA.formaciones[f].map((h) => h.rol), rolDe = (id) => DATA.personajes[id].rol;
  const sitio = roles.map((r) => { const i = libres.findIndex((id) => rolDe(id) === r); return i < 0 ? null : libres.splice(i, 1)[0]; });
  return sitio.map((x, i) => { const id = x ?? libres.shift(); return id ? { id, rol: rolDe(id), fuera: rolDe(id) !== roles[i], ...datos(id) } : null; });
}
/** Dibujo pequeño de una formación. */
export const miniFormacion = (f) => `<span class="mini8">${DATA.formaciones[f].map((p) => `<i style="left:${(p.x - .08) * 250}%;top:${p.y * 100}%;background:${TINTE[p.rol]}"></i>`).join('')}</span>`;
