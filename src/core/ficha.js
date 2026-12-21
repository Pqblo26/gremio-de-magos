// Ficha de personaje: ilustración (o sprite), estadísticas, técnicas, escuela y vínculos.
// Se abre encima de cualquier escena y se cierra con el botón o haciendo clic fuera.
import { DATA } from './data.js';
import { texturaDe, escalar, ilustrar } from './sprites.js';
import { texto, boton, COL, HEX, panel } from './ui.js';
import { RAREZA, ROL, mediaCon } from './tarjeta.js';

const NOMBRE_STAT = { vida: 'Vida', mana: 'Maná', poder: 'Poder', defensa: 'Defensa', velocidad: 'Velocidad', control: 'Control' };
const MAX_STAT = { vida: 190, mana: 160, poder: 50, defensa: 46, velocidad: 110, control: 55 };
const ESPECIE = { humano: 'Humano', elfo: 'Elfo', enano: 'Enano', demonio: 'Demonio', diosa: 'Diosa', angel: 'Ángel' };
const ORIGEN = { obra: 'Personaje de la obra', variante: 'Variante de temporada', collab: 'Collab' };

/**
 * opts: mods (nivel, extra, despertar), tiene (bool; si es false se avisa de que no lo tienes), alCerrar.
 */
export function abrirFicha(scene, id, opts = {}) {
  const carta = DATA.personajes[id];
  const m = opts.mods || {};
  const rar = RAREZA[carta.rareza] || RAREZA.bronce;
  const c = scene.add.container(0, 0).setDepth(1000);
  const velo = scene.add.rectangle(640, 360, 1280, 720, 0x05060e, 0.78).setInteractive();
  c.add(velo);
  c.add(panel(scene, 640, 370, 1080, 620, COL.panel, rar.col, 1));

  // Izquierda: arte sobre un pedestal del color de la rareza
  const ax = 300, ay = 470;
  const pedestal = scene.add.graphics();
  pedestal.fillStyle(rar.col, 0.18).fillRect(ax - 160, 120, 320, 470);
  for (let i = 0; i < 12; i++) pedestal.fillStyle(rar.col, 0.08 + (i % 3) * 0.05).fillRect(ax - 160 + ((i * 53) % 300), 130 + ((i * 97) % 380), 4, 4);
  pedestal.fillStyle(0x000000, 0.35).fillEllipse(ax, ay + 2, 200, 30);
  c.add(pedestal);
  const figura = escalar(scene.add.image(ax, ay, texturaDe(scene, id)).setOrigin(0.5, 1), 22);
  c.add(figura);
  ilustrar(figura, id, 300, 330, img => {
    // Solo se muestra el botón cuando se ha cargado la ilustración real.
    const ampliar = () => {
      const vista = scene.add.container(0, 0).setDepth(1100);
      const fondo = scene.add.rectangle(640, 360, 1280, 720, 0x070b18, 0.96).setInteractive();
      const grande = scene.add.image(640, 328, img.texture.key);
      grande.setScale(Math.min(3, 780 / grande.width, 530 / grande.height));
      const volver = () => vista.destroy();
      const tecla = scene.input.keyboard;
      const escape = () => volver();
      tecla?.once('keydown-ESC', escape);
      c.once('destroy', volver);
      vista.once('destroy', () => {
        c.off('destroy', volver);
        tecla?.off('keydown-ESC', escape);
      });
      fondo.on('pointerdown', volver);
      vista.add([fondo, grande, texto(scene, 640, 32, carta.nombre, 24, HEX.oro).setOrigin(0.5),
        boton(scene, 640, 650, 200, 46, 'Volver a la ficha', volver, { size: 16 })]);
    };
    img.setInteractive({ useHandCursor: true }).on('pointerdown', ampliar);
    c.add(boton(scene, ax, 560, 204, 36, 'Ampliar ilustración', ampliar, { size: 15 }));
  });
  c.add(texto(scene, ax, ay + 24, carta.collab ? `Collab: ${carta.collab}` : ORIGEN[carta.origen] || '', 13, HEX.tenue).setOrigin(0.5, 0));
  if (opts.tiene === false) c.add(texto(scene, ax, ay + 46, 'Todavía no lo tienes', 15, HEX.mal).setOrigin(0.5, 0));
  if (m.despertar) c.add(texto(scene, ax, ay + 46, `Despertar ${m.despertar}/${DATA.banners.despertarMax}`, 15, '#ff9ae0').setOrigin(0.5, 0));

  // Derecha: datos
  const x = 500;
  const esc = DATA.escuelas.escuelas[carta.escuela];
  c.add(texto(scene, x, 82, carta.nombre, 34, HEX.oro));
  c.add(texto(scene, x, 128, carta.variante, 16, HEX.tenue));
  c.add(texto(scene, x, 154, `${rar.nombre} · ${ROL[carta.rol]} · ${ESPECIE[carta.especie] || carta.especie} · Media ${mediaCon(id, m.nivel || 0, m.extra)}`, 16, rar.color));
  c.add(texto(scene, x, 180, `Escuela ${esc.nombre}: fuerte contra ${esc.fuerte.map((k) => DATA.escuelas.escuelas[k].nombre.toLowerCase()).join(' y ')}`, 14, esc.color));

  const g = scene.add.graphics();
  Object.keys(NOMBRE_STAT).forEach((k, i) => {
    const y = 222 + i * 30;
    const base = carta.stats[k], extra = m.extra?.[k] || 0, v = base + extra;
    c.add(texto(scene, x, y - 2, NOMBRE_STAT[k], 15));
    g.fillStyle(0x0b0e1c, 1).fillRect(x + 100, y + 2, 300, 14);
    g.fillStyle(k === 'vida' ? COL.vida : k === 'mana' ? COL.mana : rar.col, 1).fillRect(x + 100, y + 2, Math.min(300, (300 * base) / MAX_STAT[k]), 14);
    if (extra) g.fillStyle(0xff9ae0, 1).fillRect(x + 100 + Math.min(300, (300 * base) / MAX_STAT[k]), y + 2, Math.min(300, (300 * extra) / MAX_STAT[k]), 14);
    c.add(texto(scene, x + 412, y - 2, extra ? `${v} (+${extra})` : String(v), 15, extra ? '#ff9ae0' : HEX.tinta));
  });
  c.add(g);

  // Técnicas
  let y = 410;
  c.add(texto(scene, x, y, 'Técnicas', 18, HEX.oro));
  y += 28;
  const tecnicas = [...carta.habilidades.map((h) => [h, false]), ...(carta.firma ? [[carta.firma, true]] : [])];
  for (const [h, firma] of tecnicas) {
    const hab = DATA.habilidades[h];
    c.add(texto(scene, x, y, `${firma ? '★ ' : ''}${hab.nombre}`, 14, firma ? HEX.oro : HEX.tinta));
    c.add(texto(scene, x + 190, y + 1, hab.desc, 13, HEX.tenue, { wordWrap: { width: 470 } }));
    y += 24;
  }
  // Vínculos
  const vinc = DATA.vinculos.filter((v) => v.a === carta.base || v.b === carta.base);
  y += 8;
  c.add(texto(scene, x, y, 'Vínculos', 18, HEX.oro));
  const nombreBase = (b) => (Object.values(DATA.personajes).find((p) => p.base === b && p.origen === 'obra') || {}).nombre || b;
  c.add(texto(scene, x + 100, y + 3, vinc.length ? vinc.map((v) => `${nombreBase(v.a === carta.base ? v.b : v.a)} (${v.nombre})`).join(' · ') : 'Ninguno todavía.', 13, HEX.tenue, { wordWrap: { width: 560 } }));

  const cerrar = () => { c.destroy(); opts.alCerrar?.(); };
  c.add(boton(scene, 1060, 640, 180, 46, 'Cerrar', cerrar, { size: 17, fill: 0x3a3218 }));
  velo.on('pointerdown', (p) => { if (p.x < 100 || p.x > 1180 || p.y < 60 || p.y > 680) cerrar(); });
  return c;
}
