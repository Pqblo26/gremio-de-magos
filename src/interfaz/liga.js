// La Liga es una montaña: cada gremio tiene su sitio según el puesto y arriba del todo está la corona.
// Al pulsar un escudo se ve a ese gremio; quien quiera todas las cifras tiene la tabla.
import { ico, t } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { persona } from './magia.js';
import { repartir } from './equipo.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { disponible } from '../core/descubrimiento.js';
import { caraACara } from '../core/actas.js';
import { abrirFicha } from './ventana.js';

let monte = '';
/** La montaña, píxel a píxel: aristas con luz a la izquierda, sombra a la derecha, nieve arriba y bosque abajo. */
function montana() {
  if (monte) return monte;
  const W = 420, H = 300, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), im = x.createImageData(W, H), R = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ruido = (u, k) => { const i = Math.floor(u), f = u - i; return (R(i + k * 57) * (1 - f) + R(i + 1 + k * 57) * f) - .5; };
  const PIEDRA = [[44, 44, 84], [62, 64, 110], [86, 90, 140], [116, 124, 172], [152, 164, 204]], NIEVE = [[150, 172, 220], [196, 214, 244], [238, 246, 255]], VERDE = [[28, 52, 62], [40, 78, 74], [62, 108, 84]];
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const h = y / H, borde = .03 + h * .47 + ruido(y / 11, 1) * .05 + ruido(y / 4, 2) * .02, u = (X / W - .5);
    if (Math.abs(u) > borde) continue;
    // Tres aristas que bajan desde la cumbre y tuercen un poco
    const a = [-.34, .04, .5].map((q, i) => q * h * .95 + ruido(y / 17, 3 + i) * .06), d = a.reduce((m, q) => { const e = u - q; return Math.abs(e) < Math.abs(m) ? e : m; }, 9);
    const g = ruido(X / 7 + y / 13, 9) * .5 + ruido(X / 3 - y / 5, 12) * .3;
    let v = d < 0 ? 3.3 - Math.min(2, -d * 9) : 1.2 + Math.min(1.1, d * 5); v += g * 1.5;
    const nieve = h < .34 + ruido(X / 9, 7) * .22 + (d < 0 ? .05 : -.04), bosque = h > .87 + ruido(X / 5, 8) * .13;
    const P = nieve ? NIEVE[Math.max(0, Math.min(2, Math.round(v - 1)))] : bosque ? VERDE[Math.max(0, Math.min(2, Math.round(v - 1)))] : PIEDRA[Math.max(0, Math.min(4, Math.round(v)))], k = (y * W + X) * 4, f = Math.abs(u) > borde - 1.6 / W ? .5 : 1;
    im.data[k] = P[0] * f; im.data[k + 1] = P[1] * f; im.data[k + 2] = P[2] * f; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return (monte = c.toDataURL());
}
// Puestos: 1 · 2-3 · 4-6 · 7-10 · 11-16
const PISOS = [1, 2, 3, 4, 6], ALTO = [14, 31, 49, 67.5, 87], ANCHO = [0, 24, 46, 66, 86];
const sitio = (k) => { let p = 0, i = k; while (i >= PISOS[p]) i -= PISOS[p++]; const n = PISOS[p]; return [50 + (n > 1 ? (i / (n - 1) - .5) * ANCHO[p] : 0), ALTO[p] + (n > 1 ? Math.abs(i / (n - 1) - .5) * 5 : 0), p]; };

