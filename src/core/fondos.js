// Escenarios pintados en pixel art (640×360, se ven al doble) y su ambiente: pétalos, luciérnagas, nieve…
// Los archivos están en public/assets/fondos/. Si falta alguno, se dibuja un cielo sencillo en su lugar.
import { pixelar, vista, alCambiarVista } from './pantalla.js';
import { P_UI, mezcla } from './ui.js';
import { escenario } from '../interfaz/escenario.js';

const PANTALLAS = ['sede', 'biblioteca', 'patio', 'liga', 'santuario', 'posada', 'sur', 'bosque', 'paramo', 'nieve', 'examen', 'torre', 'semanal', 'aula', 'cocina', 'valle', 'pradera', 'puerta', 'villa', 'mundo'];
const MASCARAS = ['examen', 'sur', 'torre', 'pradera', 'puerta', 'villa', 'mundo'];
const CAMPOS = ['aldea', 'patio', 'coliseo', 'capital', 'sur', 'bosque', 'paramo', 'nieve', 'examen', 'torre', 'semanal'];
const CENITALES = ['bosque', 'mazmorra', 'plaza', 'santuario'];

export function cargarFondos(scene) {
  const base = 'assets/fondos/';
  for (const n of PANTALLAS) scene.load.image(`fondo_${n}`, `${base}${n}.png`);
  for (const n of MASCARAS) scene.load.image(`mascara_${n}`, `${base}mascaras/${n}.png`);
  for (const n of CAMPOS) scene.load.image(`campo_${n}`, `${base}bt_${n}.png`);
  for (const n of CENITALES) scene.load.image(`cenital_${n}`, `${base}cen_${n}.png`);
  scene.load.image('hoja_iconos', 'assets/iconos.png');
  scene.load.atlas('aldea_atlas', 'assets/aldea.png', 'assets/aldea.json');
}

function reserva(scene, key, w = 640, h = 360) {
  const k = `reserva_${w}x${h}`;
  if (!scene.textures.exists(k)) {
    const t = scene.textures.createCanvas(k, w, h), c = t.getContext();
    for (let y = 0; y < h; y += 6) {
      c.fillStyle = `#${mezcla(0x35507e, 0xe0b98a, Math.min(1, (y / h) * 1.6)).toString(16).padStart(6, '0')}`;
      c.fillRect(0, y, w, 6);
    }
    c.fillStyle = '#4a6a3e'; c.fillRect(0, Math.round(h * 0.62), w, h);
    t.refresh();
  }
  return k;
}

export function texturaFondo(scene, key, w, h) {
  if (!scene.textures.exists(key)) return reserva(scene, key, w, h);
  pixelar(scene.textures.get(key));
  return key;
}

/**
 * Agranda un dibujo lo justo para que tape toda la ventana, sin bordes. El dibujo se apoya en la
 * línea y = base (por defecto, el borde de abajo del diseño) y se recorta por donde sobra.
 */
export function cubrir(img, base = null) {
  alCambiarVista(img, (v) => {
    const alto = base === null ? v.h : base - v.y0, abajo = base === null ? v.y1 : base;
    img.setOrigin(0.5, 1).setPosition(640, abajo).setScale(Math.max(2, v.w / img.width, alto / img.height));
  });
  return img;
}

/**
 * Pone un escenario vivo detrás de la escena (interfaz/escenario.js) y devuelve un contenedor con el velo.
 * opts: velo (0-1, aclara u oscurece con colorVelo) y todo lo que admite Escenario.poner().
 */
export function fondo(scene, nombre, { velo = 0, colorVelo = 0x2a2042, ...op } = {}) {
  const T = scene.textures, dibujo = (k) => (T.exists(k) ? T.get(k).getSourceImage() : null);
  escenario().poner(nombre, dibujo(`fondo_${nombre}`) || dibujo(reserva(scene)), dibujo(`mascara_${nombre}`), { clima: CLIMAS[nombre] || 'polvo', ...op });
  const c = scene.add.container(0, 0);
  if (velo) c.add(scene.add.rectangle(640, 360, 4000, 3120, colorVelo, velo));
  return c;
}

const CLIMAS = {
  pradera: 'petalos', sede: 'brasas', biblioteca: 'polvo', patio: 'petalos', liga: 'petalos', santuario: 'mana', posada: 'luciernagas', sur: 'petalos',
  bosque: 'luciernagas', paramo: 'ascuas', nieve: 'nieve', examen: 'luciernagas', torre: 'chispas', semanal: 'chispas', aula: 'polvo', cocina: 'brasas', valle: 'petalos', puerta: 'runas', villa: 'petalos',
};

/** Fondo pintado dentro de Phaser, para ventanas que tapan una escena. */
function cuadro(scene, nombre, velo) {
  const c = scene.add.container(0, 0);
  c.add(cubrir(scene.add.image(0, 0, texturaFondo(scene, `fondo_${nombre}`))));
  if (velo) c.add(scene.add.rectangle(640, 360, 4000, 3120, 0x2a2042, velo));
  return c;
}

