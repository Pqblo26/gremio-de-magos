// Iconos de 36 × 36 en pixel art para menús, edificios y recursos (hoja public/assets/iconos.png).
// Si la hoja no carga, se usan los dibujos sencillos de 16 × 16 de este archivo, ampliados al doble.
import { pixelar } from './pantalla.js';

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

const K = 0x2a2042; // contorno
const C = {
  crema: 0xf2e8d0, rojo: 0xc0443c, rojoO: 0x8a2c2c, madera: 0x8a5a34, maderaO: 0x5a3a20,
  oro: 0xf0d070, oroO: 0xc09030, verde: 0x5aa04a, verdeO: 0x3a7034, piedra: 0xb8b8c8, piedraO: 0x7a7a8c,
  azul: 0x5a7ad0, azulO: 0x3a4a90, cian: 0x8ad0f0, lila: 0x9a6ad0, lilaO: 0x6a4a9a, naranja: 0xe08a3a,
  blanco: 0xf8f8ff, paja: 0xd8c088, pajaO: 0xa88a50, rosa: 0xe07a9a,
};

// Orden de los iconos en la hoja, de 8 en 8
const HOJA = ['plaza', 'posada', 'entreno', 'iglesia', 'murallas', 'biblioteca', 'sede', 'alineacion', 'liga', 'carruaje', 'coleccion', 'temporada', 'encargos', 'despensa', 'espadas', 'rayo',
  'ruinas', 'farolillo', 'calavera', 'oro', 'cristal', 'banners', 'estofado', 'crepes', 'te', 'pan', 'grimorio', 'habitantes', 'baston', 'corazon', 'pocion', 'corona'];
const ALIAS = { aldea: 'plaza' };

function lienzo(scene, clave, dibujar) {
  const k = `ico_${clave}`;
  if (scene.textures.exists(k)) return k;
  const tex = scene.textures.createCanvas(k, 36, 36);
  const ctx = tex.getContext();
  const n = HOJA.indexOf(clave);
  if (n >= 0 && scene.textures.exists('hoja_iconos')) {
    ctx.drawImage(scene.textures.get('hoja_iconos').getSourceImage(), (n % 8) * 36, Math.floor(n / 8) * 36, 36, 36, 0, 0, 36, 36);
    tex.refresh();
    pixelar(tex);
    return k;
  }
  ctx.translate(2, 2);
  ctx.scale(2, 2);
  const p = {
    r(x, y, w, h, c) { ctx.fillStyle = hex(c); ctx.fillRect(x, y, w, h); return p; },
    px(x, y, c) { return p.r(x, y, 1, 1, c); },
    // Caja con contorno oscuro de 1 px alrededor
    caja(x, y, w, h, c) { p.r(x - 1, y - 1, w + 2, h + 2, K); return p.r(x, y, w, h, c); },
  };
  dibujar(p);
  tex.refresh();
  pixelar(tex);
  return k;
}

