// Utilidades de interfaz compartidas por las escenas.
import { sfx } from './sonido.js';
// Texto normal en Nunito (redondeada y muy legible); títulos grandes en Cinzel.
export const FUENTE = '"Nunito", "Segoe UI", system-ui, sans-serif';
export const FUENTE_TITULO = '"Cinzel", Georgia, serif';
// Resolución del texto: se dibuja al doble para que se vea nítido al escalar la pantalla.
export const RES = Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 1)));
export const COL = {
  fondo: 0x111527, panel: 0x1a2040, panel2: 0x20274b, borde: 0x34407a,
  oro: 0xe8bd5e, hielo: 0x9fd0f0, vida: 0x5fcf8a, mana: 0x6f9cff, mal: 0xee6b6b, azul: 0x6f9cff, rojo: 0xee6b6b,
};
export const HEX = { oro: '#e8bd5e', tinta: '#eef0f6', tenue: '#a9b0d0', hielo: '#9fd0f0', mal: '#ee6b6b', vida: '#5fcf8a' };

/** Algunas fuentes unen 'fi' y 'fl' en una ligadura rara: la rompemos con un carácter invisible. */
export function sinLig(s) {
  return String(s).replace(/f([il])/g, 'f\u200C$1');
}

export function texto(scene, x, y, s, size = 16, color = HEX.tinta, extra = {}) {
  const titulo = size >= 30;
  const t = scene.add.text(x, y, sinLig(s), {
    fontFamily: titulo ? FUENTE_TITULO : FUENTE, fontStyle: titulo ? '700' : '700',
    fontSize: `${size}px`, color, resolution: RES, ...extra,
  });
  const setText = t.setText.bind(t);
  t.setText = (v) => setText(Array.isArray(v) ? v.map(sinLig) : sinLig(v));
  return t;
}

/** Aclara (t>0) u oscurece (t<0) un color 0xRRGGBB. */
export function tono(c, t) {
  const f = (v) => Math.max(0, Math.min(255, Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))));
  return (f((c >> 16) & 255) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255);
}

/**
 * Marco en pixel art (esquinas escalonadas, contorno oscuro, brillo arriba y sombra abajo)
 * dibujado en un Graphics. P es el tamaño del "píxel" de la interfaz.
 */
export const P_UI = 3;
export function marco(g, x, y, w, h, fill, borde, alpha = 1, P = P_UI) {
  const forma = (fx, fy, fw, fh, c, a = 1) => {
    g.fillStyle(c, a).fillRect(fx + P, fy, fw - 2 * P, fh).fillRect(fx, fy + P, fw, fh - 2 * P);
  };
  forma(x, y, w, h, 0x0a0c18, alpha);
  forma(x + P, y + P, w - 2 * P, h - 2 * P, borde, alpha);
  forma(x + 2 * P, y + 2 * P, w - 4 * P, h - 4 * P, fill, alpha);
  g.fillStyle(tono(fill, 0.12), alpha).fillRect(x + 3 * P, y + 2 * P, w - 6 * P, P);
  g.fillStyle(tono(fill, -0.3), alpha).fillRect(x + 3 * P, y + h - 3 * P, w - 6 * P, P);
  return g;
}

/** Botón con marco de pixel art y texto. Devuelve un contenedor con .rect y .label. */
export function boton(scene, x, y, w, h, label, onClick, opts = {}) {
  const { fill = COL.panel2, stroke = COL.borde, color = HEX.tinta, size = 18 } = opts;
  const c = scene.add.container(x, y);
  // El rectángulo solo recoge el ratón; lo que se ve es el marco pixelado.
  const r = scene.add.rectangle(0, 0, w, h, 0x000000, 0.001);
  const g = scene.add.graphics();
  const t = texto(scene, 0, 0, label, size, color, { align: 'center', wordWrap: { width: w - 12 } }).setOrigin(0.5);
  // Icono de pixel art opcional a la izquierda (clave de textura de core/iconos.js)
  let ico = null;
  if (opts.icono) {
    const esc = opts.escalaIcono || 2;
    ico = scene.add.image(-w / 2 + 12 + 8 * esc, 0, opts.icono).setScale(esc);
    t.setOrigin(0, 0.5).setX(-w / 2 + 24 + 16 * esc);
  }
  let encima = false;
  const pintar = () => {
    const b = encima && c.activo ? COL.oro : (c.borde ?? stroke);
    g.clear();
    marco(g, -w / 2, -h / 2, w, h, encima && c.activo ? tono(fill, 0.08) : fill, b);
  };
  c.add(ico ? [g, r, ico, t] : [g, r, t]);
  c.setSize(w, h);
  r.setInteractive({ useHandCursor: true });
  c.activo = true;
  r.on('pointerover', () => { encima = true; pintar(); });
  r.on('pointerout', () => { encima = false; pintar(); });
  r.on('pointerdown', () => { if (c.activo) { if (opts.sonido !== false) sfx(opts.sonido || 'ok'); onClick(); } });
  c.rect = r;
  c.label = t;
  c.setActivo = (v) => { c.activo = v; c.setAlpha(v ? 1 : 0.45); pintar(); return c; };
  c.setBorde = (col) => { c.borde = col; pintar(); return c; };
  pintar();
  return c;
}

/** Barra simple dibujada en un Graphics. */
export function barra(g, x, y, w, h, frac, color, fondo = 0x0b0e1c) {
  g.fillStyle(fondo, 1).fillRect(x, y, w, h);
  g.fillStyle(color, 1).fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

/** Panel con marco de pixel art centrado en (x, y), o con esquina en (x, y) si origen = 0. */
export function panel(scene, x, y, w, h, fill = COL.panel, borde = COL.borde, alpha = 0.95, origen = 0.5) {
  const g = scene.add.graphics({ x, y });
  marco(g, -w * origen, -h * origen, w, h, fill, borde, alpha);
  return g;
}
