// Tarjeta de personaje reutilizable (menús del examen y del gremio).
import { DATA, media } from './data.js';
import { texturaDe, escalar, ilustrar, busto } from './sprites.js';
import { texto, COL, HEX, marco, boton, panel, mezcla, tono, zona } from './ui.js';

export const ROL = { vanguardia: 'Vanguardia', media: 'Media', retaguardia: 'Retaguardia' };
export const RAREZA = {
  bronce: { nombre: 'Bronce', color: '#c08a5a', col: 0xc08a5a },
  plata: { nombre: 'Plata', color: '#c8d0e0', col: 0xc8d0e0 },
  oro: { nombre: 'Oro', color: '#e8bd5e', col: 0xe8bd5e },
  leyenda: { nombre: 'Leyenda', color: '#d48af0', col: 0xd48af0 },
};

/** Media de una carta teniendo en cuenta su nivel en la run (+8 % por nivel). */
export function mediaCon(id, nivel = 0, extra = null) {
  const base = DATA.personajes[id].stats;
  const s = extra ? Object.fromEntries(Object.entries(base).map(([k, v]) => [k, v + (extra[k] || 0)])) : base;
  return Math.min(99, Math.round(media(s) * (1 + 0.08 * nivel)));
}

/** Hornacina para el retrato: fondo del color de la escuela con luz, suelo y ribete de la rareza. */
export function hornacina(g, x, y, w, h, color, borde) {
  const P = 2, osc = mezcla(color, 0x1c1016, 0.72), cl = mezcla(color, 0x2a1c26, 0.42);
  g.fillStyle(0x24130c, 1).fillRect(x, y, w, h);
  g.fillStyle(borde, 1).fillRect(x + P, y + P, w - 2 * P, h - 2 * P);
  g.fillStyle(0x24130c, 1).fillRect(x + 2 * P, y + 2 * P, w - 4 * P, h - 4 * P);
  const ix = x + 3 * P, iy = y + 3 * P, iw = w - 6 * P, ih = h - 6 * P, n = Math.max(1, Math.floor(ih / 6));
  for (let i = 0; i < n; i++) g.fillStyle(mezcla(osc, cl, i / n), 1).fillRect(ix, iy + i * 6, iw, i === n - 1 ? ih - 6 * i : 6);
  g.fillStyle(mezcla(cl, 0xfff0d0, 0.25), 0.35);
  for (let i = 0; i < 3; i++) g.fillRect(ix + iw * (0.18 + i * 0.27), iy, iw * 0.12, ih - 14);
  g.fillStyle(mezcla(osc, 0x000000, 0.25), 1).fillRect(ix, iy + ih - 14, iw, 14).fillStyle(tono(cl, 0.15), 1).fillRect(ix, iy + ih - 14, iw, P);
  zona(g, x, y, w, h, osc);
  return g;
}

/**
 * Dibuja una tarjeta. opts: marcada, numero, nivel, escala, onClick, onFicha (clic derecho), detalle (texto extra abajo).
 * Devuelve el contenedor; quien llama decide dónde añadirlo.
 */
