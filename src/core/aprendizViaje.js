import { DATA } from './data.js';
import { subirXp } from './viaje.js';

export function mentorDe(e, id) {
  const aprendiz = e.grupo.find(m => m.id === id);
  if (!aprendiz || e.titulares.includes(id)) return null;
  const rol = DATA.personajes[id].rol;
  return e.grupo.filter(m => e.titulares.includes(m.id) && m.nivel > aprendiz.nivel && DATA.personajes[m.id].rol === rol)
    .sort((a, b) => b.nivel - a.nivel)[0] || null;
}

export function asignarAprendiz(e, id) {
  if (e.fase !== 'grupo' || !mentorDe(e, id)) return false;
  e.aprendiz = id;
  return true;
}

// Reparto de la XP normal de una victoria. Las cartas y los guías van aparte.
export function repartirVictoria(e, xp) {
  const mentor = mentorDe(e, e.aprendiz);
  if (!mentor) return subirXp(e, e.titulares, xp);
  const frases = subirXp(e, e.titulares.filter(id => id !== mentor.id), xp);
  if (xp > 1) frases.push(...subirXp(e, [mentor.id], xp - 1));
  frases.push(`${DATA.personajes[mentor.id].nombre} cede 1 XP a ${DATA.personajes[e.aprendiz].nombre}.`);
  frases.push(...subirXp(e, [e.aprendiz], 1));
  return frases;
}
