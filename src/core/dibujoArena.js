// Escenarios de combate en pixel art de verdad: se pintan píxel a píxel en un lienzo pequeño
// (320 × 130 para la arena) y se amplían ×4 con filtro NEAREST, así que todo queda en la misma rejilla.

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

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
function mezcla(a, b, t) {
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return (r << 16) | (g << 8) | bl;
}

/** Pequeño pintor sobre un contexto 2D, en coordenadas de píxel. */
function pintor(ctx) {
  const p = {
    r(x, y, w, h, c) { ctx.fillStyle = hex(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return p; },
    px(x, y, c) { return p.r(x, y, 1, 1, c); },
    // Degradado vertical por bandas con tramado (dithering) en las juntas
    degradado(x, y, w, h, colores) {
      const n = colores.length - 1;
      for (let j = 0; j < h; j++) {
        const t = (j / Math.max(1, h - 1)) * n;
        const i = Math.min(n - 1, Math.floor(t)), f = t - i;
        for (let k = 0; k < w; k++) {
          const usar = f > 0.5 ? ((k + j) % 2 === 0 || f > 0.8 ? colores[i + 1] : colores[i]) : (f > 0.25 && (k + j) % 2 === 0 ? colores[i + 1] : colores[i]);
          p.px(x + k, y + j, usar);
        }
      }
      return p;
    },
    elipse(cx, cy, rx, ry, c, pasos = 160) {
      const vistos = new Set();
      for (let i = 0; i < pasos; i++) {
        const a = (i / pasos) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
        const k = `${x},${y}`;
        if (!vistos.has(k)) { vistos.add(k); p.px(x, y, c); }
      }
      return p;
    },
  };
  return p;
}

const PUBLICO = [0x8a3c3c, 0x3c5a8a, 0x6a8a3c, 0x8a7a3c, 0x6a3c8a, 0x3c8a7a, 0xa0a0b0, 0x5a4a3a, 0xc08a5a];
const PIELES = [0xf0c8a0, 0xd8a878, 0xa87850, 0xf8dcc0];

/**
 * Crea (una vez) la textura de la arena de la liga y devuelve su clave.
 * colores: { L: 0x..., R: 0x... } para los estandartes de cada gremio.
 */
export function texturaArena(scene, { L = 0x4d6fd0, R = 0xc0504f, semilla = 7 } = {}) {
  const key = `arena_${L}_${R}_${semilla}`;
  if (scene.textures.exists(key)) return key;
  const W = 320, H = 130;
  const tex = scene.textures.createCanvas(key, W, H);
  const ctx = tex.getContext();
  const p = pintor(ctx);
  const rnd = rng(semilla);

  // --- Cielo de atardecer con estrellas y luna ---
  p.degradado(0, 0, W, 30, [0x16142e, 0x241f44, 0x3a2b52, 0x5a3a58]);
  for (let i = 0; i < 40; i++) p.px(Math.floor(rnd() * W), Math.floor(rnd() * 18), rnd() < 0.3 ? 0xfff4d0 : 0x8a86b0);
  p.r(268, 5, 6, 6, 0xf4ecd0).r(267, 6, 8, 4, 0xf4ecd0).r(270, 6, 2, 2, 0xd8d0b8).px(272, 9, 0xd8d0b8);
  // Nubes alargadas
  for (const [x, y, w] of [[30, 14, 34], [120, 10, 26], [200, 18, 40]]) {
    p.r(x, y, w, 2, 0x4a3a5e).r(x + 4, y - 1, w - 10, 1, 0x5a4868).r(x + 6, y + 2, w - 8, 1, 0x3a2e50);
  }

  // --- Gradas con público ---
  p.r(0, 24, W, 18, 0x1e1a2a);
  for (let fila = 0; fila < 3; fila++) {
    const y = 26 + fila * 5;
    p.r(0, y + 4, W, 1, 0x2c2539);
    for (let x = 1 + (fila % 2) * 2; x < W - 2; x += 4) {
      if (rnd() < 0.12) continue; // asiento vacío
      const cuerpo = rnd() < 0.18 ? (x < W / 2 ? L : R) : PUBLICO[Math.floor(rnd() * PUBLICO.length)];
      const sube = rnd() < 0.15 ? 1 : 0; // alguno se levanta
      p.r(x, y + 2 - sube, 3, 2, mezcla(cuerpo, 0x1e1a2a, 0.35 - fila * 0.1));
      p.r(x + 1, y + 1 - sube, 1, 1, mezcla(PIELES[Math.floor(rnd() * PIELES.length)], 0x1e1a2a, 0.3 - fila * 0.1));
      if (sube && rnd() < 0.5) p.px(x + (rnd() < 0.5 ? 0 : 2), y - sube, mezcla(PIELES[0], 0x1e1a2a, 0.3)); // brazo en alto
    }
  }
  // Palcos con toldos de cada gremio
  for (const [x, c] of [[70, L], [228, R]]) {
    p.r(x, 22, 22, 3, c).r(x, 25, 22, 1, mezcla(c, 0x000000, 0.4));
    for (let k = 0; k < 22; k += 4) p.r(x + k, 22, 2, 3, mezcla(c, 0xffffff, 0.35));
  }

  // --- Muro de sillares ---
  const MY = 41, MH = 17;
  p.r(0, MY, W, MH, 0x4a4356);
  for (let fy = 0; fy < 3; fy++) {
    const off = fy % 2 ? 10 : 0;
    for (let fx = -off; fx < W; fx += 20) {
      const tono = [0x564e63, 0x50485c, 0x5a5268][Math.floor(rnd() * 3)];
      p.r(fx + 1, MY + 1 + fy * 5, 18, 4, tono);
      p.r(fx + 1, MY + 1 + fy * 5, 18, 1, mezcla(tono, 0xffffff, 0.12)); // brillo superior
      if (rnd() < 0.2) p.r(fx + 4 + Math.floor(rnd() * 10), MY + 2 + fy * 5, 2, 1, 0x3e3748); // grieta
    }
  }
  p.r(0, MY, W, 1, 0x6a6278); // remate
  p.r(0, MY + MH - 1, W, 2, 0x2c2735); // sombra al pie
  // Hiedra que cuelga
  for (const x of [12, 106, 196, 300]) {
    for (let k = 0; k < 6 + Math.floor(rnd() * 6); k++) p.px(x + Math.floor(rnd() * 5) - 2, MY + k, rnd() < 0.5 ? 0x3a6a3a : 0x4a7a40);
  }

  // Estandartes
  for (const [x, c] of [[34, L], [82, L], [232, R], [280, R]]) {
    p.r(x - 7, MY - 1, 14, 1, 0x2a2430);
    p.r(x - 5, MY, 10, 14, c);
    p.r(x - 5, MY, 1, 14, mezcla(c, 0xffffff, 0.25)).r(x + 4, MY, 1, 14, mezcla(c, 0x000000, 0.3));
    p.r(x - 5, MY + 2, 10, 1, 0xe8bd5e);
    p.r(x - 4, MY + 14, 8, 1, c).r(x - 3, MY + 15, 6, 1, c).r(x - 2, MY + 16, 4, 1, c).r(x - 1, MY + 17, 2, 1, c);
    p.r(x - 1, MY + 5, 2, 4, 0xe8bd5e).r(x - 2, MY + 6, 4, 2, 0xe8bd5e); // emblema
  }

  // Puerta central con rastrillo
  const GX = 150;
  p.r(GX - 1, MY - 4, 22, MH + 4, 0x3a3346);
  p.r(GX + 2, MY - 6, 16, 2, 0x3a3346).r(GX + 5, MY - 7, 10, 1, 0x3a3346);
  p.r(GX + 1, MY - 3, 18, MH + 3, 0x14111a);
  p.r(GX + 3, MY - 5, 14, 2, 0x14111a).r(GX + 6, MY - 6, 8, 1, 0x14111a);
  for (let k = GX + 3; k < GX + 19; k += 3) p.r(k, MY - 4, 1, MH + 2, 0x2e2838);
  for (let k = MY - 1; k < MY + MH; k += 3) p.r(GX + 1, k, 18, 1, 0x2e2838);
  p.r(GX + 8, MY - 9, 4, 3, 0xe8bd5e).px(GX + 9, MY - 8, 0x8a6a2a); // escudo de la Asociación

  // Antorchas (la llama va aparte y se anima); halo pintado en el muro
  for (const x of ARENA_ANTORCHAS) {
    for (let r = 7; r > 0; r -= 2) {
      for (let a = 0; a < 40; a++) {
        const ang = (a / 40) * Math.PI * 2;
        const xx = Math.round(x + Math.cos(ang) * r), yy = Math.round(MY + 3 + Math.sin(ang) * r * 0.8);
        if (yy >= MY && yy < MY + MH && (xx + yy) % 2 === 0) p.px(xx, yy, mezcla(0x5a5268, 0xffa040, 0.15 + (7 - r) * 0.04));
      }
    }
    p.r(x - 1, MY + 4, 2, 6, 0x2a2018).r(x - 2, MY + 4, 4, 1, 0x4a3a2a);
  }

  // --- Suelo de arena ---
  const SY = MY + MH + 1;
  p.degradado(0, SY, W, H - SY, [0x62554e, 0x75665a, 0x857462, 0x8e7c67]);
  // Sombra del muro y huellas de rastrillo en perspectiva
  for (let k = 0; k < W; k++) if (k % 2 === 0) p.px(k, SY, 0x4e443f);
  for (let i = 0; i < 7; i++) {
    const y = SY + 4 + Math.round(i * i * 1.3);
    if (y >= H) break;
    for (let k = (i % 2) * 3; k < W; k += 6) p.r(k, y, 3, 1, mezcla(0x75665a, 0x5c4f49, 0.5 + i * 0.03));
  }
  // Grano de la arena
  for (let i = 0; i < 550; i++) {
    const x = Math.floor(rnd() * W), y = SY + 2 + Math.floor(rnd() * (H - SY - 2));
    p.px(x, y, rnd() < 0.5 ? mezcla(0x857462, 0x5c4f49, 0.4) : mezcla(0x857462, 0xb8a488, 0.4));
  }
  // Mitades de cada gremio: un tinte suave y una línea de cal
  for (let y = SY + 2; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if ((x + y) % 4 !== 0) continue;
      if (x < 40) p.px(x, y, mezcla(0x75665a, L, 0.16));
      else if (x > W - 41) p.px(x, y, mezcla(0x75665a, R, 0.16));
    }
  }
  for (let y = SY + 3; y < H; y += 2) p.px(160, y, 0xb8ab94);
  // Círculo rúnico en el centro
  const CY = 97;
  p.elipse(160, CY, 38, 11, 0xa88a4a).elipse(160, CY, 39, 11, 0x9a7e46).elipse(160, CY, 31, 8, 0xb8985a);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.round(160 + Math.cos(a) * 35), y = Math.round(CY + Math.sin(a) * 9.5);
    p.r(x - 1, y, 2, 1, 0xd8b870);
  }
  p.r(158, CY - 1, 4, 2, 0xd8b870).px(160, CY - 2, 0xd8b870).px(160, CY + 1, 0xd8b870);
  // Piedras, matojos y flores
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(rnd() * W), y = SY + 3 + Math.floor(rnd() * (H - SY - 4));
    const t = rnd();
    if (t < 0.45) { p.r(x, y, 2, 1, 0x5a4c46).px(x, y - 1, 0x9a8a75); }
    else if (t < 0.8) { p.px(x, y, 0x4a7a40).px(x - 1, y - 1, 0x5a8a48).px(x + 1, y - 1, 0x5a8a48); }
    else { p.px(x, y, 0x4a7a40).px(x, y - 1, [0xf2a6c8, 0xf4e07a, 0xa8c8f8][Math.floor(rnd() * 3)]); }
  }
  // Rocas grandes en las esquinas
  for (const [x, y] of [[4, 120], [300, 118], [22, 68], [296, 70]]) {
    p.r(x, y, 10, 5, 0x4e4650).r(x + 1, y - 2, 7, 2, 0x5e5662).r(x + 2, y - 2, 3, 1, 0x7a7280).r(x, y + 5, 11, 1, 0x3a3240);
  }

  tex.refresh();
  tex.setFilter(1);
  return key;
}

