// Cristales de maná: la moneda de los banners. Se ganan jugando en cualquier modo y se guardan
// aparte de cada partida, así que el Viaje y el Examen también llenan la bolsa del gremio.

const CLAVE = 'gremio_cristales';

export const CRISTALES = {
  nombre: 'Cristales de maná',
  // Lo que se gana en cada modo
  jornada: { L: 30, empate: 20, R: 10 },
  finTemporada: (pos) => 100 + Math.max(0, 17 - pos) * 15, // 1.º = 340, 16.º = 115
  pruebaExamen: 15,
  examenAprobado: 100,
  etapaViaje: 8,
  jefeViaje: 40,
  viajeCompleto: 150,
};

export function cristales() {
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
  const c = cristales();
  if (c < n) return false;
  poner(c - n);
  return true;
}
