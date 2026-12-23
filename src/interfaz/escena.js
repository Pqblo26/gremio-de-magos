// La animación entera de un personaje a toda pantalla: es su Ulti en los combates por turnos.
// Sale la primera vez que cada uno la usa en el combate. Se salta pulsando y va a la velocidad elegida.
import { DATA, esDeLaObra } from '../core/data.js';
import { capaVisible, t, nombre } from './capa.js';

const COLLABS = 'ais arisu bell grid hestia hisako jishuka komaro kousuke lily ludivine margaret mirabelle nanami rein ryu satoko satomi shinpei tan ume yukine yura'.split(' ');
const VARIANTES = 'frieren_navidad fern_navidad stark_navidad himmel_navidad aura_navidad ubel_ano_nuevo flamme_ano_nuevo frieren_ano_nuevo laufen_ano_nuevo sein_ano_nuevo'.split(' ');
/** Personajes con dos versiones: la cara rara del anime (la de siempre) y la normal. */
export const CON_CARA = ['rein', 'lily', 'margaret', 'mirabelle'];
const guardado = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const caraNormal = (id) => CON_CARA.includes(id) && (guardado('gremio_caras') || '').split(',').includes(id);
export function cambiarCara(id) {
  const l = (guardado('gremio_caras') || '').split(',').filter(Boolean);
  localStorage.setItem('gremio_caras', (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]).join());
}
export const ultisEnteras = () => guardado('gremio_ultis') !== '0';
export const cambiarUltis = () => localStorage.setItem('gremio_ultis', ultisEnteras() ? '0' : '1');

/** Ruta de la escena de un personaje, o null si aún no tiene. */
export function rutaEscena(id) {
  const c = DATA.personajes[id];
  const k = esDeLaObra(c) ? (DATA.animaciones[c.base] ? c.base : null) : COLLABS.includes(id) || VARIANTES.includes(id) ? id : null;
  return k && `assets/ataques/${k}${caraNormal(k) ? '_normal' : ''}.webp`;
}

const bajadas = new Map();
/** Descarga la escena por adelantado, para que la Ulti no espere. */
export function bajarEscena(id) {
  const ruta = rutaEscena(id);
  if (!ruta) return Promise.resolve(null);
  if (!bajadas.has(ruta)) {
    if (bajadas.size > 11) bajadas.delete(bajadas.keys().next().value);
    bajadas.set(ruta, fetch(ruta).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((b) => { if (!b) bajadas.delete(ruta); return b; }));
  }
  return bajadas.get(ruta);
}

/** Duración total de un WebP animado, leyendo sus trozos ANMF. */
export function duracion(buf) {
  const v = new DataView(buf);
  let p = 12, ms = 0;
  while (p + 8 <= v.byteLength) {
    const largo = v.getUint32(p + 4, true);
    if (v.getUint32(p) === 0x414e4d46) ms += v.getUint8(p + 20) | (v.getUint8(p + 21) << 8) | (v.getUint8(p + 22) << 16);
    p += 8 + largo + (largo & 1);
  }
  return ms;
}

/** Pone la escena. Termina cuando acaba o cuando se pulsa. Devuelve false si no se ha podido ver. */
export async function verEscena(id, { velocidad = () => 1, espejo = false, titulo = '', viva = () => true } = {}) {
  const buf = await Promise.race([bajarEscena(id), new Promise((r) => setTimeout(r, 1500))]);
  if (!buf || !viva()) return false;
  const capa = capaVisible(), v = document.createElement('div');
  v.className = 'escena8';
  v.innerHTML = `<div class="${espejo ? 'esp' : ''}"><canvas class="px"></canvas></div><b class="t">${t(titulo)}<small>${t(nombre(id))}</small></b><i class="t">Pulsa para saltar</i>`;
  capa.raiz.append(v);
  let fin = false, acabar;
  const salto = new Promise((r) => { acabar = () => { fin = true; r(); }; });
  const tecla = (e) => { if (document.querySelector('.ventana7')) return; e.preventDefault(); e.stopImmediatePropagation(); acabar(); };
  v.addEventListener('pointerdown', (e) => { e.stopPropagation(); acabar(); });
  addEventListener('keydown', tecla, true);
  const espera = (ms) => Promise.race([new Promise((r) => setTimeout(r, ms)), salto]);
  let deco = null;
  try {
    if (!('ImageDecoder' in window)) throw new Error('sin decodificador');
    deco = new ImageDecoder({ data: buf.slice(0), type: 'image/webp' });
    await deco.tracks.ready;
    const n = deco.tracks.selectedTrack.frameCount, cv = v.querySelector('canvas'), c = cv.getContext('2d');
    let toca = performance.now(), sig = deco.decode({ frameIndex: 0 });
    for (let i = 0; i < n && !fin && viva(); i++) {
      const { image } = await sig, ms = (image.duration || 40000) / 1000 / velocidad();
      if (i + 1 < n) { sig = deco.decode({ frameIndex: i + 1 }); sig.catch(() => {}); }
      // Si el navegador no llega, se saltan cuadros en vez de alargar la escena
      if (performance.now() - toca < ms || i === n - 1) { if (!i) { cv.width = image.displayWidth; cv.height = image.displayHeight; } c.drawImage(image, 0, 0); }
      image.close(); toca += ms;
      const falta = toca - performance.now();
      if (falta > 2) await espera(falta); else if (falta < -250) toca = performance.now();
    }
  } catch {
    // Sin ese decodificador se ve como imagen, a velocidad normal
    if (!fin) {
      const url = URL.createObjectURL(new Blob([buf], { type: 'image/webp' })), img = new Image();
      img.className = 'px'; img.src = url; v.querySelector('canvas').replaceWith(img);
      await espera(duracion(buf)); URL.revokeObjectURL(url);
    }
  }
  try { deco?.close(); } catch { /* ya estaba cerrado */ }
  removeEventListener('keydown', tecla, true); v.remove(); capa.soltar();
  return true;
}