const DIBUJOS = {
  // ===== Edificios de la aldea =====
  plaza(p) {
    // Puesto de mercado con toldo a rayas
    p.caja(1, 2, 14, 3, C.crema);
    for (let x = 1; x < 15; x += 2) p.r(x, 2, 1, 3, C.rojo);
    p.r(1, 4, 14, 1, C.rojoO);
    p.r(2, 5, 1, 5, K).r(13, 5, 1, 5, K);
    p.r(3, 8, 3, 2, C.naranja).r(4, 7, 1, 1, C.naranja).r(9, 8, 3, 2, C.verde).r(10, 7, 1, 1, C.verde);
    p.caja(1, 10, 14, 4, C.madera);
    p.r(1, 10, 14, 1, C.oro).r(1, 13, 14, 1, C.maderaO);
    p.r(2, 14, 1, 1, K).r(13, 14, 1, 1, K);
  },
  posada(p) {
    // Casa con tejado rojo, ventanas encendidas y cartel con jarra
    for (let i = 0; i < 5; i++) p.r(7 - i - 1, 1 + i, 4 + i * 2, 1, K);
    for (let i = 0; i < 5; i++) p.r(7 - i, 1 + i, 2 + i * 2, 1, i === 4 ? C.rojoO : C.rojo);
    p.caja(3, 6, 10, 9, C.crema);
    p.r(4, 8, 2, 2, C.oro).r(10, 8, 2, 2, C.oro);
    p.r(7, 11, 2, 4, C.maderaO);
    p.r(1, 7, 1, 1, K).caja(0, 8, 3, 3, C.madera).r(1, 9, 1, 1, C.oro);
  },
  entreno(p) {
    // Muñeco de entrenamiento de paja con diana
    p.caja(7, 4, 2, 10, C.maderaO);
    p.caja(2, 7, 12, 2, C.madera);
    p.caja(5, 1, 6, 4, C.paja);
    p.r(6, 2, 1, 1, K).r(9, 2, 1, 1, K).r(5, 4, 6, 1, C.pajaO);
    p.caja(5, 8, 6, 5, C.paja);
    p.r(6, 9, 4, 3, C.rojo).r(7, 10, 2, 1, C.crema);
    p.caja(4, 14, 8, 1, C.maderaO);
  },
  iglesia(p) {
    // Nave con campanario y aguja azul
    p.caja(1, 9, 14, 6, C.crema);
    p.r(1, 9, 14, 1, C.azulO);
    p.caja(6, 4, 4, 9, C.crema);
    p.r(6, 3, 4, 1, K).r(7, 2, 2, 1, K).r(6, 4, 4, 1, C.azul);
    p.r(7, 3, 2, 1, C.azul);
    p.r(7, 0, 2, 2, C.oro);
    p.r(7, 6, 2, 2, C.oro);
    p.r(7, 12, 2, 3, C.maderaO);
    p.r(3, 11, 1, 2, C.cian).r(12, 11, 1, 2, C.cian);
  },
  murallas(p) {
    // Muralla almenada bajo una cúpula de barrera mágica
    for (let x = 0; x < 16; x++) {
      const d = Math.abs(x - 7.5) / 8;
      const y = Math.round(9 - Math.sqrt(Math.max(0, 1 - d * d)) * 8.5);
      for (let yy = y + 2; yy < 9; yy++) if ((x + yy) % 2 === 0) p.px(x, yy, 0x3a5a8a);
      p.px(x, Math.max(0, y), C.cian).px(x, Math.max(0, y) + 1, C.azul);
    }
    p.caja(1, 9, 14, 6, C.piedra);
    for (let x = 1; x < 15; x += 3) p.r(x - 1, 7, 3, 2, K).r(x, 8, 1, 1, C.piedra);
    p.r(1, 11, 14, 1, C.piedraO).r(4, 9, 1, 2, C.piedraO).r(11, 9, 1, 2, C.piedraO).r(7, 12, 1, 3, C.piedraO);
    p.caja(6, 12, 4, 3, C.maderaO);
    p.r(6, 11, 4, 1, K);
  },
  biblioteca(p) {
    // Grimorio abierto con un destello de magia
    p.caja(1, 6, 6, 7, C.crema).caja(9, 6, 6, 7, C.crema);
    p.r(7, 6, 2, 8, K);
    p.r(0, 13, 16, 2, C.lilaO).r(1, 13, 14, 1, C.lila);
    for (let y = 8; y < 12; y += 2) p.r(2, y, 4, 1, C.piedraO).r(10, y, 4, 1, C.piedraO);
    p.r(7, 1, 2, 1, C.oro).r(8, 0, 1, 3, C.oro).r(4, 3, 1, 1, C.cian).r(12, 2, 1, 1, C.cian).r(11, 4, 1, 1, C.oro);
  },

  // ===== Pestañas del menú del gremio =====
  sede(p) {
    // Estandarte del gremio
    p.r(2, 0, 1, 16, K).r(1, 0, 3, 1, C.oro);
    p.caja(4, 2, 10, 9, C.azul);
    p.r(4, 11, 4, 2, K).r(10, 11, 4, 2, K).r(4, 11, 3, 1, C.azul).r(11, 11, 3, 1, C.azul);
    p.r(4, 2, 10, 1, C.oro);
    p.r(8, 5, 2, 4, C.oro).r(7, 6, 4, 2, C.oro);
  },
  aldea(p) {
    // Casita con tejado
    for (let i = 0; i < 5; i++) p.r(7 - i - 1, 2 + i, 4 + i * 2, 1, K);
    for (let i = 0; i < 5; i++) p.r(7 - i, 2 + i, 2 + i * 2, 1, C.verdeO);
    p.caja(3, 7, 10, 7, C.paja);
    p.r(5, 9, 2, 2, C.oro).r(9, 10, 2, 4, C.maderaO);
    p.r(11, 1, 2, 4, K).r(11, 1, 1, 3, C.piedraO);
  },
  alineacion(p) {
    // Formación: cinco fichas en el campo
    p.caja(1, 1, 14, 14, C.verdeO);
    p.r(1, 8, 14, 1, C.verde);
    const f = [[3, 3], [11, 3], [7, 6], [3, 11], [11, 11]];
    for (const [x, y] of f) p.r(x - 1, y - 1, 4, 4, K).r(x, y, 2, 2, C.oro).r(x, y, 1, 1, C.blanco);
  },
  liga(p) {
    // Copa
    p.caja(3, 1, 10, 6, C.oro);
    p.r(4, 2, 2, 4, C.blanco).r(11, 2, 1, 5, C.oroO);
    p.r(1, 2, 1, 4, K).r(14, 2, 1, 4, K).r(2, 2, 1, 1, K).r(13, 2, 1, 1, K).r(2, 5, 1, 1, K).r(13, 5, 1, 1, K);
    p.r(4, 7, 8, 1, K).r(5, 7, 6, 1, C.oroO);
    p.caja(7, 8, 2, 3, C.oroO);
    p.caja(4, 12, 8, 2, C.madera).r(6, 12, 4, 1, C.oro);
  },
  carruaje(p) {
    // Carruaje con ruedas
    p.caja(2, 3, 12, 7, C.rojo);
    p.r(2, 3, 12, 1, C.oro).r(4, 5, 3, 3, C.cian).r(9, 5, 3, 3, C.cian);
    p.r(1, 10, 14, 1, K);
    for (const cx of [4, 11]) { p.caja(cx - 2, 11, 4, 4, C.madera); p.r(cx - 1, 12, 2, 2, C.maderaO); }
  },
  coleccion(p) {
    // Tres cartas en abanico
    p.caja(1, 4, 7, 10, C.azul).r(2, 5, 5, 8, C.azulO).r(3, 7, 3, 3, C.cian);
    p.caja(8, 4, 7, 10, C.rojo).r(9, 5, 5, 8, C.rojoO).r(10, 7, 3, 3, C.rosa);
    p.caja(4, 1, 8, 12, C.crema).r(5, 2, 6, 10, C.oro).r(6, 3, 4, 8, C.crema);
    p.r(7, 5, 2, 3, C.oroO).r(6, 6, 4, 1, C.oroO);
  },
  temporada(p) {
    p.caja(1, 2, 14, 6, C.oroO);
    p.r(2, 3, 12, 3, K);
    p.caja(3, 1, 10, 8, C.oro);
    p.r(5, 3, 2, 4, C.crema).r(6, 8, 4, 2, C.oroO);
    p.r(7, 10, 2, 3, C.oro);
    p.caja(3, 12, 10, 4, C.madera);
    p.r(6, 13, 4, 2, C.oro);
  },
  encargos(p) {
    p.caja(3, 2, 10, 12, 0xf1d497);
    p.caja(2, 1, 12, 3, C.madera);
    p.r(5, 6, 6, 1, C.madera).r(5, 8, 4, 1, C.madera);
    p.caja(9, 10, 5, 5, 0xc23441);
  },
  despensa(p) {
    // Poción
    p.caja(6, 1, 4, 2, C.madera);
    p.caja(6, 3, 4, 3, C.blanco);
    p.r(3, 6, 10, 9, K).r(2, 7, 12, 7, K);
    p.r(4, 7, 8, 7, C.rosa).r(3, 8, 10, 5, C.rosa);
    p.r(4, 7, 8, 2, C.blanco).r(4, 9, 2, 2, C.blanco);
    p.r(9, 11, 2, 2, 0xb04a70);
  },

  // ===== Paradas del Viaje =====
  espadas(p) {
    // Dos espadas cruzadas
    for (let i = 0; i < 10; i++) {
      p.r(1 + i, 1 + i, 3, 2, K).r(12 - i, 1 + i, 3, 2, K);
    }
    for (let i = 0; i < 10; i++) { p.px(2 + i, 2 + i, C.blanco).px(13 - i, 2 + i, C.piedra); }
    p.r(9, 9, 5, 3, K).r(2, 9, 5, 3, K).r(10, 10, 3, 1, C.oro).r(3, 10, 3, 1, C.oro);
    p.r(12, 12, 3, 3, K).r(1, 12, 3, 3, K).r(13, 13, 1, 1, C.madera).r(2, 13, 1, 1, C.madera);
  },
  rayo(p) {
    const forma = [[8, 0, 5], [7, 1, 5], [6, 2, 5], [5, 3, 5], [4, 4, 5], [3, 5, 9], [5, 6, 7], [6, 7, 5], [5, 8, 5], [4, 9, 5], [3, 10, 4], [3, 11, 3], [2, 12, 3], [2, 13, 2], [1, 14, 2]];
    for (const [x, y, w] of forma) p.r(x - 1, y, w + 2, 1, K);
    for (const [x, y, w] of forma) p.r(x, y, Math.max(1, w - 1), 1, y < 6 ? C.oro : C.oroO);
    p.r(8, 1, 2, 1, C.blanco);
  },
  ruinas(p) {
    // Columna rota y piedras
    p.caja(3, 4, 4, 10, C.piedra).r(4, 4, 1, 10, C.blanco).r(6, 4, 1, 10, C.piedraO);
    p.r(2, 3, 2, 1, K).r(3, 2, 2, 1, K).r(5, 3, 2, 1, K);
    p.caja(2, 13, 6, 1, C.piedraO);
    p.caja(10, 9, 4, 3, C.piedra).r(10, 9, 4, 1, C.blanco);
    p.caja(9, 13, 6, 1, C.piedraO).caja(12, 6, 2, 2, C.piedra);
    p.r(1, 10, 1, 1, C.verde).r(8, 12, 1, 1, C.verde).r(14, 8, 1, 1, C.verde);
  },
  farolillo(p) {
    // Farolillo del festival
    p.r(7, 0, 2, 2, K);
    p.caja(4, 3, 8, 9, C.rojo);
    p.r(4, 3, 8, 1, C.oro).r(4, 11, 8, 1, C.oro);
    p.r(6, 5, 4, 5, C.naranja).r(7, 6, 2, 3, C.oro);
    p.r(5, 4, 1, 7, C.rojoO).r(10, 4, 1, 7, C.rojoO);
    p.r(7, 13, 2, 2, K).r(7, 14, 1, 1, C.oro);
  },
  calavera(p) {
    p.caja(3, 2, 10, 8, C.crema);
    p.caja(5, 10, 6, 3, C.crema);
    p.r(5, 5, 2, 3, K).r(9, 5, 2, 3, K).r(7, 8, 2, 1, K);
    p.r(6, 11, 1, 2, K).r(8, 11, 1, 2, K);
    p.r(4, 3, 3, 1, C.blanco).r(12, 3, 1, 6, C.pajaO);
    p.r(1, 14, 2, 1, C.rojo).r(13, 14, 2, 1, C.rojo);
  },

  // ===== Recursos =====
  oro(p) {
    p.r(4, 2, 8, 12, K).r(2, 4, 12, 8, K).r(3, 3, 10, 10, K);
    p.r(4, 3, 8, 10, C.oro).r(3, 4, 10, 8, C.oro);
    p.r(4, 4, 2, 2, C.blanco).r(11, 6, 1, 5, C.oroO).r(5, 12, 6, 1, C.oroO);
    p.r(7, 5, 2, 6, C.oroO);
  },
  cristal(p) {
    // Cristal de maná
    const filas = [[6, 2], [5, 4], [4, 6], [3, 8], [3, 8], [4, 6], [5, 4], [6, 2], [7, 0]];
    filas.forEach(([x, w], i) => { if (w) p.r(x + 1 - 1, 2 + i, w + 2, 1, K); });
    p.r(7, 1, 2, 1, K).r(7, 11, 2, 1, K);
    filas.forEach(([x, w], i) => { if (w) p.r(x + 1, 2 + i, w, 1, i < 4 ? C.cian : C.azul); });
    p.r(5, 4, 1, 3, C.blanco).r(6, 3, 1, 1, C.blanco).r(9, 6, 2, 3, C.azulO);
    p.r(1, 12, 1, 1, C.cian).r(13, 2, 1, 1, C.cian).r(14, 9, 1, 1, C.blanco).r(2, 4, 1, 1, C.blanco);
  },
  banners(p) {
    // Estrella de los banners
    p.r(7, 0, 2, 16, K).r(0, 6, 16, 3, K).r(3, 3, 10, 10, K);
    p.r(7, 1, 2, 14, C.oro).r(1, 7, 14, 1, C.oro).r(4, 4, 8, 8, C.oro);
    p.r(5, 5, 6, 6, C.oroO).r(6, 6, 4, 4, C.oro).r(7, 7, 2, 2, C.blanco);
    p.r(1, 1, 1, 1, C.cian).r(14, 13, 1, 1, C.cian).r(13, 2, 1, 1, C.blanco);
  },
  // ===== Despensa =====
  estofado(p) {
    // Cuenco humeante con carne y verdura
    p.r(4, 1, 1, 2, C.piedra).r(7, 0, 1, 3, C.piedra).r(10, 1, 1, 2, C.piedra);
    p.r(1, 6, 14, 1, K).r(1, 7, 14, 4, K).r(2, 11, 12, 2, K).r(4, 13, 8, 2, K);
    p.r(2, 6, 12, 2, C.naranja).r(4, 6, 2, 1, C.rojoO).r(9, 6, 2, 1, C.verde).r(7, 7, 2, 1, C.rojoO);
    p.r(2, 8, 12, 3, C.madera).r(3, 11, 10, 2, C.madera).r(5, 13, 6, 1, C.maderaO).r(3, 8, 10, 1, C.paja);
  },
  crepes(p) {
    // Crepes doblados con nata y fresa
    p.r(1, 9, 14, 5, K).r(2, 14, 12, 1, K);
    p.r(2, 10, 12, 4, C.blanco).r(3, 13, 10, 1, C.piedra);
    p.r(2, 4, 12, 6, K).r(3, 5, 10, 5, C.paja).r(3, 5, 10, 1, 0xf0dca0).r(4, 8, 8, 1, C.pajaO);
    p.r(6, 2, 4, 3, K).r(7, 3, 2, 2, C.blanco).r(7, 1, 2, 2, C.rojo).r(8, 1, 1, 1, C.verde);
  },
  te(p) {
    // Taza con vapor
    p.r(5, 0, 1, 2, C.piedra).r(8, 1, 1, 2, C.piedra);
    p.r(1, 4, 11, 1, K).r(1, 5, 11, 7, K).r(2, 12, 9, 2, K).r(11, 6, 4, 5, K);
    p.r(2, 5, 9, 2, C.verdeO).r(2, 7, 9, 5, C.crema).r(3, 12, 7, 1, C.crema).r(12, 7, 2, 3, C.crema).r(13, 8, 1, 1, K);
    p.r(4, 8, 3, 2, C.verde).r(0, 14, 15, 1, K).r(1, 13, 13, 1, C.piedraO);
  },
  pan(p) {
    // Hogaza con miel
    p.r(2, 5, 12, 1, K).r(1, 6, 14, 7, K).r(2, 13, 12, 1, K);
    p.r(3, 6, 10, 1, C.naranja).r(2, 7, 12, 6, C.madera).r(3, 7, 10, 2, C.naranja);
    p.r(4, 8, 1, 3, C.maderaO).r(7, 8, 1, 3, C.maderaO).r(10, 8, 1, 3, C.maderaO);
    p.r(5, 2, 6, 3, K).r(6, 3, 4, 2, C.oro).r(7, 5, 2, 2, C.oro).r(6, 3, 1, 1, C.blanco);
  },
  grimorio(p) {
    // Libro de magia con runa
    p.caja(2, 2, 12, 12, C.lila).r(3, 3, 10, 10, C.lilaO).r(2, 2, 2, 12, C.lilaO);
    p.r(13, 3, 1, 10, C.crema);
    p.r(6, 5, 4, 1, C.oro).r(5, 6, 1, 4, C.oro).r(10, 6, 1, 4, C.oro).r(6, 10, 4, 1, C.oro).r(7, 7, 2, 2, C.cian);
  },
  habitantes(p) {
    // Dos aldeanos
    p.caja(2, 3, 4, 4, 0xf0c8a0).caja(1, 8, 6, 6, C.azul);
    p.caja(10, 2, 4, 4, 0xd8a878).caja(9, 7, 6, 7, C.rojo);
    p.r(2, 3, 4, 1, C.maderaO).r(10, 2, 4, 1, K);
  },
};

export const ICONOS = [...new Set([...HOJA, ...Object.keys(DIBUJOS)])];

/** Crea (una vez) la textura del icono y devuelve su clave, o null si no existe. */
export function icono(scene, id) {
  id = ALIAS[id] || id;
  const d = DIBUJOS[id];
  return d || HOJA.includes(id) ? lienzo(scene, id, d || (() => {})) : null;
}
