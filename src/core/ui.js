// Utilidades de interfaz compartidas por las escenas.
// Estilo «grimorio»: hojas de pergamino con marco de cuero y oro, botones de cuero y esmalte,
// todo en pixel art con una rejilla de 2×2. Los textos eligen solos la tinta que mejor se lee
// según lo que tengan debajo (pergamino, cuero o el paisaje): ver «tinta automática».
import { sfx } from './sonido.js';
import { vista } from './pantalla.js';
// Texto normal en Nunito (redondeada y muy legible); títulos grandes en Cinzel.
export const FUENTE = '"Nunito", "Segoe UI", system-ui, sans-serif';
export const FUENTE_TITULO = '"Cinzel", Georgia, serif';
// Resolución del texto: dos píxeles de letra por píxel real de pantalla, para que salga suave y nítida.
export const nitidez = () => Math.min(4, Math.max(1.5, vista.k * 2));
export const COL = {
  fondo: 0x1a1210, panel: 0xead9b2, panel2: 0xf3e6c6, borde: 0x8a6038,
  oro: 0xe8bd5e, hielo: 0x9fd0f0, vida: 0x5fae62, mana: 0x4f80d8, mal: 0xc8483e, azul: 0x6f9cff, rojo: 0xee6b6b,
  cuero: 0x5b3a26, cueroOscuro: 0x3a241a, noche: 0x241812, esmalte: 0x2f5294, verde: 0x3f7046, granate: 0x8a3030,
};
// Colores con significado. Sobre pergamino o cuero se cambian solos por su tinta equivalente.
export const HEX = { oro: '#e8bd5e', tinta: '#eef0f6', tenue: '#a9b0d0', hielo: '#9fd0f0', mal: '#ee6b6b', vida: '#5fcf8a' };

/** Algunas fuentes unen 'fi' y 'fl' en una ligadura rara: la rompemos con un carácter invisible. */
export function sinLig(s) {
  return String(s).replace(/f([il])/g, 'f\u200C$1');
}

/** Aclara (t>0) u oscurece (t<0) un color 0xRRGGBB. */
export function tono(c, t) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}
export function mezcla(a, b, t) {
  const m = (d) => Math.round(((a >> d) & 255) * (1 - t) + ((b >> d) & 255) * t) << d;
  return m(16) | m(8) | m(0);
}

