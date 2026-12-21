import { aplicarReliquias } from './historiasViaje.js';
import datos from '../data/campamentoViaje.json';
import { modsGrupo, subirXp } from './viaje.js';

export const preparaciones = datos.preparaciones;
const demoraDerrota = 2;

export function prepararCampamento(e, id) {
  const opcion = preparaciones.find(o => o.id === id);
  if (!opcion || e.fase !== 'mapa' || e.viajando || e.campamentos?.[e.era] || e.oro < opcion.oro) return false;
  e.oro -= opcion.oro;
  e.campamentos ??= {};
  e.campamentos[e.era] = { id, coste: opcion.oro, ano: e.anos };
  e.aviso = `${opcion.nombre} · Preparado para el próximo combate.`;
  return true;
}

export function preparacionActiva(e) {
  const registro = e.campamentos?.[e.era];
  if (!registro || registro.resultado) return null;
  return preparaciones.find(o => o.id === registro.id);
}

// Los cambios se aplican sobre una copia para los titulares que salgan a combatir.
export function modsCampamento(e, opcion = preparacionActiva(e)) {
  const mods = aplicarReliquias(e, modsGrupo(e));
  if (opcion?.extra) {
    for (const id of e.titulares) {
      const extra = mods[id].extra;
      for (const [k, n] of Object.entries(opcion.extra)) extra[k] = (extra[k] || 0) + n;
    }
  }
  return mods;
}

export function demoraCombate(opcion) {
  return opcion?.evitaDemora ? 0 : demoraDerrota;
}

// Solo se cierra al recibir el resultado. Una interrupción conserva el pago y los efectos.
export function cerrarCampamento(e, resultado) {
  const opcion = preparacionActiva(e);
  if (e.fase !== 'combate' || !opcion) return [];
  e.campamentos[e.era].resultado = resultado;
  const frases = [];
  if (opcion.xp) {
    frases.push(`${opcion.nombre}: +${opcion.xp} XP al grupo.`);
    subirXp(e, e.grupo.map(m => m.id), opcion.xp);
  }
  if (resultado !== 'L' && opcion.evitaDemora) frases.push(`Ahorráis ${demoraDerrota} años en la retirada.`);
  return frases;
}
