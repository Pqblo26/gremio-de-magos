// Tarjeta de personaje reutilizable (menús del examen y del gremio).
import { DATA, media } from './data.js';
import { texturaDe, escalar, ilustrar } from './sprites.js';
import { texto, COL, HEX, marco, boton, panel } from './ui.js';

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
  const escala = opts.escala || 4;
  const img = escalar(scene.add.image(-w / 2 + 18 + 6 * escala, 0, texturaDe(scene, id)), escala);
  const tx = -w / 2 + 32 + 12 * escala;
  const esc = DATA.escuelas.escuelas[carta.escuela];
  const nivel = opts.nivel || 0;
  const k = Math.min(1, h / 100); // compacta las líneas en tarjetas bajas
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
  c.add([g, r, franja, img, ...lineas]);
  if (opts.numero) c.add(texto(scene, w / 2 - 10, -h / 2 + 6, String(opts.numero), 18, HEX.oro).setOrigin(1, 0));
  if (opts.detalle) {
    const d = texto(scene, -w / 2 + 16, h / 2 - 12, opts.detalle, 12, HEX.tenue, { wordWrap: { width: w - 30 } }).setOrigin(0, 1);
    c.add(d);
    if (h >= 150) {
      // Tarjeta grande: el personaje sube y una línea separa el texto de abajo
      img.y = Math.min(0, -h / 2 + 12 + 7 * escala);
      c.add(scene.add.rectangle(-w / 2 + 16, h / 2 - 18 - d.height, w - 32, 2, COL.borde).setOrigin(0, 0.5));
      franja.setSize(5, h / 2 - 24 - d.height + h / 2 - 12).setY(-h / 2 + 12).setOrigin(0, 0);
    }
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
  k.add(panel(scene, cx, cy, 360, 380, COL.panel, (RAREZA[c.rareza] || RAREZA.bronce).col, 0.95));
  k.add(scene.add.ellipse(cx, cy - 12, 120, 18, 0x000000, 0.35));
  const img = escalar(scene.add.image(cx, cy - 10, texturaDe(scene, id)).setOrigin(0.5, 1), 11);
  k.add(img);
  ilustrar(img, id, 308, 168);
  const tw = scene.tweens.add({ targets: img, y: cy - 16, duration: 1000 + (cx % 7) * 40, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  img.once('destroy', () => tw.remove());
  k.add(texto(scene, cx, cy + 2, c.nombre, 26, HEX.oro).setOrigin(0.5, 0));
  k.add(texto(scene, cx, cy + 36, `Media ${mediaCon(id)} · ${ROL[c.rol]}`, 16, HEX.tinta).setOrigin(0.5, 0));
  k.add(texto(scene, cx, cy + 60, resumenHabilidades(id) + (opts.nota ? `\n${opts.nota}` : ''), 13, HEX.tenue, { align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5, 0));
  if (opts.onClick) k.add(boton(scene, cx, cy + 148, 200, 46, opts.textoBoton || `Elegir a ${c.nombre}`, opts.onClick, { fill: 0x3a3218, size: 17 }));
  if (opts.onFicha) img.setInteractive({ useHandCursor: true }).on('pointerdown', opts.onFicha);
  return k;
}