export function tarjeta(scene, x, y, w, h, id, opts = {}) {
  const carta = DATA.personajes[id];
  const rar = RAREZA[carta.rareza] || RAREZA.bronce;
  const c = scene.add.container(x, y);
  const borde = opts.marcada ? COL.oro : COL.borde;
  const r = scene.add.rectangle(0, 0, w, h, 0x000000, 0.001);
  const g = scene.add.graphics();
  const pintar = (col) => { g.clear(); marco(g, -w / 2, -h / 2, w, h, COL.panel2, col, 0.95); };
  pintar(borde);
  const variante = carta.origen && carta.origen !== 'obra';
  const franja = scene.add.rectangle(-w / 2 + 9, 0, 5, h - 24, variante ? 0xff8ad8 : rar.col).setOrigin(0, 0.5);
  const grande = h >= 150 && !opts.compacta;
  const nicho = h < 180 && opts.detalle ? 96 : 118;
  // Retrato de cerca: en las tarjetas bajas llena todo el alto
  const ph = h - 12, pw = Math.round(Math.min(ph * 1.12, w * 0.3));
  const img = grande
    ? busto(scene, -w / 2 + 16 + nicho / 2, -h / 2 + 16 + nicho / 2, id, nicho - 12, nicho - 12, 0.7)
    : busto(scene, -w / 2 + 6 + pw / 2, 0, id, pw - 8, ph - 8, 0.6);
  const tx = grande ? -w / 2 + 30 + nicho : -w / 2 + 14 + pw;
  const esc = DATA.escuelas.escuelas[carta.escuela];
  const nivel = opts.nivel || 0;
  const k = grande ? 1.25 : Math.min(1, h / 100); // compacta las líneas en tarjetas bajas
  const etiqueta = opts.compacta && (variante || id.endsWith('_inicio')) ? ' · ' + carta.variante : '';
  const nombre = carta.nombre + etiqueta + (nivel ? `  nv ${nivel}` : '');
  const linea3 = `${esc.nombre} · ${variante ? 'Variante' : rar.nombre}${opts.extra && opts.despertar ? ` · Despertar ${opts.despertar}` : ''}`;
  const lineas = opts.compacta
    ? [
      texto(scene, tx, -h / 2 + 6, nombre, 16, HEX.oro),
      texto(scene, tx, -h / 2 + 25, `Media ${mediaCon(id, nivel, opts.extra)} · ${ROL[carta.rol]}`, 13),
      texto(scene, tx, -h / 2 + 40, linea3, 12, esc.color),
    ]
    : [
      texto(scene, tx, -h / 2 + 8 * k, nombre, 19, HEX.oro),
      texto(scene, tx, -h / 2 + 31 * k, carta.variante, 12, HEX.tenue),
      texto(scene, tx, -h / 2 + 50 * k, `Media ${mediaCon(id, nivel, opts.extra)} · ${ROL[carta.rol]}`, 14),
      texto(scene, tx, -h / 2 + 70 * k, linea3, 13, esc.color),
    ];
  // Que nada se salga de la tarjeta: el nombre se encoge y el resto se recorta con «…».
  const ancho = w / 2 - 10 - tx - (opts.numero ? 20 : 0);
  lineas.forEach((t, i) => {
    if (i === 0) {
      let sz = parseInt(t.style.fontSize, 10);
      while (t.width > ancho && sz > 12) t.setFontSize(--sz);
    } else {
      let s = t.text;
      while (t.width > ancho + (opts.numero ? 20 : 0) && s.length > 4) { s = s.slice(0, -1); t.setText(`${s.trimEnd()}…`); }
    }
  });
  if (grande) {
    franja.setVisible(false);
    const n = scene.add.graphics();
    hornacina(n, -w / 2 + 16, -h / 2 + 16, nicho, nicho, parseInt(esc.color.slice(1), 16), variante ? 0xff8ad8 : rar.col);
    c.add([g, r, n, img, ...lineas]);
  } else {
    franja.setVisible(false);
    const n = scene.add.graphics(), rc = variante ? 0xff8ad8 : rar.col;
    n.fillStyle(0x24130c, 1).fillRect(-w / 2 + 6, -ph / 2, pw, ph).fillStyle(rc, 1).fillRect(-w / 2 + 8, -ph / 2 + 2, pw - 4, ph - 4);
    n.fillStyle(mezcla(parseInt(esc.color.slice(1), 16), 0x1c1016, 0.55), 1).fillRect(-w / 2 + 10, -ph / 2 + 4, pw - 8, ph - 8);
    c.add([g, r, n, img, ...lineas]);
  }
  if (opts.numero) c.add(texto(scene, w / 2 - 10, -h / 2 + 6, String(opts.numero), 18, HEX.oro).setOrigin(1, 0));
  if (opts.detalle) {
    const d = texto(scene, -w / 2 + (grande ? 28 : 18), h / 2 - (grande ? 15 : 12), opts.detalle, 13, HEX.tenue, { wordWrap: { width: w - (grande ? 52 : 36) } }).setOrigin(0, 1);
    if (grande && d.height > h - nicho - 38) d.setScale(Math.max(0.8, (h - nicho - 38) / d.height));
    c.add(d);
  }
  if (opts.onClick) {
    r.setInteractive({ useHandCursor: true });
    r.on('pointerover', () => pintar(COL.oro));
    r.on('pointerout', () => pintar(borde));
    r.on('pointerdown', (p) => {
      if (opts.onFicha && p.rightButtonDown()) opts.onFicha();
      else opts.onClick(p);
    });
  }
  return c;
}

/** Texto corto con las habilidades de una carta (para tarjetas grandes). */
export function resumenHabilidades(id, habilidades) {
  const carta = DATA.personajes[id];
  const hs = (habilidades || carta.habilidades).map((h) => DATA.habilidades[h].nombre).join(', ');
  const f = carta.firma ? ` · Firma: ${DATA.habilidades[carta.firma].nombre}` : '';
  return hs + f;
}

/**
 * Vitrina para elegir inicial: panel alto con el personaje grande (que respira), nombre, media,
 * habilidades, una nota opcional y un botón. Devuelve un contenedor con coordenadas absolutas.
 * opts: cy (centro vertical, 450), nota, textoBoton, onClick, onFicha.
 */
export function vitrina(scene, cx, id, opts = {}) {
  const c = DATA.personajes[id];
  const cy = opts.cy ?? 450;
  const k = scene.add.container(0, 0);
  const sube = 84; // la hornacina crece hacia arriba para que la ilustración se vea entera y grande
  k.add(panel(scene, cx, cy - sube / 2, 360, 380 + sube, COL.panel, (RAREZA[c.rareza] || RAREZA.bronce).col, 0.95));
  const ng = scene.add.graphics();
  hornacina(ng, cx - 164, cy - 176 - sube, 328, 178 + sube, parseInt(DATA.escuelas.escuelas[c.escuela].color.slice(1), 16), (RAREZA[c.rareza] || RAREZA.bronce).col);
  k.add(ng);
  k.add(scene.add.ellipse(cx, cy - 12, 120, 14, 0x000000, 0.4));
  const img = escalar(scene.add.image(cx, cy - 10, texturaDe(scene, id)).setOrigin(0.5, 1), 17);
  k.add(img);
  ilustrar(img, id, 308, 178 + sube - 26);
  const tw = scene.tweens.add({ targets: img, y: cy - 14, duration: 1000 + (cx % 7) * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  img.once('destroy', () => tw.remove());
  k.add(texto(scene, cx, cy + 6, c.nombre, 26, HEX.oro).setOrigin(0.5, 0));
  k.add(texto(scene, cx, cy + 40, `Media ${mediaCon(id)} · ${ROL[c.rol]}`, 16, HEX.tinta).setOrigin(0.5, 0));
  k.add(texto(scene, cx, cy + 63, resumenHabilidades(id) + (opts.nota ? `\n${opts.nota}` : ''), 13, HEX.tenue, { align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5, 0));
  if (opts.onClick) k.add(boton(scene, cx, cy + 148, 200, 46, opts.textoBoton || `Elegir a ${c.nombre}`, opts.onClick, { fill: 0x3a3218, size: 17 }));
  if (opts.onFicha) img.setInteractive({ useHandCursor: true }).on('pointerdown', opts.onFicha);
  return k;
}