// ===== Tinta automática =====
const num = (hex) => parseInt(hex.slice(1), 16);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const lum = (n) => {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
export function contraste(a, b) {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
// Tintas para pergamino y para cuero de los colores con significado
const EN_PAPEL = {
  '#eef0f6': '#38231a', '#ffffff': '#38231a', '#a9b0d0': '#6e5038', '#e8bd5e': '#8a4a12', '#9fd0f0': '#1f5688',
  '#ee6b6b': '#a32626', '#5fcf8a': '#256638', '#ff9c9c': '#a32626', '#9fc4ff': '#25529a', '#8ad0f0': '#1f5688',
  '#9aa2c8': '#6e5038', '#b8bfd8': '#6e5038', '#9aa3c0': '#6e5038', '#8a8f9c': '#6e5038', '#5c6385': '#8a6a4a', '#666c88': '#8a6a4a',
  '#6a86aa': '#4a6484', '#ff9ae0': '#a02c80', '#f6e27a': '#8a4a12', '#ffd35c': '#8a4a12', '#c8d0e0': '#56637c', '#c08a5a': '#8a4f22', '#d48af0': '#7c35a0',
};
const EN_OSCURO = { '#eef0f6': '#fdf3dc', '#a9b0d0': '#dcc8a2', '#e8bd5e': '#ffd57a', '#5c6385': '#b89f7c', '#666c88': '#b89f7c', '#9aa2c8': '#dcc8a2', '#b8bfd8': '#dcc8a2', '#9aa3c0': '#dcc8a2', '#6a86aa': '#a9c4e0' };
const memoria = new Map();
function tinta(color, fondo, grande) {
  if (typeof color !== 'string' || color[0] !== '#' || color.length !== 7) return color;
  const clave = `${color}${fondo}${grande ? 1 : 0}`;
  if (memoria.has(clave)) return memoria.get(clave);
  const claro = lum(fondo) > 0.22;
  let c = num((claro ? EN_PAPEL : EN_OSCURO)[color.toLowerCase()] || color);
  const minimo = grande ? 3.4 : 4.6;
  for (let i = 0; i < 24 && contraste(c, fondo) < minimo; i++) {
    c = claro ? mezcla(tono(c, -0.1), 0x3a1c10, 0.03) : tono(c, 0.12);
  }
  memoria.set(clave, css(c));
  return css(c);
}

/** Apunta en un objeto una zona de color (en coordenadas suyas) para que los textos de encima la conozcan. */
export function zona(o, x, y, w, h, color) {
  (o.zonas ||= []).push([x, y, w, h, color]);
  if (o.clear && !o.limpiaZonas) {
    o.limpiaZonas = true;
    const clear = o.clear.bind(o);
    o.clear = () => { o.zonas = []; return clear(); };
  }
  return o;
}

const colaDe = new WeakMap();
/** Antes de pintar cada fotograma se resuelve la tinta de los textos nuevos o cambiados. */
function encolar(scene, t) {
  let cola = colaDe.get(scene);
  if (!cola) {
    cola = new Set();
    colaDe.set(scene, cola);
    const resolver = () => { if (cola.size) { resolverTintas(scene, cola); cola.clear(); } };
    scene.events.on('prerender', resolver);
    scene.events.once('shutdown', () => { scene.events.off('prerender', resolver); colaDe.delete(scene); });
  }
  cola.add(t);
}

function resolverTintas(scene, cola) {
  const zonas = [];
  const visitar = (o, ox, oy, sx, sy, alfa, oculto = false) => {
    if (!o.visible && !oculto) {
      // Lo escondido también se entinta (por si aparece luego), pero no cuenta como fondo de lo demás
      const n = zonas.length;
      visitar(o, ox, oy, sx, sy, alfa, true);
      zonas.length = n;
      return;
    }
    const x = ox + (o.x || 0) * sx, y = oy + (o.y || 0) * sy, ex = sx * (o.scaleX ?? 1), ey = sy * (o.scaleY ?? 1);
    const a = alfa * (o.alpha ?? 1);
    if (o.list) { for (const h of o.list) visitar(h, x, y, ex, ey, a, oculto); return; }
    if (o.zonas) for (const z of o.zonas) zonas.push([x + z[0] * ex, y + z[1] * ey, x + (z[0] + z[2]) * ex, y + (z[1] + z[3]) * ey, z[4]]);
    else if (o.type === 'Rectangle' && (o.fillAlpha ?? 1) * (o.alpha ?? 1) > 0.6) {
      const x0 = x - o.width * ex * o.originX, y0 = y - o.height * ey * o.originY;
      zonas.push([x0, y0, x0 + o.width * ex, y0 + o.height * ey, o.fillColor]);
    } else if (cola.has(o)) {
      const cx = x + o.width * ex * (0.5 - o.originX), cy = y + o.height * ey * (0.5 - o.originY);
      let z = null;
      for (let i = zonas.length - 1; i >= 0; i--) {
        const q = zonas[i];
        if (cx >= q[0] && cx <= q[2] && cy >= q[1] && cy <= q[3]) { z = q; break; }
      }
      teñir(o, z ? z[4] : null);
    }
  };
  for (const o of scene.children.list) visitar(o, 0, 0, 1, 1, 1);
}

function teñir(t, fondo) {
  const size = parseInt(t.style.fontSize, 10) || 16;
  if (fondo === null) {
    // Sobre el paisaje: tinta clara con contorno oscuro
    const c = EN_OSCURO[t.colorBase?.toLowerCase?.()] || t.colorBase;
    if (size < 24 && !t.sinPlaca && !t.placa && t.text) {
      // Los textos sueltos llevan una placa oscura para leerse sobre cualquier paisaje
      const px = 10, py = size < 16 ? 4 : 6;
      t.placa = true;
      t.x += px * (2 * t.originX - 1) * t.scaleX;
      t.y += py * (2 * t.originY - 1) * t.scaleY;
      if (t.trazoPropio) t.style.setStroke('#20120c', 0);
      t.setPadding(px, py);
      t.style.setBackgroundColor('rgba(38,22,14,0.8)');
    } else if (!t.trazoPropio && !t.placa) t.style.setStroke('#20120c', Math.max(4, Math.round(size / 5)));
    t.ponerColor(c);
    return;
  }
  if (t.style.strokeThickness && (!t.trazoPropio || lum(fondo) > 0.22)) t.style.setStroke('#20120c', 0);
  t.ponerColor(tinta(t.colorBase, fondo, size >= 22));
}

export function texto(scene, x, y, s, size = 16, color = HEX.tinta, extra = {}) {
  const titulo = size >= 26;
  const t = scene.add.text(x, y, sinLig(s), {
    fontFamily: titulo ? FUENTE_TITULO : FUENTE, fontStyle: '700',
    fontSize: `${size}px`, color, resolution: nitidez(), ...extra,
  });
  const setText = t.setText.bind(t);
  t.setText = (v) => setText(Array.isArray(v) ? v.map(sinLig) : sinLig(v));
  t.trazoPropio = !!extra.strokeThickness;
  t.sinPlaca = !!extra.sinPlaca;
  t.colorBase = color;
  t.ponerColor = (c) => { if (t.style.color !== c || t.trazoCambiado !== t.style.strokeThickness) { t.trazoCambiado = t.style.strokeThickness; t.style.setFill(c); } };
  t.setColor = (c) => { if (c !== t.colorBase) { t.colorBase = c; encolar(scene, t); } return t; };
  t.reentintar = () => { encolar(scene, t); return t; };
  encolar(scene, t);
  return t;
}

// ===== Marcos =====
export const P_UI = 2;
const lados = (g, x, y, w, h, t) => g.fillRect(x, y, w, t).fillRect(x, y + h - t, w, t).fillRect(x, y + t, t, h - 2 * t).fillRect(x + w - t, y + t, t, h - 2 * t);
const forma = (g, x, y, w, h, c, a, k) => {
  // Rectángulo con las esquinas escalonadas en k píxeles de interfaz
  g.fillStyle(c, a);
  for (let i = 0; i < k; i++) {
    const d = (k - i) * P_UI;
    g.fillRect(x + d, y + i * P_UI, w - 2 * d, P_UI).fillRect(x + d, y + h - (i + 1) * P_UI, w - 2 * d, P_UI);
  }
  g.fillRect(x, y + k * P_UI, w, h - 2 * k * P_UI);
};
const azar = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const esClaro = (c) => lum(c) > 0.22;
/** Los colores oscuros del estilo antiguo pasan a los materiales nuevos. */
const MATERIAL = { 0x3a3218: COL.esmalte, 0x2a3a2a: COL.verde, 0x315544: COL.verde, 0x22344a: COL.cuero, 0x663344: COL.granate, 0x3a1e28: 0xe9c4ae, 0x24203a: COL.panel2, 0x1c2a3a: 0xe2cfa2 };
/** Fila destacada dentro de una hoja de pergamino. */
export const FILA = 0xf2cf7c;
export const material = (c) => MATERIAL[c] ?? c;

/**
 * Hoja de pergamino (o de cuero, si el relleno es oscuro) con marco de pixel art.
 * Los paneles grandes llevan cantoneras de oro; los pequeños, un marco fino.
 */
export function marco(g, x, y, w, h, fill, borde, alpha = 1, liso = false) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const P = P_UI;
  fill = material(fill);
  const a = alpha >= 0.85 ? 1 : alpha;
  const grande = !liso && w >= 230 && h >= 100;
  const claro = esClaro(fill);
  const cuero = borde === COL.borde ? COL.cuero : mezcla(borde, 0x4a2a18, 0.18);
  // Sombra que proyecta sobre el fondo
  g.fillStyle(0x120a06, 0.28 * a).fillRect(x + 3 * P, y + h, w - 4 * P, 2 * P).fillRect(x + w, y + 3 * P, P, h - 3 * P);
  forma(g, x, y, w, h, 0x24130c, a, 2);
  const fino = !grande && h < 76;
  forma(g, x + P, y + P, w - 2 * P, h - 2 * P, cuero, a, 1);
  g.fillStyle(tono(cuero, 0.28), a).fillRect(x + 3 * P, y + P, w - 6 * P, P).fillRect(x + P, y + 3 * P, P, h - 6 * P);
  g.fillStyle(tono(cuero, -0.28), a).fillRect(x + 3 * P, y + h - 2 * P, w - 6 * P, P).fillRect(x + w - 2 * P, y + 3 * P, P, h - 6 * P);
  const m = grande ? 4 : h < 76 ? 2 : 3;
  if (!fino) g.fillStyle(0x24130c, a).fillRect(x + (m - 1) * P, y + (m - 1) * P, w - 2 * (m - 1) * P, h - 2 * (m - 1) * P);
  const ix = x + m * P, iy = y + m * P, iw = w - 2 * m * P, ih = h - 2 * m * P;
  g.fillStyle(fill, a).fillRect(ix, iy, iw, ih);
  zona(g, x, y, w, h, fill);
  if (claro) {
    // Bordes tostados y motas de papel viejo
    g.fillStyle(mezcla(fill, 0xa8743c, 0.3), a); lados(g, ix, iy, iw, ih, P);
    g.fillStyle(mezcla(fill, 0xb98a50, 0.16), a); lados(g, ix + P, iy + P, iw - 2 * P, ih - 2 * P, P);
    const n = Math.min(60, Math.floor((iw * ih) / 5200));
    const s = x * 3.7 + y * 1.3 + w;
    for (let i = 0; i < n; i++) {
      const mx = ix + 2 * P + Math.floor((azar(s + i) * (iw - 16 * P)) / P) * P, my = iy + 2 * P + Math.floor((azar(s + i + 99) * (ih - 6 * P)) / P) * P;
      const largo = (1 + Math.floor(azar(s + i + 7) * 7)) * P;
      g.fillStyle(i % 3 ? mezcla(fill, 0xb58a54, 0.2) : tono(fill, 0.25), a).fillRect(mx, my, largo, P);
      if (i % 4 === 0) g.fillRect(mx + P, my + P, Math.max(P, largo - 2 * P), P);
    }
    g.fillStyle(mezcla(fill, 0x9a6632, 0.42), a);
    for (const [cx, cy, dx, dy] of [[ix, iy, 1, 1], [ix + iw, iy, -1, 1], [ix, iy + ih, 1, -1], [ix + iw, iy + ih, -1, -1]]) {
      const r = (lx, ly, lw, lh) => g.fillRect(dx > 0 ? cx + lx : cx - lx - lw, dy > 0 ? cy + ly : cy - ly - lh, lw, lh);
      r(0, 0, 5 * P, P); r(0, P, 3 * P, P); r(0, 2 * P, 2 * P, P); r(0, 3 * P, P, 2 * P);
    }
  } else {
    g.fillStyle(tono(fill, 0.16), a).fillRect(ix, iy, iw, P);
    g.fillStyle(tono(fill, -0.28), a).fillRect(ix, iy + ih - P, iw, P);
  }
  if (grande) cantoneras(g, x, y, w, h, a);
  return g;
}

/** Cantoneras de oro como las de las tapas de un grimorio. */
export function cantoneras(g, x, y, w, h, a = 1, oro = 0xd9a441) {
  const P = P_UI;
  const luz = tono(oro, 0.5), sombra = tono(oro, -0.42), linea = 0x24130c;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    const r = (c, lx, ly, lw, lh) => g.fillStyle(c, a).fillRect(dx > 0 ? cx + lx * P : cx - (lx + lw) * P, dy > 0 ? cy + ly * P : cy - (ly + lh) * P, lw * P, lh * P);
    r(linea, 0, 0, 12, 6); r(linea, 0, 0, 6, 12); r(linea, 0, 0, 8, 8);
    r(oro, 1, 1, 10, 4); r(oro, 1, 1, 4, 10); r(oro, 1, 1, 6, 6);
    r(dy > 0 ? luz : sombra, 1, 1, 10, 1); r(dx > 0 ? luz : sombra, 1, 1, 1, 10);
    r(sombra, 5, 5, 2, 1); r(sombra, 6, 4, 5, 1); r(sombra, 4, 6, 1, 5);
    r(0x2f6fc0, 2, 2, 3, 3); r(0x9fd4ff, 2, dy > 0 ? 2 : 4, 1, 1);
  }
  return g;
}

