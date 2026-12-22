import { DATA } from './data.js';
import { retoActual } from './meritosExamen.js';
import { aciertos } from './oralExamen.js';
import { practicaActiva } from './tacticaExamen.js';
import { pergamino } from './pergaminos.js';
import { combateAbandonado } from './pendiente.js';

export const honorDe = id => DATA.examen.honor.find(h => h.id === id);

// Una fila por prueba, incluso si hay varios empates.
export function registrarIntento(e, resultado) {
  if (e.fase !== 'combate' || e.ensayo || e.ganado || e.ronda >= DATA.examen.pruebas.length) return;
  e.acta ??= {};
  const fila = e.acta[e.ronda] ??= { intentos: 0, rival: e.ultimoRival.nombre };
  fila.intentos++;
  fila.resultado = resultado;
  fila.reto = retoActual(e)?.nombre;
  fila.pergamino = pergamino(e)?.nombre;
  fila.titulares = [...e.titulares];
  fila.formacion = e.formacion;
  fila.apoyo = e.apoyo;
  fila.practica = practicaActiva(e)?.nombre;
}

export function prepararHonor(e, id) {
  const h = honorDe(id);
  if (!h || aciertos(e) < (h.aciertos || 0) || !e.ganado || e.fase !== 'fin' || e.honor || e.ronda !== DATA.examen.pruebas.length ||
      e.titulares?.length !== 5) return null;
  const rival = { nombre: h.nombre, titulares: [...(h.titulares || e.titulares)],
    formacion: h.formacion || e.formacion, bonus: h.bonus };
  rival.mods = h.titulares ? Object.fromEntries(h.titulares.map(t => [t,{nivel:h.nivel}])) : structuredClone(e.mods);
  return { modo:'examen', nombre:'Tu grupo', titulares:[...e.titulares], formacion:e.formacion,
    mods:e.mods, escenario:h.escenario, rival };
}

export function iniciarHonor(e, id) {
  const cfg = prepararHonor(e,id);
  if (!cfg) return null;
  e.honor = { id };
  e.fase = 'honor';
  return cfg;
}

// La primera interrupción permite escoger de nuevo y la segunda cuenta como derrota.
// El aprobado ya se guardó antes del duelo.
export function cerrarHonor(e, resultado) {
  if (e.fase !== 'honor' || !e.ganado) return false;
  if (resultado) delete e.cortes;
  else if (combateAbandonado(e)) resultado = 'R';
  if (resultado && e.honor) e.honor.resultado = resultado;
  else delete e.honor;
  e.fase = 'fin';
  return true;
}
