// Decide qué textura usa cada personaje: tu PNG si existe, o el placeholder.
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
          texturas.get(clave).setFilter(1);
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
    if (k && scene.textures.exists(k)) { scene.textures.get(k).setFilter(1); return k; }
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

export function figuraCombate(scene,x,y,id,escala) {
  const img = escalar(scene.add.sprite(x,y,texturaDe(scene,id)),escala);
  conectarMovimiento(img,id);
  return img;
}
