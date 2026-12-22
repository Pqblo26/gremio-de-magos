// La aldea dibujada: un valle de 640×328 con los edificios encima (atlas public/assets/aldea.png).
// Cambia con la fase, los niveles de cada edificio, los habitantes y las obras públicas.
import { pixelar } from './pantalla.js';
import { texturaFondo, ambiente } from './fondos.js';
import { mezcla } from './ui.js';

export const VALLE = { w: 640, h: 328 };

// Solar de cada edificio: centro y línea del suelo
export const SOLAR = { iglesia: [212, 158], biblioteca: [318, 160], plaza: [306, 268], posada: [128, 214], entreno: [436, 318], murallas: [462, 196] };
// Casas por orden de llegada
const CASAS = [
  [176, 320, 1], [118, 322, 5], [270, 322, 8], [334, 324, 3], [34, 94, 4], [292, 82, 2], [100, 84, 7], [436, 92, 9],
  [344, 84, 6], [500, 90, 10], [30, 174, 8], [28, 300, 1], [560, 96, 4], [30, 238, 6], [160, 78, 5], [232, 76, 9],
];
const CAMINOS = [
  [[4, 88], [62, 88], [118, 92], [176, 152], [238, 182], [300, 180], [378, 180]],
  [[62, 92], [60, 180], [64, 250], [60, 322]],
  [[378, 8], [378, 90], [378, 180], [380, 250], [380, 322]],
  [[238, 190], [230, 250], [230, 322]],
  [[384, 188], [430, 226], [486, 244], [524, 220], [530, 140], [618, 76]],
];
const nivel = (a, id) => a.edificios?.[id] || 0;

/**
 * Pinta la aldea dentro de un contenedor. opts: x, y, escala. Devuelve el contenedor;
 * al destruirlo se paran la gente, el humo y las luces.
 */
