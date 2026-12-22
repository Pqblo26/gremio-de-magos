// Mapa vivo del Viaje: el camino de las cuatro eras con sus banderas, viajeros que van y vienen,
// el paso de las horas y la estación, que cambia con los años de viaje.
import { pintar, t, urlSprite } from './capa.js';
import { escenario, humo, nubes, pajaros } from './escenario.js';
import { fondo } from '../core/fondos.js';
import { ERAS, ETAPAS_POR_ERA } from '../core/viaje.js';

const CAMINO = [[30, 172], [50, 206], [76, 238], [112, 262], [166, 252], [204, 228], [222, 200], [246, 190], [286, 190], [318, 160], [346, 148], [396, 131], [432, 122], [456, 140], [472, 170], [522, 174], [546, 168], [590, 174], [632, 172], [646, 148], [650, 126]];
const LARGO = CAMINO.slice(1).map((p, i) => Math.hypot(p[0] - CAMINO[i][0], p[1] - CAMINO[i][1])), TOTAL = LARGO.reduce((a, b) => a + b);
/** Punto del camino (0 = salida, 1 = Aureole) y si ahí se camina hacia la derecha. */
function punto(f) {
  let d = f * TOTAL;
  for (let i = 0; i < LARGO.length; i++) { if (d <= LARGO[i]) { const q = d / LARGO[i], a = CAMINO[i], b = CAMINO[i + 1]; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, b[0] >= a[0]]; } d -= LARGO[i]; }
  return [...CAMINO.at(-1), true];
}
const N = ERAS.length * ETAPAS_POR_ERA, parada = (i) => .1 + Math.max(0, Math.min(N - 1, i)) / (N - 1) * .9;
const LUCES = [[178, 122], [28, 160], [40, 195], [392, 165], [420, 172], [360, 122], [342, 262], [392, 264], [440, 258], [402, 110], [592, 152], [642, 202], [586, 196], [652, 62], [648, 96], [726, 162], [730, 186], [720, 204], [752, 212], [245, 190], [545, 176]].map(([x, y]) => [x, y, 22]);
const HOJA = { carro: 64, peregrino: 32, jinete: 32, maga: 32 }, HOJAS = {};
const hoja = (n) => { if (!HOJAS[n]) { HOJAS[n] = new Image(); HOJAS[n].src = `assets/viajeros/${n}.png`; } return HOJAS[n]; };
const GENTE = [['carro', .12, 1, .0055, 9], ['jinete', .62, -1, .014, 13], ['peregrino', .3, 1, .0045, 8], ['maga', .78, -1, .005, 9], ['peregrino', .9, 1, .004, 8], ['carro', .46, -1, .005, 9], ['maga', .2, 1, .006, 10]];
function viajeros(x, s) {
  GENTE.map(([n, f0, d, v, fps]) => { const f = (((f0 + d * s * v) % 1) + 1) % 1, [a, b, der] = punto(f); return { n, a, b, d: d > 0 ? der : !der, fps, al: Math.min(1, f * 30, (1 - f) * 30) }; }).sort((p, q) => p.b - q.b).forEach((o) => {
    const w = HOJA[o.n], im = hoja(o.n);
    if (!im.complete || !im.naturalWidth) return;
    x.save(); x.globalAlpha = o.al * .35; x.fillStyle = '#0a0818'; x.fillRect(Math.round(o.a - w * .3), Math.round(o.b), Math.round(w * .6), 2);
    x.globalAlpha = o.al; x.translate(Math.round(o.a), Math.round(o.b) + 2); if (!o.d) x.scale(-1, 1);
    x.drawImage(im, Math.floor(s * o.fps) % 8 * w, 0, w, 32, -w / 2, -32, w, 32); x.restore();
  });
}
const ESTACION = [['Verano', ''], ['Otoño', 'oto'], ['Invierno', 'inv'], ['Primavera', 'pri']], CLIMA = { pri: 'flores', oto: 'hojas', inv: 'nieve' };
let hora = .42; // el día sigue por donde iba al volver a abrir el mapa