// n: cantidad; col: colores; vx/vy: velocidad en px/s; tam: tamaños en píxeles de interfaz; brillo: parpadea
const TIPOS = {
  petalos: { n: 26, col: [0x8fb8ff, 0x6f9cf0, 0xc4dcff, 0xffffff], vx: [-46, -18], vy: [10, 30], tam: [1, 2], vaiven: 14 },
  hojas: { n: 12, col: [0xc98a3a, 0x9fb04a, 0xe0b050], vx: [-60, -24], vy: [12, 34], tam: [1, 2], vaiven: 18 },
  nieve: { n: 60, col: [0xffffff, 0xdce8f8], vx: [-26, -6], vy: [26, 60], tam: [1, 2], vaiven: 8 },
  cenizas: { n: 28, col: [0xff9a5a, 0x8a6a6a, 0xffc07a], vx: [-14, 20], vy: [-34, -10], tam: [1, 1], vaiven: 10, brillo: true },
  brasas: { n: 14, col: [0xffb050, 0xffd98a], vx: [-6, 6], vy: [-26, -8], tam: [1, 1], vaiven: 8, brillo: true },
  polvo: { n: 20, col: [0xfff0c0, 0xffe09a], vx: [-6, 6], vy: [-6, 6], tam: [1, 1], vaiven: 6, brillo: true },
  luciernagas: { n: 20, col: [0xe8ff8a, 0xfff0a0], vx: [-12, 12], vy: [-10, 8], tam: [1, 2], vaiven: 16, brillo: true },
  mana: { n: 26, col: [0xffe08a, 0x9fd4ff, 0xffffff], vx: [-4, 4], vy: [-24, -8], tam: [1, 2], vaiven: 8, brillo: true },
  chispas: { n: 18, col: [0x7ac0ff, 0xc0e4ff], vx: [-5, 5], vy: [-28, -8], tam: [1, 1], vaiven: 8, brillo: true },
};

/** Partículas lentas de ambiente dentro de un contenedor. zona = [x, y, w, h]. */
export function ambiente(scene, cont, tipo, area = [vista.x0, vista.y0, vista.w, vista.h]) {
  const T = TIPOS[tipo];
  if (!T) return null;
  const g = scene.add.graphics();
  cont.add(g);
  const [ax, ay, aw, ah] = area, r = Math.random, entre = ([a, b]) => a + r() * (b - a);
  const ps = Array.from({ length: T.n }, () => ({
    x: r() * aw, y: r() * ah, vx: entre(T.vx), vy: entre(T.vy), c: T.col[Math.floor(r() * T.col.length)],
    s: P_UI * (T.tam[0] + Math.floor(r() * (T.tam[1] - T.tam[0] + 1))), f: r() * 6.28,
  }));
  let t = 0;
  const paso = (_, dt) => {
    const d = Math.min(50, dt) / 1000;
    t += d;
    g.clear();
    for (const p of ps) {
      p.x = (p.x + p.vx * d + aw) % aw; p.y = (p.y + p.vy * d + ah) % ah;
      const x = ax + p.x + Math.sin(t * 0.9 + p.f) * T.vaiven;
      if (x < ax || x > ax + aw - 4) continue;
      const a = T.brillo ? 0.25 + 0.65 * Math.abs(Math.sin(t * 1.1 + p.f)) : 0.9;
      g.fillStyle(p.c, a).fillRect(Math.round(x / P_UI) * P_UI, ay + Math.round(p.y / P_UI) * P_UI, p.s, p.s);
      if (T.brillo && p.s > P_UI) g.fillStyle(p.c, a * 0.25).fillRect(Math.round(x / P_UI) * P_UI - P_UI, ay + Math.round(p.y / P_UI) * P_UI - P_UI, p.s + 2 * P_UI, p.s + 2 * P_UI);
    }
  };
  scene.events.on('update', paso);
  g.once('destroy', () => scene.events.off('update', paso));
  return g;
}

/** Ventana con marco a un trozo de un escenario. Recorte en píxeles del dibujo; (x, y) es la esquina en pantalla. */
export function ventana(scene, nombre, [sx, sy, sw, sh], x, y) {
  const c = scene.add.container(0, 0), g = scene.add.graphics(), w = sw * 2, h = sh * 2;
  g.fillStyle(0x2a2042, 1).fillRect(x - 6, y - 6, w + 12, h + 12).fillStyle(0xe6cf9c, 1).fillRect(x - 4, y - 4, w + 8, h + 8).fillStyle(0x2a2042, 1).fillRect(x - 2, y - 2, w + 4, h + 4);
  const img = scene.add.image(x - sx * 2, y - sy * 2, texturaFondo(scene, `fondo_${nombre}`)).setOrigin(0).setScale(2).setCrop(sx, sy, sw, sh);
  c.add([g, img]);
  return c;
}

/** Fundido de entrada corto al abrir una escena. */
export function entrada(scene, ms = 260) {
  scene.cameras.main.fadeIn(ms, 42, 32, 66);
}

/** Fondo a pantalla completa para ventanas que tapan la escena. Recoge los clics. */
export function telon(scene, nombre = 'biblioteca', velo = 0.35) {
  const c = cuadro(scene, nombre, velo);
  c.addAt(scene.add.rectangle(640, 360, 4000, 3120, 0x2a2042, 0.02).setInteractive(), 0);
  return c;
}
