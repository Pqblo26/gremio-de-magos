// Luces y formas de los hechizos en pixel art: discos, aros y rayos hechos con cuadros de una rejilla de 2×2.
const P = 2;
const red = (v) => Math.round(v / P) * P;

/** Disco (o elipse si se da ry) sobre un Graphics. */
export function bola(g, x, y, r, color, alpha = 1, ry = r) {
  const n = Math.max(1, Math.round(ry / P)), paso = n > 24 ? 2 : 1;
  g.fillStyle(color, alpha);
  const x0 = red(x), y0 = red(y);
  for (let i = -n; i < n; i += paso) {
    const t = (i + paso / 2) / n, w = Math.round((r * Math.sqrt(Math.max(0, 1 - t * t))) / P) * P;
    if (w > 0) g.fillRect(x0 - w, y0 + i * P, w * 2, P * paso);
  }
  return g;
}

/** Aro de cuadraditos. grosor en píxeles de pantalla. */
export function anillo(g, x, y, r, color, alpha = 1, grosor = 4, ry = r) {
  const n = Math.max(12, Math.ceil((Math.PI * 2 * Math.max(r, ry)) / Math.max(4, grosor)));
  g.fillStyle(color, alpha);
  let ux, uy;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, px = red(x + Math.cos(a) * r - grosor / 2), py = red(y + Math.sin(a) * ry - grosor / 2);
    if (px !== ux || py !== uy) g.fillRect(px, py, grosor, grosor);
    ux = px; uy = py;
  }
  return g;
}

/** Trazo escalonado entre dos puntos, para rayos y estelas. */
export function trazo(g, x0, y0, x1, y1, ancho, color, alpha = 1) {
  const dx = x1 - x0, dy = y1 - y0, largo = Math.hypot(dx, dy), a = Math.max(P, red(ancho));
  if (largo < 1) return g;
  g.fillStyle(color, alpha);
  if (Math.abs(dx) >= Math.abs(dy)) {
    const h = Math.max(P, red((a * largo) / Math.abs(dx))), s = Math.sign(dx), paso = 4;
    for (let k = 0; k <= Math.abs(dx); k += paso) g.fillRect(red(x0 + s * k) - (s < 0 ? paso : 0), red(y0 + (dy * k) / Math.abs(dx) - h / 2), paso, h);
  } else {
    const w = Math.max(P, red((a * largo) / Math.abs(dy))), s = Math.sign(dy), paso = 4;
    for (let k = 0; k <= Math.abs(dy); k += paso) g.fillRect(red(x0 + (dx * k) / Math.abs(dy) - w / 2), red(y0 + s * k) - (s < 0 ? paso : 0), w, paso);
  }
  return g;
}

/** Rayo de tres capas: resplandor, color y núcleo blanco. */
export function rayoPx(g, x0, y0, x1, y1, ancho, color, a = 1) {
  trazo(g, x0, y0, x1, y1, ancho * 2.2, color, 0.3 * a);
  trazo(g, x0, y0, x1, y1, ancho, color, 0.95 * a);
  return trazo(g, x0, y0, x1, y1, ancho * 0.4, 0xffffff, a);
}

// Las mismas formas como objetos sueltos, para animarlas con tweens
export const discoPx = (s, x, y, r, color, alpha = 1, ry = r) => bola(s.add.graphics({ x, y }), 0, 0, r, color, alpha, ry);
export const aroPx = (s, x, y, r, color, alpha = 1, grosor = 4, ry = r) => anillo(s.add.graphics({ x, y }), 0, 0, r, color, alpha, grosor, ry);
/** Orbe con halo y brillo, para proyectiles. */
export function orbePx(s, x, y, r, color) {
  const g = s.add.graphics({ x, y });
  bola(g, 0, 0, r * 2, color, 0.22); bola(g, 0, 0, r * 1.25, color, 1); bola(g, 0, 0, r * 0.7, 0xffffff, 0.95);
  return g;
}
