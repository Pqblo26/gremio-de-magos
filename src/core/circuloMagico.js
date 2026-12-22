import { pixelar } from './pantalla.js';
/** Círculo mágico en blanco y grises (se tiñe con el color del hechizo), visto en perspectiva. 96×36 px. */
export function texturaCirculoMagico(scene) {
  const key = 'circulo_magico_px', W = 96, H = 36;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, W, H), ctx = tex.getContext();
  const cx = W / 2 - 0.5, cy = H / 2 - 0.5, k = 0.36;
  const px = (x, y, a) => { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  // Resplandor suave por dentro
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, (y - cy) / k) / 46;
    if (d < 1) px(x, y, 0.1 + 0.16 * d);
  }
  const aro = (r, a) => { const visto = new Set(); for (let i = 0; i < 720; i++) { const t = (i / 360) * Math.PI, x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r * k), c = x * 100 + y; if (!visto.has(c)) { visto.add(c); px(x, y, a); } } };
  const linea = (a, b, r, op) => { const p = (t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r * k], [x0, y0] = p(a), [x1, y1] = p(b), n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, op); };
  aro(46, 1); aro(44, 0.55); aro(35, 0.95); aro(13, 0.9);
  // Estrella de seis puntas y letras entre los dos aros
  for (let i = 0; i < 6; i++) linea((i / 3) * Math.PI + Math.PI / 6, ((i + 2) / 3) * Math.PI + Math.PI / 6, 34, 0.85);
  for (let i = 0; i < 18; i++) {
    const t = (i / 9) * Math.PI, x = Math.round(cx + Math.cos(t) * 39.5), y = Math.round(cy + Math.sin(t) * 39.5 * k);
    px(x, y, 1); px(x + 1, y, 1); if (i % 2) px(x, y - 1, 1); if (i % 3 === 0) px(x + 1, y + 1, 1);
  }
  tex.refresh();
  pixelar(tex);
  return key;
}
