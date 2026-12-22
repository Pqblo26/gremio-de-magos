// Ventana de opciones de sonido: volumen de la música y de los efectos, de 0 a 100.
import { texto, boton, barraMarco, COL, HEX, panel, marco } from './ui.js';
import { opciones, cambiar, sfx } from './sonido.js';

const X = 330, LARGO = 420;

export function abrirOpcionesSonido(scene) {
  const c = scene.add.container(0, 0).setDepth(100);
  const add = (o) => { c.add(o); return o; };
  const fin = [];
  let campo = null; // casilla en la que se está escribiendo
  add(scene.add.rectangle(640, 360, 4000, 3120, 0x000000, 0.72).setInteractive()).on('pointerdown', () => campo?.cerrar());
  add(panel(scene, 640, 360, 860, 380, COL.panel, COL.oro, 1));
  add(texto(scene, 640, 212, 'Sonido', 34, HEX.oro).setOrigin(0.5));

  const fila = (y, nombre, clave) => {
    const valor = () => Math.round(opciones()[clave] * 100);
    add(texto(scene, X - 40, y - 46, nombre, 20));
    const g = add(scene.add.graphics());
    const caja = add(scene.add.graphics());
    const num = add(texto(scene, 908, y, '', 24, HEX.oro).setOrigin(0.5));
    let escrito = null;
    const pintar = () => {
      const v = valor(), px = X + (LARGO * v) / 100;
      g.clear();
      barraMarco(g, X, y - 7, LARGO, 14, v / 100, COL.mana);
      g.fillStyle(0x2a2042, 1).fillRect(px - 10, y - 18, 20, 36).fillStyle(0xffc93c, 1).fillRect(px - 8, y - 16, 16, 32).fillStyle(0xb9822e, 1).fillRect(px - 8, y + 10, 16, 6).fillRect(px - 2, y - 8, 4, 16);
      caja.clear();
      marco(caja, 862, y - 24, 92, 48, escrito === null ? COL.panel2 : 0xffffff, escrito === null ? COL.borde : COL.oro);
      num.setText(escrito === null ? String(v) : `${escrito}|`).reentintar();
    };
    const poner = (v) => { cambiar(clave, Math.max(0, Math.min(100, Math.round(v))) / 100); pintar(); };
    // Barra: se pulsa o se arrastra
    const zona = add(scene.add.rectangle(X + LARGO / 2, y, LARGO + 28, 44, 0, 0.001).setInteractive({ useHandCursor: true }));
    let arrastrando = false;
    const mover = (p) => { if (arrastrando) poner(((p.worldX - X) / LARGO) * 100); };
    const soltar = () => { if (arrastrando && clave === 'efectos') sfx('ok'); arrastrando = false; };
    zona.on('pointerdown', (p) => { campo?.cerrar(); arrastrando = true; mover(p); });
    scene.input.on('pointermove', mover); scene.input.on('pointerup', soltar);
    fin.push(() => { scene.input.off('pointermove', mover); scene.input.off('pointerup', soltar); });
    // Menos y más: de uno en uno
    for (const [x, s, d] of [[826, '−', -1], [990, '+', 1]]) add(boton(scene, x, y, 44, 44, s, () => { campo?.cerrar(); poner(valor() + d); }, { size: 24, sonido: 'menu' }));
    // Casilla: se pulsa y se escribe el número exacto
    const clic = add(scene.add.rectangle(908, y, 92, 48, 0, 0.001).setInteractive({ useHandCursor: true }));
    const yo = {
      cerrar: () => { const n = escrito; escrito = null; campo = null; if (n) poner(Number(n)); else pintar(); },
      tecla: (k) => {
        if (/^\d$/.test(k)) { const n = escrito + k; escrito = String(Math.min(100, Number(n))); pintar(); }
        else if (k === 'Backspace') { escrito = escrito.slice(0, -1); pintar(); }
        else if (k === 'Enter' || k === 'Tab') yo.cerrar();
        else if (k === 'Escape') { escrito = null; campo = null; pintar(); }
      },
    };
    clic.on('pointerdown', () => { if (campo !== yo) campo?.cerrar(); campo = yo; escrito = ''; pintar(); });
    pintar();
  };
  fila(300, 'Música', 'musica');
  fila(390, 'Efectos', 'efectos');
  add(texto(scene, 640, 436, 'Arrastra la barra o pulsa en el número y escríbelo.', 14, HEX.tenue).setOrigin(0.5));

  const mudo = add(boton(scene, 520, 494, 220, 46, '', () => { cambiar('mudo', !opciones().mudo); rotular(); }, { size: 16 }));
  const rotular = () => mudo.label.setText(opciones().mudo ? 'Activar sonido' : 'Silenciar todo');
  rotular();
  add(boton(scene, 760, 494, 220, 46, 'Cerrar', () => { campo?.cerrar(); c.destroy(); }, { size: 18, fill: 0x3a3218 }));

  const teclas = (e) => { if (campo) { e.preventDefault(); e.stopPropagation(); campo.tecla(e.key); } };
  window.addEventListener('keydown', teclas, true);
  fin.push(() => window.removeEventListener('keydown', teclas, true));
  c.once('destroy', () => fin.forEach((f) => f()));
  return c;
}
