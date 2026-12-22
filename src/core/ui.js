// Utilidades de interfaz compartidas por las escenas.
// Estilo «cielo»: paneles crema con borde de tinta grueso y sombra dura, colores vivos con un
// significado fijo (verde = adelante, amarillo = elegido, azul = información, rojo = rival) y la
// letra pixel «Grimorio» en títulos y botones; «Grimorio Lisa» en atributos, hechizos y premios. Las descripciones van en Nunito.
// Los textos eligen solos la tinta que mejor se lee según lo que tengan debajo: ver «tinta automática».
import { sfx } from './sonido.js';
import { vista, SOBRA } from './pantalla.js';
export const FUENTE = '"Nunito", "Segoe UI", system-ui, sans-serif';
export const FUENTE_DATO = '"Grimorio Lisa", "Nunito", system-ui, sans-serif';
export const FUENTE_TITULO = '"Grimorio", "Nunito", system-ui, sans-serif';
// Resolución del texto: dos píxeles de letra por píxel real de pantalla, para que salga suave y nítida.
export const nitidez = () => Math.min(4, Math.max(1.5, vista.k * 2));
/** Tinta de todos los contornos. */
export const TINTA = 0x2a2042;
export const COL = {
  fondo: 0x2a2042, panel: 0xfff6e0, panel2: 0xfffbf0, borde: 0x2a2042,
  oro: 0xffc93c, hielo: 0x7fc4f5, vida: 0x5fd35a, mana: 0x4aa3f0, mal: 0xef5a66, azul: 0x4aa3f0, rojo: 0xef5a66,
  cuero: 0xfff6e0, cueroOscuro: 0x3a2d63, noche: 0x2a2042, esmalte: 0x4aa3f0, verde: 0x63d14f, granate: 0xef5a66, elegido: 0xffc93c,
};
// Colores con significado. Sobre un panel se cambian solos por su tinta equivalente.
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
// Tintas para paneles claros y para superficies oscuras de los colores con significado
const EN_PAPEL = {
  '#eef0f6': '#2a2042', '#ffffff': '#2a2042', '#a9b0d0': '#6b5d86', '#e8bd5e': '#2a2042', '#9fd0f0': '#1f62a8',
  '#ee6b6b': '#c02c40', '#5fcf8a': '#24783a', '#ff9c9c': '#c02c40', '#9fc4ff': '#2a5ab0', '#8ad0f0': '#1f62a8',
  '#9aa2c8': '#6b5d86', '#b8bfd8': '#6b5d86', '#9aa3c0': '#6b5d86', '#8a8f9c': '#6b5d86', '#5c6385': '#7a6c94', '#666c88': '#7a6c94',
  '#6a86aa': '#54719a', '#ff9ae0': '#b02c8c', '#f6e27a': '#9a5a08', '#ffd35c': '#9a5a08', '#c8d0e0': '#5c6884', '#c08a5a': '#9a5524', '#d48af0': '#7c35b0',
};
const EN_OSCURO = { '#eef0f6': '#ffffff', '#a9b0d0': '#d6cdf0', '#e8bd5e': '#ffd447', '#5c6385': '#b6abd6', '#666c88': '#b6abd6', '#9aa2c8': '#d6cdf0', '#b8bfd8': '#d6cdf0', '#9aa3c0': '#d6cdf0', '#6a86aa': '#a9c4e0' };
const memoria = new Map();
function tinta(color, fondo, grande) {
  if (typeof color !== 'string' || color[0] !== '#' || color.length !== 7) return color;
  const clave = `${color}${fondo}${grande ? 1 : 0}`;
  if (memoria.has(clave)) return memoria.get(clave);
  const claro = lum(fondo) > 0.22;
  let c = num((claro ? EN_PAPEL : EN_OSCURO)[color.toLowerCase()] || color);
  const minimo = grande ? 3.4 : 4.6;
  for (let i = 0; i < 24 && contraste(c, fondo) < minimo; i++) {
    c = claro ? mezcla(tono(c, -0.1), TINTA, 0.03) : tono(c, 0.12);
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
    if (size < 24 && !t.sinPlaca && !t.placa && t.text) {
      // Los textos sueltos van en una plaquita crema para leerse sobre cualquier paisaje
      const px = 12, py = size < 16 ? 4 : 6;
      t.placa = true;
      t.x += px * (2 * t.originX - 1) * t.scaleX;
      t.y += py * (2 * t.originY - 1) * t.scaleY;
      t.style.setStroke('#2a2042', 0);
      t.setPadding(px, py);
      t.style.setBackgroundColor('#fff6e0');
    }
    if (t.placa) { t.ponerColor(tinta(t.colorBase, COL.panel, size >= 22)); return; }
    // Los títulos, sobre el paisaje: letra clara con contorno grueso de tinta
    const c = EN_OSCURO[t.colorBase?.toLowerCase?.()] || t.colorBase;
    if (!t.trazoPropio) {
      const g = Math.max(6, Math.round(size / 3.4));
      t.style.setStroke('#2a2042', g);
      t.setShadow(0, Math.round(size / 9), '#2a2042', 0, true, false);
      t.setPadding(0, 0, 0, Math.round(size / 8));
    }
    t.ponerColor(c);
    return;
  }
  if (t.style.strokeThickness && (!t.trazoPropio || lum(fondo) > 0.22)) { t.style.setStroke('#2a2042', 0); if (!t.trazoPropio) t.setShadow(0, 0, '#000', 0, false, false); }
  t.ponerColor(tinta(t.colorBase, fondo, size >= 22));
}

