// Decide qué textura usa cada personaje: tu PNG si existe, o el placeholder.
import { DATA } from './data.js';
import { crearPlaceholder, crearSello } from './placeholders.js';

/** Llamar en preload(): carga los PNG listados en src/data/sprites.json. */
export function cargarSprites(scene) {
  for (const [clave, ruta] of Object.entries(DATA.sprites)) {
    if (clave.startsWith('_')) continue;
    scene.load.image(`png_${clave}`, ruta);
  }
  for (const [clave, ruta] of Object.entries(DATA.ilustraciones)) scene.load.image(`ilu_${clave}`, ruta);
}

/**
 * Ilustración principal de una carta (la propia, la de su base o null si no hay).
 * Quien la use debe tener plan B: el sprite de texturaDe().
 */
export function ilustracionDe(scene, id) {
  const carta = DATA.personajes[id];
  // Las variantes y collabs solo usan su propia ilustración: la de la base lleva otra ropa.
  const deLaBase = carta && (carta.origen || 'obra') === 'obra';
  for (const k of [`ilu_${id}`, deLaBase && `ilu_${carta.base}`]) {
    if (k && scene.textures.exists(k)) return k;
  }
  return null;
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
export function escalaDe(key, escalaPH) { return esPng(key) ? (escalaPH * ALTO_PH) / ALTO_PNG : escalaPH; }
export function escalar(img, escalaPH) { return img.setScale(escalaDe(img.texture.key, escalaPH)); }
