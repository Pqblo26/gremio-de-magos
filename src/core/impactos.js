// Golpes y hechizos al llegar al rival, en pixel art: tajos, llamas, hielo, viento, chispazos y magia.
import { bola, anillo, trazo } from './pixelFx.js';

const PISTAS = [
  ['fuego', /fueg|llam|ígne|igne|infiern|ascua|brasa|incendi|explosi|volc|phoenix|fénix|sol\b/i],
  ['hielo', /hiel|escarch|glaci|ventisc|nieve|congel|invern|frío/i],
  ['viento', /vient|torbell|tornad|ráfag|rafag|vendaval|cicl|waldgose|\bwind\b|\balas\b/i],
  ['rayo', /rayo|relámp|relamp|trueno|torment|\bstorm\b|chisp|eléctr|electr|judradjim/i],
  ['agua', /agua|\bola\b|marea|torrent/i],
  ['tierra', /piedra|tierra|sísm|gólem|bargland|\boro\b/i],
  ['tajo', /cort|tajo|espada|reelseiden|hilos|afilad|doragate/i],
];
const TONOS = { fuego: [0xfff1a8, 0xffb02e, 0xef5a2a, 0x8a2a2a], hielo: [0xffffff, 0xc9f2ff, 0x7fc9f5, 0x3f7fd0], viento: [0xffffff, 0xd8ffe0, 0x8fe0a8, 0x4fae8a], rayo: [0xffffff, 0xfff49a, 0xffd23c, 0x8a6bff], agua: [0xffffff, 0xaee4ff, 0x4aa3ee, 0x2a5fc0], tierra: [0xffe9b0, 0xd6a35c, 0x9a6a3a, 0x5a3d28] };

/** Qué clase de impacto le toca a un golpe por su nombre y su estilo. */
export const claseDe = (nombre = '', estilo = '') => PISTAS.find(([, re]) => re.test(nombre))?.[0] || (['golpe', 'strike', 'dash'].includes(estilo) ? 'tajo' : 'magia');

/** Color del elemento, o el de la escuela si no tiene uno propio. */
export const tonoDe = (clase, color) => TONOS[clase]?.[2] ?? color;

const azar = (a, b) => a + Math.random() * (b - a);