/** Panel con marco de pixel art centrado en (x, y), o con esquina en (x, y) si origen = 0. */
export function panel(scene, x, y, w, h, fill = COL.panel, borde = COL.borde, alpha = 0.95, origen = 0.5) {
  const g = scene.add.graphics({ x: Math.round(x - w * origen), y: Math.round(y - h * origen) });
  marco(g, 0, 0, w, h, fill, borde, alpha);
  return g;
}

/** Cinta de tela con las puntas dobladas, para títulos. Centrada en (x, y). */
export function cinta(scene, x, y, w, h = 44, color = COL.esmalte) {
  const g = scene.add.graphics({ x: Math.round(x - w / 2), y: Math.round(y - h / 2) });
  const P = P_UI, osc = tono(color, -0.4);
  for (const s of [0, 1]) {
    const px = (lx, lw) => (s ? w - lx - lw : lx);
    for (let i = 0; i * P < h; i++) {
      const d = Math.min(i, Math.floor(h / P) - 1 - i);
      const muesca = Math.floor(d / 1.6) * P;
      g.fillStyle(0x1c100a, 1).fillRect(px(-22 + muesca - P, 34 - muesca + P), 8 + i * P, 34 - muesca + P, P);
      if (i > 0 && (i + 1) * P < h) g.fillStyle(osc, 1).fillRect(px(-22 + muesca + P, 34 - muesca), 8 + i * P, 32 - muesca, P);
    }
  }
  forma(g, 0, 0, w, h, 0x1c100a, 1, 1);
  g.fillStyle(color, 1).fillRect(P, P, w - 2 * P, h - 2 * P);
  g.fillStyle(tono(color, 0.22), 1).fillRect(P, P, w - 2 * P, P);
  g.fillStyle(tono(color, -0.25), 1).fillRect(P, h - 3 * P, w - 2 * P, 2 * P);
  g.fillStyle(0xe2b04a, 1).fillRect(P, 3 * P, w - 2 * P, P).fillRect(P, h - 5 * P, w - 2 * P, P);
  zona(g, 0, 0, w, h, color);
  return g;
}

