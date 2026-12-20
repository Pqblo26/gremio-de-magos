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
};

/** Media (valoración global) de una carta, de 0 a 99. */
export function media(stats) {
  const s = stats.poder + stats.defensa + stats.control + stats.velocidad / 2 + stats.vida / 3;
  return Math.min(99, Math.round(s / 2.73));
}

/** Clave de textura del sprite de una carta. */
export function spriteKey(id) {
  return `spr_${id}`;
}