export function pintarAldea(scene, aldea, opts = {}) {
  const c = scene.add.container(opts.x || 0, opts.y || 0).setScale(opts.escala || 1);
  const fase = aldea.fase, obras = aldea.obras || {};
  const atlas = scene.textures.exists('aldea_atlas');
  if (atlas) pixelar(scene.textures.get('aldea_atlas'));
  c.add(scene.add.image(0, 0, texturaFondo(scene, 'fondo_valle', 640, 328)).setOrigin(0));
  const suelo = scene.add.graphics();
  c.add(suelo);
  const piezas = [], chimeneas = [], luces = [];
  const poner = (marco, x, y, extra = {}) => {
    if (!atlas) return null;
    const img = scene.add.image(Math.round(x), Math.round(y), 'aldea_atlas', marco).setOrigin(0.5, 1);
    if (extra.tinte) img.setTint(extra.tinte);
    if (extra.espejo) img.setFlipX(true);
    if (extra.escala) img.setScale(extra.escala);
    suelo.fillStyle(0x16240f, 0.38).fillEllipse(x + 4, y - 3, img.width * 0.98, 16);
    piezas.push([y + (extra.capa || 0), img]);
    if (extra.humo) chimeneas.push([x + extra.humo[0], y + extra.humo[1]]);
    return img;
  };

  // Pavimento de la plaza y murete de tierra bajo los solares
  const pz = nivel(aldea, 'plaza'), [px, py] = SOLAR.plaza;
  if (pz) {
    const rx = 44 + pz * 5, ry = 18 + pz * 3;
    for (let y = -ry; y <= ry; y += 6) {
      const m = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2) / 10) * 10;
      for (let x = -m; x < m; x += 10) {
        const s = ((x * 7 + y * 13) % 17 + 17) % 17;
        const des = ((y / 6) & 1) * 5;
        suelo.fillStyle(0x4a4238, 1).fillRect(px + x + des, py - 12 + y, 10, 6);
        suelo.fillStyle(mezcla(0x9a8d78, 0xb7aa92, s / 17), 1).fillRect(px + x + des, py - 12 + y, 9, 5);
        suelo.fillStyle(0xc9bda6, 1).fillRect(px + x + des + 1, py - 12 + y, 6, 1);
      }
    }
  }

  // Ruinas donde todavía no se ha construido
  const solares = Object.entries(SOLAR);
  solares.forEach(([id, [x, y]], i) => {
    if (nivel(aldea, id)) return;
    poner(i % 2 ? 'ruina1' : 'ruina2', x, y, { espejo: i % 3 === 0 });
  });
  const ig = nivel(aldea, 'iglesia'), bi = nivel(aldea, 'biblioteca'), po = nivel(aldea, 'posada'), en = nivel(aldea, 'entreno'), mu = nivel(aldea, 'murallas');
  if (ig) poner(ig >= 4 ? 'iglesia2' : 'iglesia1', ...SOLAR.iglesia);
  if (bi) poner(bi >= 5 ? 'biblioteca3' : bi >= 3 ? 'biblioteca2' : 'biblioteca1', ...SOLAR.biblioteca);
  if (po) poner(po >= 4 ? 'posada3' : po >= 2 ? 'posada1' : 'posada2', ...SOLAR.posada, { humo: po >= 4 ? [30, -90] : po >= 2 ? [22, -92] : [24, -88] });
  if (en) {
    poner('entreno', ...SOLAR.entreno);
    if (en >= 2) poner('muneco', 412, 246, { escala: 0.5 });
    if (en >= 4) poner('muneco', 440, 252, { escala: 0.5, espejo: true });
  }
  if (pz) {
    poner(pz >= 3 ? 'fuente' : 'pozo', px, py + 6);
    if (pz >= 2) poner('puesto', px - 58, py - 4, { escala: 1 });
    if (pz >= 4) poner('puesto', px + 60, py - 6, { espejo: true, tinte: 0xb8d0ff });
  }
  if (mu) {
    if (mu >= 5) poner('castillo', ...SOLAR.murallas);
    else poner(mu >= 3 ? 'torre2' : 'torre1', ...SOLAR.murallas);
    if (mu >= 2) poner(mu >= 4 ? 'torre2' : 'torre1', 594, 326);
    if (mu >= 3) poner(mu >= 4 ? 'torre2' : 'torre1', 604, 130, { espejo: true });
  }
  // Casas y tiendas de campaña según los habitantes
  const n = fase === 0 ? 0 : Math.min(CASAS.length, 1 + fase * 2 + Math.floor(Math.log2(1 + aldea.habitantes / 400)));
  if (fase <= 1) {
    poner('tienda', 176, 262, { escala: 1 });
    if (fase === 1) poner('tienda', 276, 322, { espejo: true, tinte: 0xd8e4ff });
  }
  CASAS.slice(0, n).forEach(([x, y, k], i) => {
    if (fase <= 1 && k === 8) return;
    poner(`casa${k}`, x, y, { humo: k === 10 ? undefined : i % 2 ? [20, -76] : [-18, -76] });
  });
  if (fase >= 1 && fase <= 3) poner('valla', 128, 252, { capa: -40 });

  // Obras públicas
  if (obras.puente) poner('puente', 572, 252, { tinte: obras.puente === 'peaje' ? 0xffe0b0 : undefined });
  if (obras.faro) { poner('faro', 566, 190); luces.push([566, 92, obras.faro === 'guia' ? 0x85e3ff : 0xffd675]); }
  if (obras.huerto) {
    suelo.fillStyle(0x5a3c24, 1).fillRect(406, 208, 70, 1);
    for (let i = 0; i < 5; i++) {
      suelo.fillStyle(0x6b4a2c, 1).fillRect(500, 262 + i * 11, 52, 9).fillStyle(0x4a3220, 1).fillRect(500, 270 + i * 11, 52, 2);
      for (let j = 0; j < 9; j++) {
        const col = obras.huerto === 'comedor' ? 0xe06a3a : 0xffc93c;
        suelo.fillStyle(0x4f8a34, 1).fillRect(502 + j * 6, 260 + i * 11, 2, 6).fillStyle(col, 1).fillRect(501 + j * 6, 257 + i * 11, 4, 4).fillStyle(0xfff0b0, 1).fillRect(501 + j * 6, 257 + i * 11, 1, 2);
      }
    }
  }

  const gente = crearGente(scene, aldea);
  for (const p of gente) piezas.push([p.y, p.g]);
  const orden = scene.add.container(0, 0);
  orden.add(piezas.map(([z, o]) => { o.z0 = z; return o; }));
  orden.sort('z0');
  c.add(orden);
  const humo = scene.add.graphics(), brillo = scene.add.graphics();
  c.add([humo, brillo]);

  // Vida: gente que pasea por los caminos, humo de las chimeneas y luces
  const bocanadas = [];
  let t = 0;
  const paso = (_, ms) => {
    const dt = Math.min(60, ms) / 1000;
    t += dt;
    for (const p of gente) p.mover(dt);
    if ((t * 10 | 0) % 3 === 0) orden.sort('z0');
    if (chimeneas.length && bocanadas.length < chimeneas.length * 4 && Math.random() < dt * chimeneas.length * 1.2) {
      const [x, y] = chimeneas[Math.floor(Math.random() * chimeneas.length)];
      bocanadas.push({ x, y, v: 0 });
    }
    humo.clear();
    for (let i = bocanadas.length - 1; i >= 0; i--) {
      const b = bocanadas[i];
      b.v += dt; b.y -= 9 * dt; b.x += (3 + Math.sin(b.v * 2)) * dt;
      if (b.v > 3) { bocanadas.splice(i, 1); continue; }
      const s = 2 + Math.floor(b.v * 1.4);
      humo.fillStyle(0xe8e4e0, 0.55 * (1 - b.v / 3)).fillRect(Math.round(b.x), Math.round(b.y), s + 1, s);
    }
    brillo.clear();
    for (const [x, y, col] of luces) {
      const a = 0.25 + 0.15 * Math.sin(t * 2);
      brillo.fillStyle(col, a).fillCircle(x, y, 16).fillStyle(col, a * 0.5).fillCircle(x, y, 28);
    }
  };
  scene.events.on('update', paso);
  c.once('destroy', () => scene.events.off('update', paso));
  ambiente(scene, c, 'petalos', [24, 0, 592, 320]);
  c.numeroCasas = n;
  return c;
}