/** Posiciones (en píxeles de la arena, ×4 en pantalla) de las antorchas del muro. */
export const ARENA_ANTORCHAS = [6, 140, 180, 314];

/** Dos fotogramas de llama de 5×7 px para animar las antorchas. */
export function texturasLlama(scene) {
  const claves = ['llama_px0', 'llama_px1'];
  if (scene.textures.exists(claves[0])) return claves;
  const formas = [
    ['..y..', '.yoy.', '.yoy.', 'yoroy', 'yorry', '.orro', '..r..'],
    ['.y...', '..y..', '.yoy.', 'yoroy', 'yorry', 'oorro', '..r..'],
  ];
  const COL = { y: 0xfff0a0, o: 0xffb040, r: 0xe0602a };
  formas.forEach((f, i) => {
    const tex = scene.textures.createCanvas(claves[i], 5, 7);
    const p = pintor(tex.getContext());
    f.forEach((fila, y) => [...fila].forEach((ch, x) => { if (COL[ch]) p.px(x, y, COL[ch]); }));
    tex.refresh();
    tex.setFilter(1);
  });
  return claves;
}

/**
 * Claro del bosque visto desde arriba para el Examen de magos (tiempo real).
 * Lienzo 320×180 (toda la pantalla ×4). El campo jugable es CAMPO/4.
 */
