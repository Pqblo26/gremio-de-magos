// Dibuja la aldea en pixel art con un Graphics: cambia con la fase, los habitantes
// y el nivel de cada edificio (en ruinas, a nivel 0, solo hay escombros).
import { nivel } from './aldea.js';

const P = 4; // tamaño de "píxel"

function rng(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CIELOS = [
  [0x2b2440, 0x5a3f5c, 0x8a5a5a], // ruinas: atardecer apagado
  [0x2f3f6a, 0x5d6f9a, 0xc79a7a],
  [0x3d5f9a, 0x6f95c8, 0xd8b890],
  [0x4a78c0, 0x86b4e0, 0xe8d0a0],
  [0x4f8ad4, 0x9ccaf0, 0xf0e0b0],
  [0x5aa0e8, 0xb0dcff, 0xfff0c0],
];
const TEJADOS = [0xa8503c, 0x8a4a8a, 0x3c6aa8, 0xb07a3c, 0x4a8a5a, 0x9a3c4a];

export function dibujarAldea(g, x0, y0, w, h, aldea, nombre = '') {
  const W = Math.floor(w / P), H = Math.floor(h / P);
  const px = (gx, gy, gw, gh, col, a = 1) => {
    // Recorta al marco para que nada se salga del dibujo.
    const xa = Math.max(0, gx), xb = Math.min(W, gx + gw), ya = Math.max(0, gy), yb = Math.min(H, gy + gh);
    if (xb <= xa || yb <= ya) return;
    g.fillStyle(col, a).fillRect(x0 + xa * P, y0 + ya * P, (xb - xa) * P, (yb - ya) * P);
  };
  const fase = aldea.fase;
  const r = rng(1234);

  // Cielo
  const cielo = CIELOS[Math.min(fase, CIELOS.length - 1)];
  const hc = 26;
  for (let y = 0; y < hc; y++) {
    const t = y / hc;
    const col = t < 0.5 ? mezcla(cielo[0], cielo[1], t * 2) : mezcla(cielo[1], cielo[2], (t - 0.5) * 2);
    px(0, y, W, 1, col);
  }
  // Nubes
  for (let i = 0; i < 4; i++) {
    const cx = Math.floor(r() * (W - 20)), cy = 3 + Math.floor(r() * 10);
    px(cx, cy, 14, 2, 0xffffff, 0.35); px(cx + 3, cy - 1, 8, 1, 0xffffff, 0.35);
  }
  // Montañas
  for (let i = 0; i < 6; i++) {
    const cx = Math.floor((i / 6) * W + r() * 12), alto = 8 + Math.floor(r() * 9), base = 28;
    for (let k = 0; k < alto; k++) px(cx - k * 1.6, base - alto + k, Math.ceil(k * 3.2) + 1, 1, mezcla(0x4a5478, cielo[1], 0.35));
  }
  // Suelo: más verde cuanto más crece
  const suelo = mezcla(0x6a6a48, 0x5d9a4a, Math.min(1, fase / 3));
  px(0, 26, W, H - 26, suelo);
  for (let i = 0; i < 260; i++) px(Math.floor(r() * W), 27 + Math.floor(r() * (H - 27)), 1, 1, mezcla(suelo, 0x2f4a2a, 0.35 + r() * 0.2));
  // Río
  for (let y = 26; y < H; y++) {
    const xr = Math.floor(W - 22 + Math.sin(y / 6) * 3 - (y - 26) * 0.15);
    px(xr, y, 5, 1, 0x4a7ac0);
    px(xr + 1, y, 2, 1, 0x7aaee0, 0.6);
  }
  // Camino hacia la plaza
  for (let y = 56; y < H; y++) px(Math.floor(W / 2 - 2 + Math.sin(y / 5)), y, 4, 1, 0x9a8460);

  const objetos = []; // { y, dibujar }
  const chimeneas = []; // para el humo animado (coordenadas de rejilla)
  const casa = (gx, gy, tam, techo) => {
    const conChimenea = fase >= 1 && (gx + gy) % 3 === 0;
    if (conChimenea) chimeneas.push([gx + 4 + tam - 2, gy - (3 + Math.floor(tam / 2)) - 5 - (fase >= 4 && tam >= 2 ? 6 : 0)]);
    objetos.push({ y: gy, f: () => {
    const cw = 5 + tam, ch = 3 + Math.floor(tam / 2);
    if (conChimenea) px(gx + cw - 2, gy - ch - 4 - (fase >= 4 && tam >= 2 ? 6 : 0), 1, 2, 0x5a4a4a);
    const pared = fase >= 3 ? 0xd8d0c0 : 0xc8a878;
    px(gx, gy - ch, cw, ch, pared);
    px(gx - 1, gy - ch - 2, cw + 2, 2, techo);
    px(gx, gy - ch - 3, cw, 1, techo);
    px(gx + Math.floor(cw / 2), gy - 2, 1, 2, 0x4a3020);
    if (cw > 5) px(gx + 1, gy - ch + 1, 1, 1, 0xf0e090);
    if (fase >= 4 && tam >= 2) { px(gx, gy - ch - 6, cw, 3, pared); px(gx - 1, gy - ch - 8, cw + 2, 2, techo); px(gx + 1, gy - ch - 5, 1, 1, 0xf0e090); }
  } });
  };
  const ruina = (gx, gy) => objetos.push({ y: gy, f: () => {
    px(gx, gy - 2, 3, 2, 0x7a7680); px(gx + 3, gy - 4, 2, 4, 0x8a8690); px(gx + 5, gy - 1, 2, 1, 0x6a6670);
    px(gx + 1, gy - 3, 1, 1, 0x9a96a0);
  } });
  const arbol = (gx, gy) => objetos.push({ y: gy, f: () => {
    px(gx + 1, gy - 2, 1, 2, 0x5a3a20); px(gx - 1, gy - 6, 5, 4, 0x3f7a3a); px(gx, gy - 7, 3, 1, 0x4f9a4a);
  } });

  // Edificios principales (posición del pie en la cuadrícula)
  const sitio = {
    plaza: [Math.floor(W / 2) - 4, 58], posada: [30, 50], iglesia: [W - 52, 44],
    biblioteca: [36, 76], entreno: [W - 58, 74],
  };
  const n = (id) => nivel(aldea, id);
  for (const [id, [gx, gy]] of Object.entries(sitio)) {
    const lv = n(id);
    if (!lv) { ruina(gx, gy); ruina(gx + 6, gy + 1); continue; }
    if (id === 'posada') objetos.push({ y: gy, f: () => {
      const cw = 10 + lv * 2;
      px(gx, gy - 7, cw, 7, 0xb88a58); px(gx - 1, gy - 10, cw + 2, 3, 0x8a3c2c); px(gx + 1, gy - 11, cw - 2, 1, 0x8a3c2c);
      for (let k = 0; k < lv + 1; k++) px(gx + 2 + k * 3, gy - 5, 1, 2, 0xf0d070);
      px(gx + Math.floor(cw / 2), gy - 3, 2, 3, 0x4a3020);
      px(gx - 3, gy - 7, 2, 2, 0xe8bd5e); px(gx - 2, gy - 9, 1, 2, 0x4a3020); // cartel
    } });
    if (id === 'iglesia') objetos.push({ y: gy, f: () => {
      px(gx, gy - 8, 9, 8, 0xece6d8); px(gx - 1, gy - 10, 11, 2, 0x5a6ab0);
      const t = 6 + lv * 2;
      px(gx + 3, gy - 8 - t, 3, t, 0xf4f0e6); px(gx + 3, gy - 10 - t, 3, 2, 0x5a6ab0); px(gx + 4, gy - 12 - t, 1, 2, 0xe8bd5e);
      px(gx + 4, gy - 4, 1, 4, 0x6a5030); px(gx + 4, gy - 6 - t + 2, 1, 1, 0xe8bd5e);
    } });
    if (id === 'biblioteca') objetos.push({ y: gy, f: () => {
      const cw = 10 + lv;
      px(gx, gy - 9, cw, 9, 0x9a96b0); px(gx - 1, gy - 10, cw + 2, 1, 0x7a7690);
      for (let k = 0; k < 3 + Math.floor(lv / 2); k++) px(gx + Math.floor(cw / 2) - 2 - k + 2, gy - 12 - k, 4 + (k ? 0 : 0) - 0, 1, 0x6a5ac0);
      g.fillStyle(0x7a6ad0, 1).fillCircle(x0 + (gx + cw / 2) * P, y0 + (gy - 10) * P, (2 + lv * 0.5) * P);
      for (let k = 0; k < Math.min(4, lv + 1); k++) px(gx + 1 + k * 3, gy - 6, 1, 3, 0x2a2a50);
      px(gx + Math.floor(cw / 2), gy - 3, 2, 3, 0x3a2a20);
    } });
    if (id === 'entreno') objetos.push({ y: gy, f: () => {
      px(gx - 2, gy - 8, 20, 8, 0xa89060, 0.6);
      for (let k = 0; k < 21; k += 3) px(gx - 2 + k, gy - 9, 1, 2, 0x6a4a2a);
      px(gx - 2, gy - 8, 20, 1, 0x6a4a2a, 0.8);
      for (let k = 0; k < lv; k++) { const dx = gx + 1 + k * 3; px(dx, gy - 5, 1, 4, 0x6a4a2a); px(dx - 1, gy - 4, 3, 1, 0x6a4a2a); px(dx, gy - 6, 1, 1, 0xd8c090); }
    } });
    if (id === 'plaza') objetos.push({ y: gy, f: () => {
      px(gx - 6, gy - 4, 20, 6, 0xb0a890); // empedrado
      g.fillStyle(0x8a8aa0, 1).fillCircle(x0 + (gx + 4) * P, y0 + (gy - 2) * P, 3.2 * P);
      g.fillStyle(0x6aaee8, 1).fillCircle(x0 + (gx + 4) * P, y0 + (gy - 2) * P, 2.2 * P);
      px(gx + 3, gy - 6, 2, 4, 0x9a9ab0);
      for (let k = 0; k < lv; k++) {
        const sx = gx - 10 + (k % 3) * 12 + (k >= 3 ? 6 : 0), sy = gy + 4 + (k >= 3 ? 4 : 0);
        px(sx, sy - 3, 5, 3, 0x8a6a4a); px(sx - 1, sy - 5, 7, 2, TEJADOS[k % TEJADOS.length]);
      }
      // Estandarte del gremio
      px(gx + 12, gy - 14, 1, 14, 0x5a4030); px(gx + 13, gy - 14, 5, 4, 0x4d6fd0); px(gx + 13, gy - 13, 5, 1, 0xe8bd5e);
    } });
  }

  // Casas según los habitantes (y escombros que van desapareciendo)
  const ocupado = Object.values(sitio).map(([gx, gy]) => [gx - 8, gy - 14, gx + 24, gy + 6]);
  if (aldea.obras?.huerto) ocupado.push([6,59,25,73]);
  const libre = (gx, gy) => !ocupado.some(([a, b, c, d]) => gx > a - 6 && gx < c && gy > b && gy < d + 6) && gx < W - 30;
  const numCasas = Math.min(46, Math.floor(aldea.habitantes <= 0 ? 0 : 4 * Math.log2(1 + aldea.habitantes / 60)) + fase * 2);
  const ruinas = Math.max(0, 12 - fase * 3 - Math.floor(numCasas / 4));
  let puestos = 0, intentos = 0;
  while (puestos < numCasas && intentos < 600) {
    intentos++;
    const gx = 4 + Math.floor(r() * (W - 34)), gy = 34 + Math.floor(r() * (H - 37));
    if (!libre(gx, gy)) continue;
    ocupado.push([gx - 2, gy - 6, gx + 8, gy + 1]);
    casa(gx, gy, Math.floor(r() * (1 + Math.min(3, fase))), TEJADOS[Math.floor(r() * TEJADOS.length)]);
    puestos++;
  }
  for (let i = 0, k = 0; i < ruinas && k < 300; k++) {
    const gx = 4 + Math.floor(r() * (W - 34)), gy = 34 + Math.floor(r() * (H - 37));
    if (!libre(gx, gy)) continue;
    ocupado.push([gx - 1, gy - 4, gx + 8, gy + 1]);
    ruina(gx, gy); i++;
  }
  for (let i = 0; i < 14; i++) {
    const gx = r() < 0.5 ? Math.floor(r() * 8) : W - 18 + Math.floor(r() * 6), gy = 32 + Math.floor(r() * (H - 34));
    arbol(gx, gy);
  }
  objetos.sort((a, b) => a.y - b.y).forEach((o) => o.f());

  // Obras públicas. La variante elegida decide los detalles del paisaje.
  const obras = aldea.obras || {};
  if (obras.puente) {
    const x = W-34, y = 60;
    px(x-1,y-2,16,6,0x51371f);
    px(x,y-1,14,4,0xc78850);
    for (let k=0;k<14;k+=2) px(x+k,y-1,1,4,0xe5ae72);
    for (const k of [0,4,9,13]) px(x+k,y-4,1,4,0x603d2e);
    px(x,y-4,14,1,0x93542e);
    if (obras.puente === 'peaje') {
      px(x+14,y-5,6,8,0xae7746); px(x+15,y-4,4,3,0x553535);
      px(x+13,y-7,8,2,0xa43e42); px(x+14,y-8,6,1,0xe0604c);
    } else for (const k of [0,13]) px(x+k,y-5,1,2,0xffdb88);
  }
  if (obras.huerto) {
    px(6,60,19,12,0x644337); px(7,61,17,10,0x9b6343);
    for (let y=62;y<71;y+=3) {
      px(7,y+1,17,1,0x49382a);
      for (let x=8;x<24;x+=3) {
        px(x,y,2,1,0x338546);
        px(x,y-1,1,1,obras.huerto === 'comedor' ? 0xf0804d : 0xe7be56);
      }
    }
    for (let x=6;x<26;x+=3) px(x,69,1,4,0xe6be82);
    px(6,70,19,1,0xc59764);
  }
  if (obras.faro) {
    const x = W-19, luz = obras.faro === 'guia' ? 0x85e3ff : 0xffd675;
    px(x-4,17,9,16,0x514967); px(x-3,18,7,14,0xc5c2c0); px(x-3,18,2,14,0xede2c9);
    px(x-5,31,11,3,0x736780); px(x-5,16,11,2,0x494065);
    px(x-3,11,7,5,0x433e5e); px(x-2,12,5,4,luz); px(x,13,1,2,0xfffce5);
    for (let k=0;k<5;k++) px(x-k,7+k,2*k+1,1,0xac4748);
    px(x-2,22,2,3,0x403755); px(x-1,27,3,4,0x51415a);
    for (let k=0;k<15;k++) px(x-4-k,13-Math.floor(k/6),1,2+2*Math.floor(k/6),luz,0.42-0.025*k);
  }

  // Murallas: línea al frente y torres a los lados
  const mur = n('murallas');
  if (mur) {
    const alto = 2 + mur, piedra = 0x8a8494;
    px(0, H - alto, W, alto, piedra);
    for (let k = 0; k < W; k += 4) px(k, H - alto - 1, 2, 1, piedra);
    px(0, H - alto, W, 1, 0xa8a2b2);
    for (const tx of [2, Math.floor(W / 2) - 3, W - 9]) {
      if (tx === Math.floor(W / 2) - 3) { px(tx, H - alto - 1, 7, alto + 1, 0x4a3020); continue; } // puerta
      px(tx, H - alto - 4 - mur, 7, alto + 4 + mur, 0x7a7484); px(tx - 1, H - alto - 6 - mur, 9, 2, 0x5a6ab0);
    }
    if (mur >= 3) { px(0, 30, 2, H - 30, piedra); px(W - 2, 30, 2, H - 30, piedra); }
  } else {
    for (let k = 0; k < W; k += 11) px(k, H - 2, 3, 2, 0x7a7680);
  }
  void nombre;
  return { chimeneas, W, H };
}

const PIELES = [0xf0c8a0, 0xd8a878, 0xa87850, 0xf8dcc0];
const ROPA = [0x8a3c3c, 0x3c5a8a, 0x6a8a3c, 0x8a7a3c, 0x6a3c8a, 0x3c8a7a, 0xc08a5a, 0xd8d0c0];
const PELO = [0x3a2a1a, 0x8a5a2a, 0xe8d8a0, 0x2a2a2a, 0xc0c0c8, 0xa04a2a];

/**
 * Da vida a la aldea dibujada: aldeanos que pasean por las calles y humo en las chimeneas.
 * Devuelve el reloj que lo mueve (hay que quitarlo al salir de la pestaña).
 */
export function animarAldea(scene, agregar, x0, y0, aldea, info) {
  const { W, H, chimeneas } = info;
  const fase = aldea.fase;
  const r = Math.random;
  const yCalle = 60, xCalle = Math.floor(W / 2);
  // Puntos por los que se camina: la calle principal y la calle de la plaza
  const destino = () => (r() < 0.5
    ? [xCalle - 1 + Math.floor(r() * 3), yCalle + Math.floor(r() * (H - yCalle - 6))]
    : [10 + Math.floor(r() * (W - 44)), yCalle + Math.floor(r() * 3)]);
  const n = fase === 0 ? 1 : Math.min(16, 2 + fase * 2 + Math.floor(aldea.habitantes / 8000));
  const gente = [];
  for (let i = 0; i < n; i++) {
    const g = scene.add.graphics();
    const pelo = PELO[i % PELO.length], piel = PIELES[i % PIELES.length], ropa = ROPA[(i * 3) % ROPA.length];
    const pintar = (paso) => {
      g.clear();
      g.fillStyle(0x000000, 0.25).fillRect(-P / 2, -P / 2, 3 * P, P);
      g.fillStyle(pelo, 1).fillRect(0, -5 * P, 2 * P, P);
      g.fillStyle(piel, 1).fillRect(0, -4 * P, 2 * P, P);
      g.fillStyle(ropa, 1).fillRect(0, -3 * P, 2 * P, 2 * P);
      g.fillStyle(0x3a2a20, 1);
      if (paso) g.fillRect(0, -P, P, P); else g.fillRect(P, -P, P, P);
    };
    const [sx, sy] = fase === 0 ? [xCalle, yCalle + 4] : destino();
    const p = { g, pintar, x: sx, y: sy, dest: destino(), espera: Math.floor(r() * 40), paso: 0, t: 0 };
    pintar(0);
    agregar(g);
    gente.push(p);
  }
  const humo = [];
  let tick = 0;
  const colocar = (o, gx, gy) => o.setPosition(x0 + Math.round(gx) * P, y0 + Math.round(gy) * P);
  gente.forEach((p) => colocar(p.g, p.x, p.y));
  return scene.time.addEvent({ delay: 60, loop: true, callback: () => {
    tick++;
    for (const p of gente) {
      if (!p.g.active) continue;
      if (p.espera > 0) { p.espera--; continue; }
      // Camina primero en horizontal y luego en vertical, como por las calles
      const dx = p.dest[0] - p.x, dy = p.dest[1] - p.y;
      if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) { p.dest = destino(); p.espera = 20 + Math.floor(r() * 60); p.pintar(0); continue; }
      const v = 0.18;
      if (Math.abs(dx) >= 0.3) p.x += Math.sign(dx) * Math.min(v, Math.abs(dx)); else p.y += Math.sign(dy) * Math.min(v, Math.abs(dy));
      if (++p.t % 4 === 0) { p.paso ^= 1; p.pintar(p.paso); }
      colocar(p.g, p.x, p.y);
      p.g.setDepth(p.y);
    }
    // Humo: una bocanada nueva cada poco en una chimenea al azar
    if (chimeneas.length && tick % 7 === 0 && humo.length < 14) {
      const [cx, cy] = chimeneas[Math.floor(r() * chimeneas.length)];
      const g = scene.add.graphics();
      g.fillStyle(0xd8d8e0, 1).fillRect(0, 0, P, P);
      agregar(g);
      humo.push({ g, x: cx, y: cy, vida: 0 });
    }
    for (let i = humo.length - 1; i >= 0; i--) {
      const h = humo[i];
      if (!h.g.active) { humo.splice(i, 1); continue; }
      h.vida++;
      if (h.vida % 3 === 0) { h.y -= 1; if (r() < 0.4) h.x += 1; }
      h.g.setAlpha(Math.max(0, 0.7 - h.vida / 30));
      colocar(h.g, h.x, h.y);
      if (h.vida > 20 && h.g.width !== 2) { h.g.clear().fillStyle(0xd8d8e0, 1).fillRect(0, 0, 2 * P, P); }
      if (h.vida >= 21) { h.g.destroy(); humo.splice(i, 1); }
    }
  } });
}

function mezcla(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}
