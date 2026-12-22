// Decide qué textura usa cada personaje: tu PNG si existe, o el placeholder.
import { pixelar } from './pantalla.js';
import { DATA } from './data.js';
import { conectarMovimiento } from './movimiento.js';
import { crearPlaceholder, crearSello } from './placeholders.js';

/** Llamar en preload(): carga los PNG listados en src/data/sprites.json. */
export function cargarSprites(scene) {
  for (const [clave, ruta] of Object.entries(DATA.sprites)) {
    if (clave.startsWith('_')) continue;
    scene.load.image(`png_${clave}`, ruta);
  }
}

// Las ilustraciones de hasta 512 px se cargan al mostrarlas. El sprite sigue
// visible mientras llega el PNG o si el jugador está sin conexión.
const cacheArte = new WeakMap();
const LIMITE_ARTE = 12;

function podar(texturas, cache) {
  for (const [clave, entrada] of cache) {
    if (cache.size <= LIMITE_ARTE) break;
    if (entrada.usos || entrada.cargando) continue;
    cache.delete(clave);
    if (texturas.exists(clave)) texturas.remove(clave);
  }
}

export function ilustrar(img, id, ancho, alto, lista) {
  const carta = DATA.personajes[id];
  const base = (carta.origen || 'obra') === 'obra' ? carta.base : null;
  const arte = DATA.ilustraciones[id] ? id : base;
  const ruta = arte && DATA.ilustraciones[arte];
  if (!ruta) return;
  const texturas = img.scene.textures;
  const clave = 'ilu_' + arte;
  if (!cacheArte.has(texturas)) cacheArte.set(texturas, new Map());
  const cache = cacheArte.get(texturas);
  let entrada = cache.get(clave);
  if (!entrada) {
    entrada = { usos: 0, cargando: true };
    const imagen = new Image();
    entrada.listo = new Promise(resolve => {
      imagen.onload = () => {
        entrada.cargando = false;
        if (!entrada.usos) {
          cache.delete(clave);
          return resolve(false);
        }
        try {
          if (!texturas.exists(clave)) texturas.addImage(clave, imagen);
          pixelar(texturas.get(clave));
          resolve(true);
        } catch {
          cache.delete(clave);
          resolve(false);
        }
      };
      imagen.onerror = () => {
        entrada.cargando = false;
        cache.delete(clave);
        resolve(false);
      };
      imagen.src = new URL(ruta, document.baseURI).href;
    });
  }
  cache.delete(clave);
  cache.set(clave, entrada);
  entrada.usos++;
  podar(texturas, cache);
  img.once('destroy', () => {
    entrada.usos--;
    podar(texturas, cache);
  });
  entrada.listo.then(ok => {
    if (!ok || !img.scene || !img.active) return;
    img.setTexture(clave);
    img.setScale(Math.min(3, alto / img.height, ancho / img.width));
    if (img.input?.hitArea && !img.input.customHitArea) img.input.hitArea.setSize(img.width, img.height);
    lista?.(img);
  });
}

/** Clave de textura para una carta (crea el placeholder si hace falta). */
export function texturaDe(scene, id) {
  const carta = DATA.personajes[id];
  for (const k of [`png_${id}`, carta && `png_${carta.base}`]) {
    if (k && scene.textures.exists(k)) { pixelar(scene.textures.get(k)); return k; }
  }
  const key = `ph_${id}`;
  if (!scene.textures.exists(key)) crearPlaceholder(scene, key, carta?.aspecto);
  return key;
}

export function texturaSello(scene, lado) {
  const key = `sello_${lado}`;
  if (scene.textures.exists(`png_${key}`)) return `png_${key}`;
  if (!scene.textures.exists(key)) crearSello(scene, key, lado === 'L' ? '#6f9cff' : '#ee6b6b');
  return key;
}

