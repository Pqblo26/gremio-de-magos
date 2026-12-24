// Cristales de maná: la moneda de los banners. Se ganan jugando en cualquier modo y se guardan
// aparte de cada partida, así que el Viaje y el Examen también llenan la bolsa del gremio.

import { PRUEBAS } from './pruebas.js';

const CLAVE = 'gremio_cristales';

export const CRISTALES = {
  nombre: 'Cristales de maná',
  // Lo que se gana en cada modo
  // Ritmo pensado: una temporada de liga da unas 16 tiradas (variante segura cada 3 temporadas como mucho).
  jornada: { L: 60, empate: 40, R: 25 },
  finTemporada: (pos) => 200 + Math.max(0, 17 - pos) * 25, // 1.º = 600, 16.º = 225
  pruebaExamen: 30,
  examenAprobado: 200,
  etapaViaje: 15,
  jefeViaje: 80,
  viajeCompleto: 300,
};

export function cristales() {
  if (PRUEBAS) return 99999;
  try { return Math.max(0, parseInt(localStorage.getItem(CLAVE), 10) || 0); } catch { return 0; }
}

function poner(n) {
  try { localStorage.setItem(CLAVE, String(Math.max(0, Math.round(n)))); } catch { /* sin almacenamiento */ }
}

/** Suma cristales y devuelve la cantidad sumada (para avisos). */
export function ganarCristales(n) {
  if (n > 0) poner(cristales() + n);
  return n;
}

/** Gasta si hay bastantes; devuelve true si se pudo. */
export function gastarCristales(n) {
  if (PRUEBAS) return true;
  const c = cristales();
  if (c < n) return false;
  poner(c - n);
  return true;
}
