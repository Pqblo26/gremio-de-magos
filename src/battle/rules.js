// Reglas puras del combate: escuelas de magia, daño y duelos.
import { DATA } from '../core/data.js';

const ESC = DATA.escuelas;

/** Multiplicador por escuela de magia (los "tipos"). */
export function multEscuela(atacante, defensor) {
  if (!atacante || !defensor) return 1;
  const a = ESC.escuelas[atacante];
  const d = ESC.escuelas[defensor];
  if (a?.fuerte.includes(defensor)) return ESC.multFuerte;
  if (d?.fuerte.includes(atacante)) return ESC.multDebil;
  return 1;
}

/** Reducción por defensa: 20 de defensa ≈ 25 % menos, 36 ≈ 37 % menos. */
export function reduccion(defensa) {
  return 60 / (60 + defensa);
}

// ===== Duelos de hechizos =====
// Un solo triángulo: el ataque pilla a quien se para a analizar, la barrera para el ataque y el análisis
// encuentra por dónde romper la barrera. simbolo y color son los de su medalla (interfaz/campal.js).
export const TECNICAS = [
  { id: 'zoltraak', nombre: 'Ataque', gana: 'analisis', pierde: 'barrera', simbolo: 'rayo', color: '#d8433f' },
  { id: 'barrera', nombre: 'Barrera', gana: 'zoltraak', pierde: 'analisis', simbolo: 'muro', color: '#3f7fd8' },
  { id: 'analisis', nombre: 'Análisis', gana: 'barrera', pierde: 'zoltraak', simbolo: 'ojo', color: '#d99a1f' },
];
export const TEC = Object.fromEntries(TECNICAS.map((t) => [t.id, t]));

/** Resuelve un duelo. Devuelve 'L', 'R' o 'empate'. */
export function resolverDuelo(tecL, tecR) {
  return tecL === tecR ? 'empate' : TEC[tecL].gana === tecR ? 'L' : 'R';
}

/**
 * Lo que suele hacer un mago en un duelo: { tecnica: tanto por uno }. Depende de su papel, con algo de azar
 * para que no siempre sea lo mismo. El jugador ve los del rival y decide con eso.
 */
export function habitos(lider, rnd = Math.random) {
  const fav = lider.rol === 'retaguardia' ? 'barrera' : lider.rol === 'vanguardia' || lider.carta.escuela === 'fisica' ? 'zoltraak' : 'analisis';
  const orden = TECNICAS.map((t) => t.id).sort((a, b) => (b === fav) * 0.7 + rnd() - ((a === fav) * 0.7 + rnd()));
  return { [orden[0]]: 0.55, [orden[1]]: 0.3, [orden[2]]: 0.15 };
}
/** Técnica al azar según esos hábitos. */
export function eleccionDe(h, rnd = Math.random) {
  let r = rnd();
  for (const [id, p] of Object.entries(h)) if ((r -= p) < 0) return id;
  return Object.keys(h)[0];
}
/** Una IA que lee al rival: casi siempre responde a lo que más suele hacer. */
export function eleccionIA(rival, rnd = Math.random) {
  const probable = Object.keys(rival)[0];
  return rnd() < 0.6 ? TEC[probable].pierde : TECNICAS[Math.floor(rnd() * TECNICAS.length)].id;
}