export function mostrarLiga(scene, { quieta = false } = {}) {
  const e = scene.e, { idx } = scene.rivalDeJornada(), tabla = scene.clasificacion(), S = (scene.li ??= {}), re = (v) => { Object.assign(S, v); mostrarLiga(scene, { quieta: true }); };
  if (!quieta) { fondo(scene, 'pradera'); S.g = idx; S.tabla = false; }
  const g = e.gremios[S.g - 1], k = tabla.findIndex((f) => f.i === S.g), f = tabla[k];
  const cumbre = tabla.map((q, n) => { const [x, y, p] = sitio(n); return `<button class="cima12 k${p} ${q.i === 0 ? 'yo' : ''} ${q.i === idx ? 'riv' : ''} ${q.i === S.g ? 'si' : ''} ${n > 12 ? 'cola' : ''}" data-a="ver:${q.i}" style="left:${x}%;top:${y}%" aria-label="${t(scene.nombreGremio(q.i))}">${n ? '' : `<span class="corona12">${ico('corona', 5)}</span>`}${blason(scene, q.i, [9, 7.6, 7, 6.6, 6.2][p])}<i class="t">${n + 1}</i><b>${t(scene.nombreGremio(q.i))}</b><u>${q.pts}</u></button>`; }).join('');
  const ids = g ? g.titulares : e.titulares, forma = g ? g.formacion : e.formacion, F = DATA.formaciones[forma];
  const gente = repartir(ids, forma).map((q, i) => (q ? persona(q, { x: 12 + (F[i].x - .13) * 275, y: 38 + F[i].y * 60, s: 10 + F[i].y * 5, a: `ficha:${q}`, cl: 'muda12' }) : '')).join('');
  const duelo = g ? caraACara(e, S.g).map(({ jornada, partido, local }) => { const r = partido ? (partido.ganador === null ? 'E' : partido.ganador === 0 ? 'V' : 'D') : ''; return `<span><i class="gema12 f-${r}"></i>Jornada ${jornada + 1}, ${local ? 'en casa' : 'fuera'}</span>`; }).join('') : '';
  const num = (v, n) => `<span><b>${v}</b><small>${n}</small></span>`;
  const filas = () => tabla.map((q, n) => `<tr class="${q.i === 0 ? 'yo' : q.i === idx ? 'riv' : ''}" data-a="ver:${q.i}"><td class="t ${n < 1 ? 'pri' : n >= 13 ? 'cola' : ''}">${n + 1}</td><td><span>${blason(scene, q.i, 3.1)}<b class="t">${t(scene.nombreGremio(q.i))}</b></span></td>${[q.pj, q.g, q.e, q.p, `${q.kf}-${q.kc}`, q.kf - q.kc].map((v) => `<td>${v}</td>`).join('')}<td class="t">${q.pts}</td></tr>`).join('');
  pintarSeccion(scene, 'Liga', [`Temporada ${e.temporada}`, `Jornada ${Math.min(e.jornada + 1, 30)} de 30`], `
    ${S.tabla ? `<div class="abs panel tabla1 tabla12"><table><thead><tr><th></th><th>Gremio</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>KO</th><th>Dif</th><th>Pts</th></tr></thead><tbody>${filas()}</tbody></table></div>`
    : `<div class="abs monte12"><i class="px" style="background-image:url(${montana()})"></i>${cumbre}</div>`}
    <div class="abs gremio12">${blason(scene, S.g, 9)}<b class="nomb12" style="font-size:${Math.min(4, 4 * 16 / scene.nombreGremio(S.g).length).toFixed(2)}rem">${t(scene.nombreGremio(S.g))}</b>
      <span class="luz12 quien12">${S.g === 0 ? 'Tu gremio' : S.g === idx ? '<em>Próximo rival</em>' : 'Rival'} · ${k + 1}.º</span>
      <div class="cifras12 luz12">${num(f.pts, 'puntos')}${num(f.g, 'ganados')}${num(f.e, 'empates')}${num(f.p, 'perdidos')}${num(`${f.kf}-${f.kc}`, 'KO')}</div>
      <div class="hueste12">${gente}</div>
      <div class="cara12 luz12">${duelo}</div></div>
    <div class="abs pie12">${S.g === idx && disponible(e, 'estrategia') ? '<button class="btn azu" data-a="ir:estrategia">Analizar</button>' : ''}<button class="btn chico" data-a="tabla">${S.tabla ? 'Ver la montaña' : 'Ver la tabla'}</button></div>`, {
    quieta, clase: 'liga12', libre: true, bolsas: '', vela: 'der12',
    acciones: { ver: (i) => re({ g: +i }), tabla: () => re({ tabla: !S.tabla }), ficha: (q) => abrirFicha(scene, q, { mods: g?.mods?.[q] }) },
  });
}
