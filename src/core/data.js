// Punto único de acceso al contenido del juego (todo en src/data/*.json).
import personajes from '../data/characters.json';
import habilidades from '../data/skills.json';
import escuelas from '../data/schools.json';
import formaciones from '../data/formations.json';
import vinculos from '../data/bonds.json';
import equipos from '../data/teams.json';
import examen from '../data/exam.json';
import liga from '../data/league.json';
import aldea from '../data/village.json';
import sprites from '../data/sprites.json';
import banners from '../data/banners.json';
import ilustraciones from '../data/ilustraciones.json';
import encargos from '../data/encargos.json';
import planes from '../data/planes.json';
import objetivos from '../data/objetivos.json';
import semanal from '../data/semanal.json';
import cartasViaje from '../data/cartasViaje.json';
import pergaminos from '../data/pergaminos.json';
import mentoria from '../data/mentoria.json';
import torre from '../data/torre.json';
import blason from '../data/blason.json';
import obras from '../data/obras.json';
import copa from '../data/copa.json';
import aula from '../data/aula.json';
import ordenes from '../data/ordenes.json';
import busqueda from '../data/busqueda.json';
import progreso from '../data/progreso.json';
import animaciones from '../data/animaciones.json';

const sinNotas = (obj) => Object.fromEntries(Object.entries(obj).filter(([k]) => !k.startsWith('_')));

export const DATA = {
  personajes: sinNotas(personajes),
  habilidades: sinNotas(habilidades),
  escuelas,
  formaciones: sinNotas(formaciones),
  vinculos: vinculos.vinculos,
  equipos,
  examen,
  liga,
  aldea,
  sprites,
  banners,
  ilustraciones: sinNotas(ilustraciones),
  encargos,
  planes,
  objetivos,
  semanal,
  cartasViaje,
  pergaminos,
  mentoria,
  torre,
  blason,
  obras,
  copa,
  aula,
  ordenes,
  busqueda,
  progreso,
  animaciones: sinNotas(animaciones),
};

/** Solo los personajes de la obra salen en carruajes, reclutas y rivales; variantes y collabs, en los banners. */
export const esDeLaObra = (c) => (c.origen || 'obra') === 'obra';

/** Ids de cartas que ya no existen (los originales retirados el 20-12). Una partida que las use se arregla o se descarta. */
export const usaCartasRetiradas = (obj) => {
  if (!obj) return false;
  const txt = JSON.stringify(obj);
  return [...txt.matchAll(/"([a-z_]+)"/g)].some(([, id]) => RETIRADAS.has(id));
};
const RETIRADAS = new Set(['bram', 'gorm', 'ylva', 'brann', 'lise', 'mirelle', 'osric', 'kael', 'sorrel', 'edda', 'hugo', 'varn',
  // Variantes provisionales sustituidas por las de Navidad, Año Nuevo y San Valentín (20-12)
  'frieren_invierno', 'fern_invierno', 'stark_invierno', 'himmel_invierno', 'heiter_verano', 'eisen_verano', 'ubel_verano', 'kanne_verano',
  'aura_brujas', 'macht_brujas', 'serie_brujas', 'methode_brujas']);
export const existeCarta = (id) => !!DATA.personajes[id];

/** Media (valoración global) de una carta, de 0 a 99. */
export function media(stats) {
  const s = stats.poder + stats.defensa + stats.control + stats.velocidad / 2 + stats.vida / 3;
  return Math.min(99, Math.round(s / 2.73));
}

/** Clave de textura del sprite de una carta. */
export function spriteKey(id) {
  return `spr_${id}`;
}
