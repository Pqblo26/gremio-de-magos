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

/** Botón rectangular con texto. Devuelve un contenedor con .rect y .label. */
export function boton(scene, x, y, w, h, label, onClick, opts = {}) {
  const { fill = COL.panel2, stroke = COL.borde, color = HEX.tinta, size = 18 } = opts;
  const c = scene.add.container(x, y);
  const r = scene.add.rectangle(0, 0, w, h, fill).setStrokeStyle(2, stroke);
  const t = texto(scene, 0, 0, label, size, color, { align: 'center', wordWrap: { width: w - 12 } }).setOrigin(0.5);
  c.add([r, t]);
  c.setSize(w, h);
  r.setInteractive({ useHandCursor: true });
  c.activo = true;
  r.on('pointerover', () => c.activo && r.setStrokeStyle(2, COL.oro));
  r.on('pointerout', () => r.setStrokeStyle(2, c.borde ?? stroke));
  r.on('pointerdown', () => { if (c.activo) { if (opts.sonido !== false) sfx(opts.sonido || 'ok'); onClick(); } });
  c.rect = r;
  c.label = t;
  c.setActivo = (v) => { c.activo = v; c.setAlpha(v ? 1 : 0.45); return c; };
  c.setBorde = (col) => { c.borde = col; r.setStrokeStyle(2, col); return c; };
  return c;
}

/** Barra simple dibujada en un Graphics. */
export function barra(g, x, y, w, h, frac, color, fondo = 0x0b0e1c) {
  g.fillStyle(fondo, 1).fillRect(x, y, w, h);
  g.fillStyle(color, 1).fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}
