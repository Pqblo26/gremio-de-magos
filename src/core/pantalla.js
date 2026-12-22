// Pantalla completa: el lienzo ocupa toda la ventana a su resolución real y la cámara de cada
// escena encuadra el diseño de 1280×720 en el centro. Lo que sobra a los lados (o arriba y abajo)
// se rellena con el escenario: por eso los fondos y las bandas se dibujan más anchos que 1280.
import { apagarEscenario } from '../interfaz/escenario.js';

export const ANCHO = 1280, ALTO = 720;
/** Medidas de sobra para bandas y velos: cubren cualquier ventana. */
export const SOBRA = { x: -1360, y: -1200, w: 4000, h: 3120 };

// Parte del diseño que se ve (x0, y0, x1, y1), su tamaño y los píxeles reales por unidad (k).
export const vista = { x0: 0, y0: 0, x1: ANCHO, y1: ALTO, w: ANCHO, h: ALTO, k: 1 };
const MAX_ALTO = 1600; // en pantallas 4K o 5K no hace falta dibujar todos los píxeles

function medir() {
  if (typeof window === 'undefined') return { w: ANCHO, h: ALTO, zoom: 1 }; // pruebas de Node, sin navegador
  const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, Math.max(1, MAX_ALTO / vh));
  const w = Math.round(vw * dpr), h = Math.round(vh * dpr), k = Math.min(w / ANCHO, h / ALTO);
  Object.assign(vista, { k, w: w / k, h: h / k, x0: (ANCHO - w / k) / 2, y0: (ALTO - h / k) / 2, x1: (ANCHO + w / k) / 2, y1: (ALTO + h / k) / 2 });
  return { w, h, zoom: 1 / dpr };
}
export const medidas = medir();

function encuadrar(cam, m) {
  cam.setSize(m.w, m.h).setZoom(vista.k).centerOn(ANCHO / 2, ALTO / 2);
}

/** Conecta el juego con la ventana. Llamar justo después de crearlo. */
export function conectarPantalla(game) {
  let m = medidas;
  const nitidez = (o) => { if (o.type === 'Text') o.setResolution(Math.min(4, Math.max(1.5, vista.k * 2))); else o.list?.forEach(nitidez); };
  const ajustar = () => {
    m = medir();
    game.scale.setZoom(m.zoom);
    game.scale.resize(m.w, m.h);
    // Phaser no toca el tamaño en la página cuando el zoom es 1: sin esto el lienzo se queda con el de antes.
    Object.assign(game.canvas.style, { width: `${m.w * m.zoom}px`, height: `${m.h * m.zoom}px` });
    game.scale.refresh();
    for (const s of game.scene.getScenes(true)) { encuadrar(s.cameras.main, m); s.children.list.forEach(nitidez); }
    game.events.emit('vista', vista);
  };
  const preparar = () => { for (const s of game.scene.scenes) s.sys.events.on('start', () => { apagarEscenario(); encuadrar(s.cameras.main, m); }); };
  if (game.scene.scenes.length) preparar(); else game.events.once('ready', preparar);
  let espera = null;
  window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(ajustar, 60); });
}

/** Ejecuta fn ahora y cada vez que cambie el tamaño de la ventana, mientras exista el objeto. */
export function alCambiarVista(objeto, fn) {
  const eventos = objeto.scene.game.events;
  fn(vista);
  eventos.on('vista', fn);
  objeto.once('destroy', () => eventos.off('vista', fn));
}

/** Prepara una textura de pixel art para verse nítida y con píxeles iguales a cualquier escala. */
export function pixelar(textura) {
  if (textura.setSmoothPixelArt) textura.setSmoothPixelArt(true); else textura.setFilter(1);
  return textura;
}