/** Letra pixel para lo que se lee de un vistazo (títulos, nombres); `dato: true` pone Grimorio Lisa en negrita (hechizos) y `dato: 'fino'` sin ella (atributos); Nunito para las frases. */
const esRotulo = (s, size, color) => String(s).length <= 46 && (size >= 18 || color === HEX.oro);

export function texto(scene, x, y, s, size = 16, color = HEX.tinta, extra = {}) {
  const { pixel, dato, ...estilo } = extra;
  const titulo = !dato && (pixel ?? (size >= 26 || esRotulo(s, size, color)));
  if (dato) size += 2; else if (titulo && size < 26) size += 1;
  const t = scene.add.text(x, y, sinLig(s), {
    fontFamily: dato ? FUENTE_DATO : titulo ? FUENTE_TITULO : FUENTE, fontStyle: titulo || dato === 'fino' ? '400' : '700',
    fontSize: `${size}px`, color, resolution: nitidez(), ...estilo,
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
const B = 4; // grosor del borde de tinta
/** Rectángulo de tinta con las cuatro esquinas mordidas, como un borde de pixel art. */
const contorno = (g, x, y, w, h, c = TINTA, a = 1, b = B) => g.fillStyle(c, a).fillRect(x + b, y, w - 2 * b, h).fillRect(x, y + b, b, h - 2 * b).fillRect(x + w - b, y + b, b, h - 2 * b);

const esClaro = (c) => lum(c) > 0.22;
/** Los colores del estilo antiguo pasan a los nuevos según lo que significaban. */
const MATERIAL = {
  0x3a3218: COL.verde, 0x2a3a2a: 0xdff5cf, 0x315544: COL.elegido, 0x22344a: COL.azul, 0x663344: COL.granate, 0x3a1e28: 0xffdcdc,
  0x24203a: COL.panel, 0x1c2a3a: 0xe3f1fc, 0x4a2f20: COL.panel, 0x3a1f4a: 0xf3dcff, 0xcdb892: COL.panel,
};
/** Fila destacada dentro de un panel. */
export const FILA = 0xffe28a;
export const material = (c) => MATERIAL[c] ?? c;

/** Panel crema con borde de tinta, sombra dura y canto inferior. Un borde de color (rareza, elegido) va por dentro. */
export function marco(g, x, y, w, h, fill, borde, alpha = 1, liso = false) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  fill = material(fill);
  const a = alpha >= 0.85 ? 1 : alpha;
  const grande = !liso && w >= 200 && h >= 76, s = grande ? 7 : 4;
  g.fillStyle(TINTA, 0.34 * a).fillRect(x + B, y + h, w - 2 * B, s).fillRect(x, y + h - B, B, s).fillRect(x + w - B, y + h - B, B, s);
  contorno(g, x, y, w, h, TINTA, a);
  g.fillStyle(fill, a).fillRect(x + B, y + B, w - 2 * B, h - 2 * B);
  const canto = h >= 60 ? 6 : 4;
  g.fillStyle(esClaro(fill) ? mezcla(fill, 0xd9b566, 0.36) : tono(fill, -0.24), a).fillRect(x + B, y + h - B - canto, w - 2 * B, canto);
  if (borde !== undefined && borde !== COL.borde && borde !== TINTA) {
    const t = h < 60 ? 3 : 4, i = B;
    g.fillStyle(borde, a).fillRect(x + i, y + i, w - 2 * i, t).fillRect(x + i, y + h - i - t, w - 2 * i, t).fillRect(x + i, y + i, t, h - 2 * i).fillRect(x + w - i - t, y + i, t, h - 2 * i);
  }
  zona(g, x, y, w, h, fill);
  return g;
}

/** Panel centrado en (x, y), o con esquina en (x, y) si origen = 0. */
export function panel(scene, x, y, w, h, fill = COL.panel, borde = COL.borde, alpha = 0.95, origen = 0.5) {
  const g = scene.add.graphics({ x: Math.round(x - w * origen), y: Math.round(y - h * origen) });
  marco(g, 0, 0, w, h, fill, borde, alpha);
  return g;
}

/** Banda crema de lado a lado para la cabecera de una pantalla: de arriba hasta la altura `hasta`. */
export function banda(scene, hasta) {
  const g = scene.add.graphics(), { x, y, w } = SOBRA;
  g.fillStyle(TINTA, 0.28).fillRect(x, hasta, w, 6);
  g.fillStyle(TINTA, 1).fillRect(x, y, w, hasta - y).fillStyle(COL.panel, 1).fillRect(x, y, w, hasta - 4 - y).fillStyle(0xe6cf9c, 1).fillRect(x, hasta - 10, w, 6);
  zona(g, x, y, w, hasta - y, COL.panel);
  return g;
}

/** Rótulo de color para títulos. Centrado en (x, y). */
export function cinta(scene, x, y, w, h = 44, color = COL.esmalte) {
  const g = scene.add.graphics({ x: Math.round(x - w / 2), y: Math.round(y - h / 2) });
  g.fillStyle(TINTA, 0.34).fillRect(B, h, w - 2 * B, 5);
  contorno(g, 0, 0, w, h);
  g.fillStyle(color, 1).fillRect(B, B, w - 2 * B, h - 2 * B);
  g.fillStyle(tono(color, 0.4), 1).fillRect(B, B, w - 2 * B, 3).fillStyle(tono(color, -0.24), 1).fillRect(B, h - B - 5, w - 2 * B, 5);
  zona(g, 0, 0, w, h, color);
  return g;
}

/** Línea divisoria de puntos con un rombo en el centro. */
export function separador(scene, x, y, w, color = 0xe0c88e) {
  const g = scene.add.graphics({ x: Math.round(x), y: Math.round(y) });
  const P = P_UI, m = Math.round(w / 2 / P) * P;
  g.fillStyle(color, 1);
  for (let i = 0; i < m - 6 * P; i += 10) g.fillRect(i, 0, 6, 3).fillRect(w - i - 6, 0, 6, 3);
  g.fillStyle(COL.oro, 1).fillRect(m - P, -2 * P, 2 * P, 5 * P).fillRect(m - 2 * P, -P, 4 * P, 3 * P).fillRect(m - 3 * P, 0, 6 * P, P);
  return g;
}

/** Botón con borde de tinta y canto. Devuelve un contenedor con .rect y .label. */
export function boton(scene, x, y, w, h, label, onClick, opts = {}) {
  const { stroke, color = HEX.tinta, size = 18 } = opts;
  const base = material(opts.fill ?? COL.panel);
  const c = scene.add.container(x, y);
  // El rectángulo solo recoge el ratón; lo que se ve es el marco pixelado.
  const r = scene.add.rectangle(0, 0, w, h, 0x000000, 0.001);
  const g = scene.add.graphics();
  const t = texto(scene, 0, 0, label, size, color, { align: 'center', wordWrap: { width: w - 12 }, pixel: true }).setOrigin(0.5);
  // Icono de pixel art opcional a la izquierda (clave de textura de core/iconos.js)
  let ico = null;
  if (opts.icono) {
    const esc = opts.escalaIcono || 1;
    ico = scene.add.image(-w / 2 + 12 + 18 * esc, 0, opts.icono).setScale(esc);
    t.setOrigin(0, 0.5).setX(-w / 2 + 18 + 36 * esc);
  }
  let encima = false, pulsado = false;
  const ty = -2;
  const pintar = () => {
    const vivo = c.activo, luz = encima && vivo;
    // Elegido = amarillo; el resto conserva su color
    const elegido = c.borde === COL.oro && !opts.carta;
    let f = elegido ? COL.elegido : base;
    if (!vivo) f = mezcla(f, 0xcfc6dc, 0.7); else if (luz) f = esClaro(f) && f >= 0xfff000 ? 0xffe9a8 : tono(f, 0.22);
    const baja = pulsado ? 4 : luz ? -2 : 0, x0 = Math.round(-w / 2), y0 = Math.round(-h / 2) + baja;
    g.clear();
    zona(g, x0, y0, w, h, f);
    g.fillStyle(TINTA, 0.32).fillRect(x0 + B, y0 + h, w - 2 * B, Math.max(0, 5 - baja));
    contorno(g, x0, y0, w, h);
    g.fillStyle(f, 1).fillRect(x0 + B, y0 + B, w - 2 * B, h - 2 * B);
    const canto = h >= 110 ? 7 : h >= 40 ? 6 : 4, crema = base === COL.panel || base === COL.panel2;
    if (!pulsado) g.fillStyle(crema && !elegido ? mezcla(f, 0xb98a3a, 0.34) : tono(f, -0.26), 1).fillRect(x0 + B, y0 + h - B - canto, w - 2 * B, canto);
    if (!crema || elegido) g.fillStyle(tono(f, 0.45), 1).fillRect(x0 + B, y0 + B, w - 2 * B, 3);
    const anillo = elegido ? null : c.borde ?? stroke;
    if (anillo && anillo !== COL.borde) g.lineStyle(4, anillo, 1).strokeRect(x0 + B + 2, y0 + B + 2, w - 2 * B - 4, h - 2 * B - 4);
    t.y = ty + baja; if (ico) ico.y = ty + baja;
    t.setAlpha(vivo ? 1 : 0.6);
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
  c.setActivo = (v) => { c.activo = v; pintar(); t.reentintar(); return c; };
  c.setBorde = (col) => { c.borde = col; pintar(); t.reentintar(); return c; };
  pintar();
  return c;
}

/** Barra con canal oscuro y relleno plano con canto. */
export function barra(g, x, y, w, h, frac, color, fondo = TINTA) {
  const v = Math.max(0, Math.min(1, frac)) * w;
  g.fillStyle(fondo, 1).fillRect(x, y, w, h);
  g.fillStyle(color, 1).fillRect(x, y, v, h);
  if (h >= 6 && v > 0) g.fillStyle(tono(color, -0.22), 1).fillRect(x, y + h - 3, v, 3);
}

/** Barra grande con borde de tinta, para paneles. */
export function barraMarco(g, x, y, w, h, frac, color) {
  g.fillStyle(TINTA, 1).fillRect(x - 3, y - 3, w + 6, h + 6);
  barra(g, x, y, w, h, frac, color, 0xe9dcc0);
}