export function texturaClaro(scene, campo, semilla = 11) {
  const key = `claro_${semilla}`;
  if (scene.textures.exists(key)) return key;
  const W = 320, H = 180;
  const tex = scene.textures.createCanvas(key, W, H);
  const p = pintor(tex.getContext());
  const rnd = rng(semilla);
  const x0 = campo.x / 4, y0 = campo.y / 4, w = campo.w / 4, h = campo.h / 4;
  const cx = x0 + w / 2, cy = y0 + h / 2;
  // Dentro del campo: rectángulo de esquinas redondeadas (radio 12 px)
  const dentro = (x, y, m = 0) => {
    const r = 12 + m;
    if (x < x0 - m || x >= x0 + w + m || y < y0 - m || y >= y0 + h + m) return false;
    const dx = Math.max(x0 - m + r - x, 0, x - (x0 + w + m - r)), dy = Math.max(y0 - m + r - y, 0, y - (y0 + h + m - r));
    return dx * dx + dy * dy <= r * r;
  };

  // Suelo del bosque (oscuro)
  p.r(0, 0, W, H, 0x1a2a1e);
  for (let i = 0; i < 700; i++) p.px(Math.floor(rnd() * W), Math.floor(rnd() * H), rnd() < 0.5 ? 0x22362a : 0x15221a);

  // Hierba del claro con tramado y matices
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!dentro(x, y)) continue;
      const borde = !dentro(x, y, -3);
      const n = Math.sin(x * 0.11 + y * 0.07) + Math.sin(x * 0.05 - y * 0.13);
      let c = n > 0.8 ? 0x5e8a46 : n > -0.6 ? 0x55803f : 0x4c7438;
      if ((x + y) % 2 === 0 && Math.abs(n - 0.8) < 0.15) c = 0x5e8a46;
      if (borde) c = mezcla(c, 0x2e4a2a, 0.5);
      p.px(x, y, c);
    }
  }
  // Briznas y flores
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    if (!dentro(x, y, -4)) continue;
    const t = rnd();
    if (t < 0.7) p.px(x, y, rnd() < 0.5 ? 0x6e9a52 : 0x426a34);
    else if (t < 0.85) p.px(x, y, 0x6e9a52).px(x, y - 1, 0x86b062);
    else p.px(x, y, [0xf2a6c8, 0xf4e07a, 0xffffff, 0xa8c8f8][Math.floor(rnd() * 4)]);
  }
  // Camino de tierra de un lado a otro, con piedras
  for (let x = x0; x < x0 + w; x++) {
    const yy = Math.round(cy + Math.sin((x - x0) * 0.045) * 6);
    for (let k = -3; k <= 3; k++) {
      if (!dentro(x, yy + k, -2)) continue;
      if (Math.abs(k) === 3 && (x + k) % 2) continue;
      p.px(x, yy + k, Math.abs(k) >= 2 ? 0x7a6a48 : 0x8a7852);
    }
    if (rnd() < 0.08) p.px(x, yy + Math.floor(rnd() * 5) - 2, 0x9a9080);
  }
  // Círculo rúnico del examen
  for (const [r, c] of [[28, 0xc8a85a], [27, 0xa88a4a], [22, 0xc8a85a]]) p.elipse(cx, cy, r, r, c, 220);
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2, a2 = ((i + 2) / 6) * Math.PI * 2;
    for (let t = 0; t <= 1; t += 0.02) {
      p.px(Math.round(cx + Math.cos(a1) * 22 * (1 - t) + Math.cos(a2) * 22 * t), Math.round(cy + Math.sin(a1) * 22 * (1 - t) + Math.sin(a2) * 22 * t), 0xb8985a);
    }
  }
  // Círculos de los sellos (azul y rojo)
  for (const [sx, c] of [[x0 + 11.5, 0x6f9cff], [x0 + w - 11.5, 0xee6b6b]]) {
    for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) {
      if (x * x + y * y <= 17 * 17 && (x + y) % 2 === 0) p.px(Math.round(sx + x), Math.round(cy + y), mezcla(0x55803f, c, 0.25));
    }
    p.elipse(sx, cy, 17.5, 17.5, c, 200).elipse(sx, cy, 14, 14, mezcla(c, 0x55803f, 0.4), 160);
  }
  // Árboles alrededor (copas vistas desde arriba, con sombra y brillo)
  const arbol = (x, y, r) => {
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
      const d = xx * xx + yy * yy;
      if (d > r * r) continue;
      let c = 0x2e5a32;
      if ((xx - r * 0.35) ** 2 + (yy + r * 0.35) ** 2 < (r * 0.55) ** 2) c = 0x3e7040;
      if ((xx - r * 0.45) ** 2 + (yy + r * 0.45) ** 2 < (r * 0.25) ** 2) c = 0x5a8a4e;
      if (d > (r - 1) * (r - 1) && xx + yy > 0) c = 0x1e3a24;
      p.px(Math.round(x + xx), Math.round(y + yy), c);
    }
  };
  const copas = [];
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    if (dentro(x, y, 8)) continue;
    copas.push([x, y, 5 + Math.floor(rnd() * 6)]);
  }
  copas.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r] of copas) { p.r(x - r + 2, y + r - 1, r * 2 - 2, 2, 0x111c14); arbol(x, y, r); }
  // Arbustos en el borde del claro
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * (w / 2 + 2)), y = Math.round(cy + Math.sin(a) * (h / 2 + 2));
    if (dentro(x, y, -1)) continue;
    arbol(Math.max(2, Math.min(W - 3, x)), Math.max(2, Math.min(H - 3, y)), 3);
  }
  tex.refresh();
  tex.setFilter(1);
  return key;
}