// Los placeholders miden 14 px de alto y los PNG de PixelLab 64 (el personaje ocupa unos 60).
// escalar() aplica la escala pensada para el placeholder y la corrige si la textura es un PNG.
export const ALTO_PH = 14;
export const ALTO_PNG = 60;
export function esPng(key) { return typeof key === 'string' && key.startsWith('png_'); }
// Los PNG se dejan en medios pasos (1, 1,5, 2, 2,5, 3…) para que sus píxeles no salgan desiguales.
export function escalaDe(key, escalaPH) {
  if (!esPng(key)) return escalaPH;
  const s = (escalaPH * ALTO_PH) / ALTO_PNG;
  return s < 0.9 ? s : Math.max(1, Math.round((s - 0.05) * 2) / 2);
}
export function escalar(img, escalaPH) { return img.setScale(escalaDe(img.texture.key, escalaPH)); }

// Dónde está la cabeza de cada sprite: centro, línea del pelo y alto del cuerpo, en píxeles del dibujo.
const caras = new Map();
export function caraDe(scene, key) {
  if (caras.has(key)) return caras.get(key);
  const fuente = scene.textures.get(key).getSourceImage(), W = fuente.width, H = fuente.height;
  const lienzo = document.createElement('canvas');
  lienzo.width = W; lienzo.height = H;
  const c = lienzo.getContext('2d', { willReadFrequently: true });
  c.drawImage(fuente, 0, 0);
  const d = c.getImageData(0, 0, W, H).data, lleno = (x, y) => d[(y * W + x) * 4 + 3] > 40;
  let y0 = 0, y1 = H - 1;
  const cuenta = (y) => { let n = 0; for (let x = 0; x < W; x++) if (lleno(x, y)) n++; return n; };
  while (y0 < H - 1 && !cuenta(y0)) y0++;
  while (y1 > y0 && !cuenta(y1)) y1--;
  // El pelo empieza en la primera fila con un tramo seguido ancho: así no cuentan bastones ni hachas
  const tramo = (y) => { let mejor = [0, 0], n = 0; for (let x = 0; x <= W; x++) { if (x < W && lleno(x, y)) n++; else { if (n > mejor[0]) mejor = [n, x - n / 2]; n = 0; } } return mejor; };
  const alto = y1 - y0 + 1, minimo = Math.max(5, Math.round(alto * 0.2));
  let pelo = y0;
  while (pelo < y0 + alto * 0.4 && tramo(pelo)[0] < minimo) pelo++;
  const centros = [];
  for (let y = pelo; y < pelo + alto * 0.32; y++) { const [n, x] = tramo(Math.round(y)); if (n) centros.push(x); }
  centros.sort((a, b) => a - b);
  const cara = { x: centros[centros.length >> 1] ?? W / 2, y: pelo, alto, W, H };
  caras.set(key, cara);
  return cara;
}

/**
 * Retrato de cerca (cabeza y hombros) que llena un hueco de ancho × alto centrado en (x, y).
 * plano: cuánto cuerpo entra (0,5 = primer plano; 0,8 = hasta la cintura).
 */
export function busto(scene, x, y, id, ancho, alto, plano = 0.56) {
  return ponerBusto(scene.add.image(x, y, '__DEFAULT'), id, ancho, alto, plano);
}
export function ponerBusto(img, id, ancho, alto, plano = 0.56) {
  const key = texturaDe(img.scene, id), c = caraDe(img.scene, key);
  const lado = c.alto * plano, s = Math.max(ancho, alto) / lado, w = Math.min(c.W, ancho / s), h = Math.min(c.H, alto / s);
  const x0 = Math.max(0, Math.min(c.W - w, c.x - w / 2)), y0 = Math.max(0, Math.min(c.H - h, c.y - h * 0.07));
  img.setTexture(key).setCrop(x0, y0, w, h).setOrigin((x0 + w / 2) / c.W, (y0 + h / 2) / c.H).setScale(s);
  img.recorte = [x0, y0, w, h, c.W];
  return img;
}
/** Voltea un retrato sin que se mueva de su hueco. */
export function voltearBusto(img) {
  const [x0, , w, , W] = img.recorte;
  return img.setFlipX(true).setOrigin((W - x0 - w / 2) / W, img.originY);
}

export function figuraCombate(scene,x,y,id,escala) {
  const img = escalar(scene.add.sprite(x,y,texturaDe(scene,id)),escala);
  conectarMovimiento(img,id);
  return img;
}
