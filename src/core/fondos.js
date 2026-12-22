// Escenarios pintados en pixel art (640×360, se ven al doble) y su ambiente: pétalos, luciérnagas, nieve…
// Los archivos están en public/assets/fondos/. Si falta alguno, se dibuja un cielo sencillo en su lugar.
import { P_UI, mezcla } from './ui.js';

const PANTALLAS = ['titulo', 'sede', 'biblioteca', 'patio', 'liga', 'santuario', 'posada', 'sur', 'bosque', 'paramo', 'nieve', 'examen', 'torre', 'semanal', 'aula', 'cocina', 'valle', 'mapa'];
const CAMPOS = ['aldea', 'patio', 'coliseo', 'capital', 'sur', 'bosque', 'paramo', 'nieve', 'examen', 'torre', 'semanal'];
const CENITALES = ['bosque', 'mazmorra', 'plaza', 'santuario'];

export function cargarFondos(scene) {
  const base = 'assets/fondos/';
  for (const n of PANTALLAS) scene.load.image(`fondo_${n}`, `${base}${n}.png`);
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
  scene.textures.get(key).setFilter(1);
  return key;
}

/** Pinta un escenario a pantalla completa. opts.velo oscurece (0-1); opts.ambiente anima; opts.y desplaza. */
export function fondo(scene, nombre, opts = {}) {
  const c = scene.add.container(0, 0);
  const img = scene.add.image(0, opts.y || 0, texturaFondo(scene, `fondo_${nombre}`)).setOrigin(0).setScale(2);
  c.add(img);
  if (opts.velo) c.add(scene.add.rectangle(640, 360, 1280, 720, opts.colorVelo ?? 0x1a0f0a, opts.velo));
  if (opts.ambiente !== false) ambiente(scene, c, opts.ambiente || AMBIENTE[nombre] || 'polvo');
  c.imagen = img;
  return c;
}

const AMBIENTE = {
  titulo: 'petalos', sede: 'brasas', biblioteca: 'polvo', patio: 'hojas', liga: 'hojas', santuario: 'mana', posada: 'luciernagas', sur: 'petalos',
  bosque: 'luciernagas', paramo: 'cenizas', nieve: 'nieve', examen: 'hojas', torre: 'chispas', semanal: 'mana', aula: 'polvo', cocina: 'brasas', valle: 'petalos',
};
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
export function ambiente(scene, cont, tipo, area = [0, 0, 1280, 720]) {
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

/** Fundido de entrada corto al abrir una escena. */
export function entrada(scene, ms = 260) {
  scene.cameras.main.fadeIn(ms, 20, 12, 8);
}