/** Portada: noche estrellada, montañas, un castillo lejano y un prado de flores azules. 320×180 ×4. */
export function texturaPortada(scene, semilla = 3) {
  const key = `portada_${semilla}`;
  if (scene.textures.exists(key)) return key;
  const W = 320, H = 180;
  const tex = scene.textures.createCanvas(key, W, H);
  const p = pintor(tex.getContext());
  const rnd = rng(semilla);
  p.degradado(0, 0, W, 130, [0x0c0e24, 0x141a38, 0x1e2650, 0x2b3870, 0x3a4680]);
  // Estrellas (algunas en cruz)
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * 110);
    const c = rnd() < 0.2 ? 0xfff4d0 : rnd() < 0.5 ? 0xb8c0e8 : 0x6a74a8;
    p.px(x, y, c);
    if (rnd() < 0.05) p.px(x - 1, y, 0x6a74a8).px(x + 1, y, 0x6a74a8).px(x, y - 1, 0x6a74a8).px(x, y + 1, 0x6a74a8);
  }
  // Aurora suave
  for (let x = 0; x < W; x++) {
    const y = 34 + Math.round(Math.sin(x * 0.03) * 8 + Math.sin(x * 0.011) * 6);
    for (let k = 0; k < 10; k++) if ((x + k) % 2 === 0 || k < 3) p.px(x, y + k, mezcla(0x1e2650, k < 3 ? 0x5ad0a0 : 0x3a8a8a, 0.35 - k * 0.03));
  }
  // Luna
  for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (x * x + y * y <= 49) p.px(262 + x, 26 + y, (x + 2) ** 2 + (y + 1) ** 2 < 6 ? 0xd8d0b8 : 0xf4ecd0);
  // Montañas en tres capas
  // Ondas triangulares superpuestas: picos con punta, no jorobas
  const tri = (v) => { const f = v - Math.floor(v); return 1 - Math.abs(f * 2 - 1); };
  const capa = (base, amp, frec, fase, col, nieve) => {
    for (let x = 0; x < W; x++) {
      const v = 0.6 * tri(x * frec + fase) + 0.28 * tri(x * frec * 2.3 + fase * 1.7) + 0.12 * tri(x * frec * 5.1 + fase);
      const y = Math.round(base - v * amp);
      p.r(x, y, 1, H - y, col);
      if (nieve && v > 0.72) p.r(x, y, 1, Math.round((v - 0.72) * 14) + 1, nieve);
      else if (nieve) p.px(x, y, mezcla(col, nieve, 0.35));
    }
  };
  capa(124, 58, 0.008, 0.3, 0x232a50, 0x8a94c0);
  capa(134, 34, 0.014, 1.7, 0x1c2244, null);
  // Castillo lejano en una colina
  const CX = 82, CY = 118;
  p.r(CX - 14, CY - 10, 28, 12, 0x161a34);
  for (const [tx, th] of [[-14, 18], [-4, 26], [8, 20], [13, 14]]) p.r(CX + tx, CY - th, 5, th, 0x161a34).r(CX + tx + 1, CY - th - 3, 3, 3, 0x161a34).px(CX + tx + 2, CY - th - 4, 0x161a34);
  for (let i = 0; i < 9; i++) p.px(CX - 12 + Math.floor(rnd() * 26), CY - 3 - Math.floor(rnd() * 16), 0xf4c870); // ventanas
  capa(144, 16, 0.02, 2.9, 0x151a36, null);
  // Prado de colinas
  for (let x = 0; x < W; x++) {
    const y = Math.round(140 + Math.sin(x * 0.025 + 0.5) * 5);
    p.r(x, y, 1, H - y, 0x1f3a32);
    p.px(x, y, 0x2e5040);
  }
  // Flores azules que brillan (como en el campo de flores de la portada)
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(rnd() * W), y = 144 + Math.floor(rnd() * 36);
    const cerca = (y - 144) / 36;
    p.px(x, y, 0x2a4a3a);
    if (rnd() < 0.55) {
      p.px(x, y - 1, cerca > 0.5 ? 0x8ac8ff : 0x5a8ad0);
      if (cerca > 0.6 && rnd() < 0.5) p.px(x - 1, y - 1, 0x5a8ad0).px(x + 1, y - 1, 0x5a8ad0).px(x, y - 2, 0xc8e8ff);
    }
  }
  tex.refresh();
  tex.setFilter(1);
  return key;
}

