// Ventana de opciones de sonido: volúmenes y música propia por pista.
import { texto, boton, COL, HEX } from './ui.js';
import { opciones, cambiar, PISTAS, NOMBRE_PISTA, tienePropia, tieneArchivo, elegirPropia, quitarPropia, sfx } from './sonido.js';

export function abrirOpcionesSonido(scene) {
  const c = scene.add.container(0, 0).setDepth(100);
  let vuelta = 0;
  const pintar = async () => {
    const mia = ++vuelta;
    // Primero se consulta qué música hay; luego se dibuja todo de golpe (evita filas duplicadas)
    const info = await Promise.all(PISTAS.map((p) => Promise.all([tienePropia(p), tieneArchivo(p)])));
    if (mia !== vuelta || !c.scene) return;
    c.removeAll(true);
    const o = opciones();
    const fondo = scene.add.rectangle(640, 360, 1280, 720, 0x000000, 0.72).setInteractive();
    const panel = scene.add.rectangle(640, 360, 860, 680, COL.panel, 1).setStrokeStyle(3, COL.oro);
    c.add([fondo, panel, texto(scene, 640, 56, 'Sonido', 32, HEX.oro).setOrigin(0.5)]);
    const fila = (y, nombre, clave) => {
      c.add(texto(scene, 270, y - 12, nombre, 20));
      c.add(boton(scene, 620, y, 50, 38, '−', () => { cambiar(clave, Math.max(0, Math.round((o[clave] - 0.1) * 10) / 10)); pintar(); }, { size: 22 }));
      c.add(texto(scene, 700, y, `${Math.round(o[clave] * 100)} %`, 20, HEX.oro).setOrigin(0.5));
      c.add(boton(scene, 780, y, 50, 38, '+', () => { cambiar(clave, Math.min(1, Math.round((o[clave] + 0.1) * 10) / 10)); sfx('menu'); pintar(); }, { size: 22 }));
    };
    fila(108, 'Música', 'musica');
    fila(154, 'Efectos', 'efectos');
    c.add(boton(scene, 930, 131, 160, 44, o.mudo ? 'Activar sonido' : 'Silenciar todo', () => { cambiar('mudo', !o.mudo); pintar(); }, { size: 15 }));
    c.add(texto(scene, 270, 196, 'Tu propia música', 20, HEX.oro));
    c.add(texto(scene, 270, 224, 'Puedes poner la canción que quieras en cada parte del juego. El archivo se guarda solo en este navegador: no se sube a ningún sitio ni lo ve nadie más.', 14, HEX.tenue, { wordWrap: { width: 740 }, lineSpacing: 4 }));
    let y = 290;
    for (const [k, p] of PISTAS.entries()) {
      const [propia, archivo] = info[k];
      const corto = p === 'victoria' || p === 'derrota';
      const estado = propia ? ['Suena tu música', HEX.vida]
        : archivo ? ['Música del juego (archivo)', HEX.oro]
        : corto ? ['Solo el efecto de sonido', HEX.tenue] : ['Música original del juego', HEX.tenue];
      c.add(texto(scene, 270, y - 10, NOMBRE_PISTA[p], 17));
      c.add(texto(scene, 270, y + 11, estado[0], 13, estado[1]));
      c.add(boton(scene, 770, y, 170, 38, 'Cargar archivo…', async () => { const ok = await elegirPropia(p); if (ok) pintar(); }, { size: 14 }));
      c.add(boton(scene, 935, y, 110, 38, 'Quitar', async () => { await quitarPropia(p); pintar(); }, { size: 14 }).setActivo(propia));
      y += 46;
    }
    c.add(boton(scene, 640, 660, 200, 44, 'Cerrar', () => c.destroy(), { size: 18, fill: 0x3a3218 }));
  };
  pintar();
  return c;
}
