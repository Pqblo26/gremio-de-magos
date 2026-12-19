// Decide qué textura usa cada personaje: tu PNG si existe, o el placeholder.
import { DATA } from './data.js';
import { crearPlaceholder, crearSello } from './placeholders.js';

/** Llamar en preload(): carga los PNG listados en src/data/sprites.json. */
export function cargarSprites(scene) {
  for (const [clave, ruta] of Object.entries(DATA.sprites)) {
    if (clave.startsWith('_')) continue;
    scene.load.image(`png_${clave}`, ruta);
  }
}

/** Clave de textura para una carta (crea el placeholder si hace falta). */
export function texturaDe(scene, id) {
  const carta = DATA.personajes[id];
  if (scene.textures.exists(`png_${id}`)) return `png_${id}`;
  if (carta && scene.textures.exists(`png_${carta.base}`)) return `png_${carta.base}`;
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
