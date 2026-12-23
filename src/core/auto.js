// Lo que hace cada personaje cuando juega solo (Auto, simulaciones y jornadas rápidas).
// Se guarda por personaje y vale en todos los modos por turnos: { id: { papel, objetivo, firma } }.
import { DATA } from './data.js';

const CLAVE = 'gremio_auto';
export const PAPELES = [
  { id: 'libre', nombre: 'A su aire', icono: 'entreno', ayuda: 'Ataca, cura o protege según lo vea.' },
  { id: 'ataca', nombre: 'Solo ataca', icono: 'espadas', ayuda: 'Ni cura ni protege: siempre a pegar.' },
  { id: 'cuida', nombre: 'Primero cura', icono: 'corazon', ayuda: 'Ayuda en cuanto hace falta. Si no, ataca.', apoyo: true },
  { id: 'cura', nombre: 'Solo cura', icono: 'pocion', ayuda: 'Nunca ataca. Si nadie lo necesita, se defiende.', apoyo: true },
  { id: 'aguanta', nombre: 'Aguanta', icono: 'murallas', ayuda: 'Provoca al rival y se defiende cuando está herido.' },
];
const APOYO = ['heal', 'barrier', 'buff'];
export const esApoyo = (h) => APOYO.includes(DATA.habilidades[h]?.tipo);
/** ¿Puede curar, proteger o reforzar? Sin eso, «Primero cura» y «Solo cura» no tienen sentido. */
export const puedeApoyar = (id, mods = {}) => (mods.habilidades || DATA.personajes[id].habilidades).some(esApoyo);

export function leerAuto() {
  try { const a = JSON.parse(globalThis.localStorage?.getItem(CLAVE)); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; } catch { return {}; }
}
export function guardarAuto(id, cambio) {
  const a = leerAuto();
  a[id] = { ...a[id], ...cambio };
  try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch { /* sin sitio: se queda como estaba */ }
  return a;
}
export function borrarAuto(ids) {
  const a = leerAuto();
  for (const id of ids) delete a[id];
  try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch { /* sin sitio */ }
}