/** viaje = { de, a } si el grupo está caminando; alLlegar se llama al terminar o al pulsar. */
export function mostrarMundo(scene, e, viaje, { alLlegar, alVolver }) {
  const aqui = e.era * ETAPAS_POR_ERA + e.etapa, [est, u] = ESTACION[e.anos % 4];
  let f = parada(viaje ? viaje.de : Math.min(aqui, N - 1)), hecho = false;
  const meta = parada(viaje ? viaje.a : aqui), ritmo = Math.max(.02, Math.abs(meta - f)) / 1.7;
  const reloj = (x, s, dt, esc) => {
    hora = (hora + dt / 48) % 1;
    const h = Math.cos(hora * 6.283); esc.u.noche = Math.max(0, Math.min(1, h * .95 + .32));
    esc.clima = CLIMA[u] || (esc.u.noche > .6 ? 'luciernagas' : null);
  };
  const senda = (x, s) => { x.fillStyle = '#fff6d8'; for (let i = 0; i < TOTAL; i += 9) { const q = i / TOTAL, [a, b] = punto(q); x.globalAlpha = q < f ? .95 : .3 + .5 * (((q * 6 - s * .8) % 1 + 1) % 1 > .75); if (q < f) x.fillStyle = '#ffd447'; else x.fillStyle = '#fff6d8'; x.fillRect(Math.round(a), Math.round(b), 2, 2); } x.globalAlpha = 1; };
  fondo(scene, 'mundo', { clima: null, luces: LUCES, [u || 'tinte']: u ? 1 : 0, capas: [senda, viajeros, humo([[176, 112], [404, 96], [340, 250], [440, 244], [598, 142], [734, 152], [724, 194], [408, 150]]), nubes(5, 768, 340), pajaros(768, 60), reloj] });
  const fin = () => { if (hecho) return; hecho = true; alLlegar?.(); };
  const pin = Array.from({ length: N }, (_, i) => {
    const [x, y] = punto(parada(i)), era = ERAS[i / ETAPAS_POR_ERA | 0], jefe = i % ETAPAS_POR_ERA === ETAPAS_POR_ERA - 1, pasado = i < (viaje ? viaje.a : aqui), [w, h] = jefe ? [22, 29] : [25, 31];
    return `<span class="hito ${pasado || i === aqui ? 'hecho' : 'lejos'} ${jefe ? 'jefe' : ''} ${i === aqui ? 'aqui' : ''}" style="--e:${jefe ? 1.1 : .55};left:${x / 7.68}%;top:${y / 3.4}%;z-index:${y | 0}"><i class="px" style="--w:${w};--h:${h};background-image:url(assets/viajeros/${jefe ? 'jefe' : 'bandera'}.png)"></i><span>${t(jefe ? era.jefe.nombre : `Parada ${i % ETAPAS_POR_ERA + 1}`)}</span></span>`;
  }).join('') + `<div class="muneco" id="yo" style="--z:.625;z-index:400;background-image:url(${urlSprite(e.grupo[0]?.id || 'frieren_inicio')})"></div>`;
  pintar(scene, `<div class="chips"><b class="tit" style="font-size:5rem">Viaje al norte</b><span class="chip">Año ${e.anos}</span><span class="chip">${est}</span>${viaje ? '' : '<button class="btn chico" style="margin-left:auto" data-a="volver">Volver</button>'}</div>
    <div class="abs eras">${ERAS.map((era, i) => `<div class="panel ${i === e.era ? 'aqui' : ''}"><b class="t">${t(era.nombre)}</b><small>${i < e.era ? 'Vencido' : 'Jefe'}: ${t(era.jefe.nombre)}</small></div>`).join('')}</div>
    ${viaje ? '<small class="abs pie" style="color:#fff">Pulsa para continuar</small>' : ''}`, { pin, clase: 'mundo', acciones: { volver: () => alVolver?.(), fuera: () => viaje && fin() } });
  const yo = document.getElementById('yo');
  escenario().capas.push((x, s, dt, esc) => {
    const d = meta - f, anda = Math.abs(d) > .0005;
    if (anda) f += Math.sign(d) * Math.min(Math.abs(d), dt * ritmo);
    const [a, b, der] = punto(f);
    Object.assign(yo.style, { left: `${a / 7.68}%`, top: `${(b + 2) / 3.4}%`, scale: der ? '1 1' : '-1 1', marginTop: anda ? `${-Math.abs(Math.sin(s * 9)) * 3 * esc.k}px` : 0 });
    if (viaje && !anda && !hecho) { yo.dataset.t = (+yo.dataset.t || 0) + dt; if (+yo.dataset.t > .5) fin(); }
  });
}