const PIELES = [0xf0c8a0, 0xe0b088, 0xc89068], ROPA = [0x4a78c8, 0xb84a3e, 0x4a8a52, 0xd8a440, 0x8a5ab0, 0xe8dcc0, 0x6a4a34], PELO = [0x3a2418, 0x8a5a30, 0xd8b060, 0x9a9aa8, 0x7a3020];

function crearGente(scene, aldea) {
  const n = aldea.fase === 0 ? 2 : Math.min(22, 3 + aldea.fase * 3 + Math.floor(aldea.habitantes / 9000));
  const r = Math.random;
  return Array.from({ length: n }, (_, i) => {
    const g = scene.add.graphics();
    const ruta = CAMINOS[i % CAMINOS.length];
    let k = Math.floor(r() * (ruta.length - 1)), s = 1;
    const desvio = [r() * 10 - 5, r() * 8 - 4];
    const p = { g, x: ruta[k][0] + desvio[0], y: ruta[k][1] + desvio[1] };
    const piel = PIELES[i % 3], ropa = ROPA[(i * 3) % ROPA.length], pelo = PELO[(i * 2) % PELO.length], falda = i % 2;
    let espera = r() * 2, reloj = 0, cuadro = -1;
    const pintar = (f) => {
      if (f === cuadro) return;
      cuadro = f;
      g.clear();
      g.fillStyle(0x10180a, 0.35).fillRect(-4, -1, 9, 2);
      g.fillStyle(0x24160e, 1).fillRect(-3, -13, 6, 12);
      g.fillStyle(pelo, 1).fillRect(-2, -12, 4, 2);
      g.fillStyle(piel, 1).fillRect(-2, -10, 4, 2);
      g.fillStyle(ropa, 1).fillRect(-3, -8, 6, falda ? 5 : 4);
      g.fillStyle(mezcla(ropa, 0xffffff, 0.3), 1).fillRect(-3, -8, 2, 3);
      g.fillStyle(0x3a2418, 1).fillRect(-3 + (f ? 1 : 0), -3, 2, 3).fillRect(1 - (f ? 1 : 0), -3, 2, 3);
    };
    pintar(0);
    const colocar = () => { g.setPosition(Math.round(p.x), Math.round(p.y)); g.z0 = p.y; };
    colocar();
    p.mover = (dt) => {
      if (espera > 0) { espera -= dt; pintar(0); return; }
      const sig = k + s;
      if (sig < 0 || sig >= ruta.length) { s = -s; espera = 0.5 + r() * 2; return; }
      const [dx, dy] = [ruta[sig][0] + desvio[0] - p.x, ruta[sig][1] + desvio[1] - p.y];
      const d = Math.hypot(dx, dy), v = 13 * dt;
      if (d <= v) { k = sig; if (r() < 0.25) espera = 0.6 + r() * 2.4; } else { p.x += dx / d * v; p.y += dy / d * v; }
      reloj += dt;
      pintar(Math.floor(reloj * 5) & 1);
      colocar();
    };
    return p;
  });
}