/** Fondo de los menús: sala del gremio en penumbra (muro de piedra, vigas y suelo de madera). 320×180 ×4. */
export function texturaSala(scene, semilla = 5) {
  const key = `sala_${semilla}`;
  if (scene.textures.exists(key)) return key;
  const W = 320, H = 180;
  const tex = scene.textures.createCanvas(key, W, H);
  const p = pintor(tex.getContext());
  const rnd = rng(semilla);
  // Muro de piedra oscuro
  p.r(0, 0, W, 140, 0x1a1e34);
  for (let fy = 0; fy < 14; fy++) {
    const off = fy % 2 ? 8 : 0;
    for (let fx = -off; fx < W; fx += 16) {
      const c = [0x1e2340, 0x20253f, 0x1c2039][Math.floor(rnd() * 3)];
      p.r(fx + 1, fy * 10 + 1, 14, 8, c).r(fx + 1, fy * 10 + 1, 14, 1, mezcla(c, 0xffffff, 0.06));
    }
  }
  // Vigas de madera
  for (const x of [0, 104, 212, 316]) p.r(x, 0, 6, 140, 0x2a2018).r(x + 1, 0, 1, 140, 0x3a2c20);
  p.r(0, 0, W, 6, 0x2a2018).r(0, 6, W, 1, 0x1a140e);
  // Ventanas con luz de luna
  for (const x of [50, 260]) {
    p.r(x - 9, 30, 18, 30, 0x2a2018).r(x - 7, 32, 14, 26, 0x24305a);
    p.r(x - 7, 32, 14, 3, 0x2a2018).r(x - 1, 32, 2, 26, 0x2a2018).r(x - 7, 44, 14, 2, 0x2a2018);
    for (let k = 0; k < 5; k++) p.px(x - 5 + Math.floor(rnd() * 10), 36 + Math.floor(rnd() * 18), 0x8a96c8);
    for (let y = 60; y < 140; y++) for (let k = 0; k < 14 + (y - 60) * 0.3; k++) if ((k + y) % 3 === 0) p.px(Math.round(x - 7 - (y - 60) * 0.15 + k), y, 0x222a48);
  }
  // Suelo de tablones
  p.r(0, 140, W, 40, 0x2a2018);
  for (let fy = 0; fy < 5; fy++) {
    const off = (fy * 37) % 60;
    p.r(0, 140 + fy * 8, W, 1, 0x1a140e);
    for (let fx = -off; fx < W; fx += 60) p.r(fx, 140 + fy * 8, 1, 8, 0x1a140e);
    for (let i = 0; i < 30; i++) p.px(Math.floor(rnd() * W), 142 + fy * 8 + Math.floor(rnd() * 5), 0x32261c);
  }
  tex.refresh();
  tex.setFilter(1);
  return key;
}
