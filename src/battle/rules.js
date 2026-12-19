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
// Dos triángulos, como los choques de PokeSoccer.
export const TECNICAS = [
  { id: 'zoltraak', nombre: 'Zoltraak', tri: 'A', gana: 'analisis', pierde: 'barrera' },
  { id: 'barrera', nombre: 'Barrera', tri: 'A', gana: 'zoltraak', pierde: 'analisis' },
  { id: 'analisis', nombre: 'Análisis', tri: 'A', gana: 'barrera', pierde: 'zoltraak' },
  { id: 'liberar', nombre: 'Liberar maná', tri: 'B', gana: 'ilusion', pierde: 'cuerpo' },
  { id: 'ilusion', nombre: 'Ilusión', tri: 'B', gana: 'cuerpo', pierde: 'liberar' },
  { id: 'cuerpo', nombre: 'Cuerpo a cuerpo', tri: 'B', gana: 'liberar', pierde: 'ilusion' },
];
export const TEC = Object.fromEntries(TECNICAS.map((t) => [t.id, t]));

/**
 * Resuelve un duelo. Devuelve 'L', 'R' o 'empate'.
 * fuerzaL/fuerzaR ya incluyen el +22 % por compañero y Liberar maná.
 */
export function resolverDuelo(tecL, tecR, fuerzaL, fuerzaR, rnd = Math.random) {
  if (tecL === tecR) return 'empate';
  if (TEC[tecL].gana === tecR) return 'L';
  if (TEC[tecR].gana === tecL) return 'R';
  // Técnicas de triángulos distintos: gana el más fuerte, con algo de azar.
  const l = fuerzaL * (0.85 + rnd() * 0.3);
  const r = fuerzaR * (0.85 + rnd() * 0.3);
  return l >= r ? 'L' : 'R';
}

/** Elección de la IA en un duelo: algo de azar y algo de lectura del rival. */
export function eleccionIA(lider, ultimaDelRival, rnd = Math.random) {
  if (lider.oculto && lider.cargas >= 2 && rnd() < 0.6) return 'liberar';
  if (ultimaDelRival && rnd() < 0.35) {
    // Intenta contrarrestar lo que el rival eligió la última vez.
    const contra = TECNICAS.find((t) => t.gana === ultimaDelRival);
    if (contra) return contra.id;
  }
  const fisico = lider.carta.escuela === 'fisica';
  const pool = fisico
    ? ['cuerpo', 'cuerpo', 'barrera', 'liberar', 'ilusion', 'zoltraak', 'analisis']
    : ['zoltraak', 'zoltraak', 'barrera', 'analisis', 'liberar', 'ilusion', 'cuerpo'];
  return pool[Math.floor(rnd() * pool.length)];
}