/** Dibuja el impacto sobre (x, y), el centro del cuerpo. dir: hacia dónde va el golpe. fuerte lo hace mayor. */
export function impacto(scene, x, y, { clase = 'magia', color = 0xffffff, fuerte = false, dir = 1, vel = 1 } = {}) {
  const g = scene.add.graphics().setDepth(36), T = TONOS[clase] || [0xffffff, 0xffffff, color, color], R = fuerte ? 88 : 62;
  const n = { tajo: 9, magia: 14 }[clase] || 18;
  const p = Array.from({ length: fuerte ? n + 8 : n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + azar(-.3, .3), v: azar(.5, 1.1), s: azar(6, fuerte ? 14 : 10), x: azar(-36, 36), c: T[i % 4], t: azar(0, .25) }));
  const inclina = azar(-.35, .35), o = { k: 0 };
  const pinta = () => {
    const k = o.k, f = 1 - k, sale = 1 - f * f * f;
    g.clear();
    if (k < .12) { bola(g, x, y, R * .45, 0xffffff, .8); bola(g, x, y, R * .7, T[1], .35); }
    if (clase === 'tajo') {
      // Media luna que barre de arriba abajo
      const a0 = -1.9 + inclina, barrido = 3.4 * Math.min(1, k * 2.6), de = a0 + 3.4 * Math.max(0, k * 2 - .75);
      for (let a = de; a < a0 + barrido; a += .07) {
        const m = (a - a0) / 3.4, grosor = Math.sin(Math.min(1, m) * Math.PI) * R * .34 * f + 3;
        const cx = x + Math.cos(a) * R * dir * .95 - R * .3 * dir, cy = y + Math.sin(a) * R * .95;
        g.fillStyle(color, .9).fillRect(Math.round(cx / 4) * 4 - grosor / 2 - 3, Math.round(cy / 4) * 4 - grosor / 2 - 3, grosor + 6, grosor + 6);
        g.fillStyle(0xffffff, 1).fillRect(Math.round(cx / 4) * 4 - grosor / 2, Math.round(cy / 4) * 4 - grosor / 2, grosor, grosor);
      }
    }
    if (clase === 'viento') for (let j = 0; j < 3; j++) for (let a = 0; a < 4.6; a += .16) { const r = R * (.35 + j * .3) * (.6 + sale * .6), b = a + k * 9 + j * 2, s = 3 + a * 1.4; g.fillStyle(T[j], f).fillRect(x + Math.cos(b) * r - s / 2, y + Math.sin(b) * r * .42 + (j - 1) * 30 - s / 2, s, s); }
    if (clase === 'rayo') for (let j = -1; j <= 1; j++) {
      if ((Math.floor(k * 14) + j) % 2 === 0 && k > .1) continue;
      let px = x + j * 34 + azar(-8, 8), py = y - R * 2.2;
      while (py < y + 40) { const nx = x + j * 20 + azar(-22, 22), ny = py + azar(22, 38); trazo(g, px, py, nx, ny, 12, T[2], .8 * f); trazo(g, px, py, nx, ny, 5, 0xffffff, f); px = nx; py = ny; }
    }
    if (clase === 'magia') {
      for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4 + inclina, r0 = R * sale * .5, r1 = R * (.6 + sale * .9) * (j % 2 ? .7 : 1); trazo(g, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 9 * f, j % 2 ? color : 0xffffff, f); }
    }
    if (clase === 'hielo') for (const q of p.slice(0, 7)) {
      // Cristales que brotan del suelo y se deshacen
      const h = q.s * 11 * Math.min(1, k * 5) * (k > .6 ? 1 - (k - .6) * 2.5 : 1), w = q.s * 2.4, bx = x + q.x * 1.3, by = y + 58;
      if (h > 2) { g.fillStyle(T[3], 1).fillTriangle(bx - w, by, bx + w, by, bx + q.x * .3, by - h - 6).fillStyle(T[2], 1).fillTriangle(bx - w + 4, by, bx + w - 4, by, bx + q.x * .3, by - h).fillStyle(T[0], .9).fillTriangle(bx - w + 4, by, bx, by, bx + q.x * .3, by - h); }
    }
    if (clase !== 'rayo' && clase !== 'viento') anillo(g, x, y, R * (.4 + sale), T[2], f * .8, fuerte ? 8 : 6, R * (.4 + sale) * .8);
    for (const q of p) {
      const kk = Math.max(0, k - q.t) / (1 - q.t), s = q.s * (1 - kk);
      if (s < 1) continue;
      let qx = x + Math.cos(q.a) * R * 1.5 * q.v * kk, qy = y + Math.sin(q.a) * R * 1.2 * q.v * kk;
      if (clase === 'fuego') { qx = x + q.x * (1 + kk) + Math.sin(kk * 7 + q.a) * 8; qy = y + 46 - kk * R * 2 * q.v; } else if (clase === 'tierra' || clase === 'agua' || clase === 'hielo') qy += kk * kk * 120 - kk * 50;
      const z = clase === 'fuego' ? s * 2.4 : s * 1.3, c = clase === 'fuego' ? T[Math.min(3, Math.floor(kk * 4))] : q.c;
      g.fillStyle(c, 1).fillRect(Math.round(qx / 2) * 2 - z / 2, Math.round(qy / 2) * 2 - z / 2, z, z);
    }
  };
  pinta();
  scene.tweens.add({ targets: o, k: 1, duration: (fuerte ? 560 : 430) / vel, onUpdate: pinta, onComplete: () => g.destroy() });
}