/** Línea divisoria con un rombo en el centro. */
export function separador(scene, x, y, w, color = 0xb98a4a) {
  const g = scene.add.graphics({ x: Math.round(x), y: Math.round(y) });
  const P = P_UI, m = Math.round(w / 2 / P) * P;
  g.fillStyle(color, 0.9).fillRect(0, 0, m - 5 * P, P).fillRect(m + 5 * P, 0, w - m - 5 * P, P);
  g.fillRect(m - P, -2 * P, 2 * P, 5 * P).fillRect(m - 2 * P, -P, 4 * P, 3 * P).fillRect(m - 3 * P, 0, 6 * P, P);
  return g;
}

/** Botón de cuero o esmalte con ribete. Devuelve un contenedor con .rect y .label. */
export function boton(scene, x, y, w, h, label, onClick, opts = {}) {
  const { stroke, color = HEX.tinta, size = 18 } = opts;
  let fill = material(opts.fill ?? COL.cuero);
  // Los botones muy altos con relleno claro son cartas de pergamino; el resto, de cuero
  const papel = esClaro(fill) && (opts.papel || h >= 110);
  if (esClaro(fill) && !papel) fill = COL.cuero;
  const principal = fill === COL.esmalte;
  const c = scene.add.container(x, y);
  // El rectángulo solo recoge el ratón; lo que se ve es el marco pixelado.
  const r = scene.add.rectangle(0, 0, w, h, 0x000000, 0.001);
  const g = scene.add.graphics();
  const t = texto(scene, 0, 0, label, size, color, { align: 'center', wordWrap: { width: w - 12 } }).setOrigin(0.5);
  // Icono de pixel art opcional a la izquierda (clave de textura de core/iconos.js)
  let ico = null;
  if (opts.icono) {
    const esc = opts.escalaIcono || 1;
    ico = scene.add.image(-w / 2 + 12 + 18 * esc, 0, opts.icono).setScale(esc);
    t.setOrigin(0, 0.5).setX(-w / 2 + 18 + 36 * esc);
  }
  let encima = false, pulsado = false;
  const P = P_UI;
  const pintar = () => {
    const vivo = c.activo;
    const luz = encima && vivo;
    const ribete = luz ? 0xffe29a : c.borde ?? stroke ?? (principal ? 0xe2b04a : [COL.cuero, 0x4a2f20].includes(fill) ? 0xa87646 : mezcla(tono(fill, 0.35), 0xd9a441, 0.3));
    const f = vivo ? (luz ? tono(fill, 0.14) : fill) : mezcla(fill, 0x8c7a66, 0.45);
    const x0 = Math.round(-w / 2), y0 = Math.round(-h / 2);
    g.clear();
    if (papel) { marco(g, x0, y0, w, h, luz ? 0xfff6dc : fill, luz ? COL.oro : c.borde ?? COL.borde); return; }
    zona(g, x0, y0, w, h, f);
    g.fillStyle(0x120a06, 0.3).fillRect(x0 + 2 * P, y0 + h, w - 4 * P, P);
    forma(g, x0, y0, w, h, 0x1c100a, 1, 2);
    forma(g, x0 + P, y0 + P, w - 2 * P, h - 2 * P, vivo ? ribete : mezcla(ribete, 0x8c7a66, 0.6), 1, 1);
    g.fillStyle(0x1c100a, 0.55).fillRect(x0 + 2 * P, y0 + 2 * P, w - 4 * P, h - 4 * P);
    g.fillStyle(f, 1).fillRect(x0 + 3 * P, y0 + 3 * P, w - 6 * P, h - 6 * P);
    g.fillStyle(tono(f, pulsado ? -0.25 : 0.2), 1).fillRect(x0 + 3 * P, y0 + 3 * P, w - 6 * P, P);
    g.fillStyle(tono(f, pulsado ? 0.08 : -0.24), 1).fillRect(x0 + 3 * P, y0 + h - 5 * P, w - 6 * P, 2 * P);
    if (h >= 30 && w >= 90) {
      // Remaches de oro en las esquinas
      const rem = vivo ? (luz ? 0xfff0c0 : principal || c.borde ? 0xf2cf7a : 0xc79a5c) : 0x9c8a72;
      g.fillStyle(rem, 1);
      for (const rx of [x0 + 4 * P, x0 + w - 5 * P]) for (const ry of [y0 + 4 * P, y0 + h - 6 * P]) g.fillRect(rx, ry, P, P);
    }
    for (const o of [t, ico]) if (o) o.y = pulsado ? 2 : 0;
  };
  c.add(ico ? [g, r, ico, t] : [g, r, t]);
  c.setSize(w, h);
  r.setInteractive({ useHandCursor: true });
  c.activo = true;
  r.on('pointerover', () => { encima = true; pintar(); });
  r.on('pointerout', () => { encima = false; pulsado = false; pintar(); });
  r.on('pointerup', () => { pulsado = false; pintar(); });
  r.on('pointerdown', () => {
    if (!c.activo) return;
    pulsado = true; pintar();
    if (opts.sonido !== false) sfx(opts.sonido || 'ok');
    onClick();
  });
  c.rect = r;
  c.label = t;
  c.setActivo = (v) => { c.activo = v; c.setAlpha(v ? 1 : 0.72); pintar(); t.reentintar(); return c; };
  c.setBorde = (col) => { c.borde = col; pintar(); return c; };
  pintar();
  return c;
}

/** Barra con canal oscuro, relleno con brillo y muescas. */
export function barra(g, x, y, w, h, frac, color, fondo = 0x2a1a12) {
  const v = Math.max(0, Math.min(1, frac)) * w;
  g.fillStyle(fondo, 1).fillRect(x, y, w, h);
  g.fillStyle(color, 1).fillRect(x, y, v, h);
  if (h >= 6 && v > 0) {
    g.fillStyle(tono(color, 0.35), 1).fillRect(x, y, v, 2);
    g.fillStyle(tono(color, -0.3), 1).fillRect(x, y + h - 2, v, 2);
  }
}

/** Barra grande con marco, para paneles. */
export function barraMarco(g, x, y, w, h, frac, color) {
  g.fillStyle(0x24130c, 1).fillRect(x - 4, y - 2, w + 8, h + 4).fillRect(x - 2, y - 4, w + 4, h + 8);
  g.fillStyle(0xb98a4a, 1).fillRect(x - 2, y - 2, w + 4, h + 4);
  barra(g, x, y, w, h, frac, color);
}
