// Ventana de opciones de sonido: volumen de la música y de los efectos.
import { texto, boton, COL, HEX, panel } from './ui.js';
import { opciones, cambiar, sfx } from './sonido.js';

export function abrirOpcionesSonido(scene) {
  const c = scene.add.container(0, 0).setDepth(100);
  const pintar = () => {
    c.removeAll(true);
    const o = opciones();
    const fondo = scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.72).setInteractive();
    const pnl = panel(scene, 640, 360, 860, 300, COL.panel, COL.oro, 1);
    c.add([fondo, pnl, texto(scene, 640, 250, 'Sonido', 32, HEX.oro).setOrigin(0.5)]);
    const fila = (y, nombre, clave) => {
      c.add(texto(scene, 270, y - 12, nombre, 20));
      c.add(boton(scene, 620, y, 50, 38, '−', () => { cambiar(clave, Math.max(0, Math.round((o[clave] - 0.1) * 10) / 10)); pintar(); }, { size: 22 }));
      c.add(texto(scene, 700, y, `${Math.round(o[clave] * 100)} %`, 20, HEX.oro).setOrigin(0.5));
      c.add(boton(scene, 780, y, 50, 38, '+', () => { cambiar(clave, Math.min(1, Math.round((o[clave] + 0.1) * 10) / 10)); sfx('menu'); pintar(); }, { size: 22 }));
    };
    fila(318, 'Música', 'musica');
    fila(372, 'Efectos', 'efectos');
    c.add(boton(scene, 930, 345, 160, 44, o.mudo ? 'Activar sonido' : 'Silenciar todo', () => { cambiar('mudo', !o.mudo); pintar(); }, { size: 15 }));
    c.add(boton(scene, 640, 454, 200, 44, 'Cerrar', () => c.destroy(), { size: 18, fill: 0x3a3218 }));
  };
  pintar();
  return c;
}
