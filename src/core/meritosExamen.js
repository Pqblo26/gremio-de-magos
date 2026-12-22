import { DATA } from './data.js';
import { apoyoDe, practicaActiva } from './tacticaExamen.js';
import { efectosExamen } from './pergaminos.js';

export const retos = e => DATA.examen.retos[e.ronda] || [];
export const retoActual = e => retos(e).find(r => r.id === e.reto);
export const leccionDe = (e,id) => DATA.examen.lecciones.find(l => l.id === e.lecciones?.[id]);
export const creditos = e => Object.keys(e.meritos || {}).length - Object.keys(e.lecciones || {}).length;

export function elegirReto(e, id) {
  if (e.fase !== 'hub' || (id && !retos(e).some(r => r.id === id))) return false;
  if (id) e.reto = id;
  else delete e.reto;
  return true;
}

export function cerrarReto(e, res) {
  const reto = retoActual(e);
  if (!reto || e.ensayo || e.fase !== 'combate' || res !== 'L') return;
  e.meritos ??= {};
  e.meritos[e.ronda] ??= reto.id;
  delete e.reto;
}

export function estudiar(e, id, tema) {
  const leccion = DATA.examen.lecciones.find(l => l.id === tema);
  if (e.fase !== 'hub' || !leccion || !e.plantel.includes(id) || leccionDe(e,id) || creditos(e) < 1) return false;
  e.lecciones ??= {};
  e.lecciones[id] = tema;
  e.mods[id] = sumarExtra(e.mods[id], leccion.extra);
  return true;
}

function sumarExtra(mod, puntos) {
  const extra = { ...mod?.extra };
  for (const [k,v] of Object.entries(puntos)) extra[k] = (extra[k] || 0) + v;
  return { ...mod, extra };
}

function combinar(base, factor) {
  const bonus = { ...base };
  for (const [k,v] of Object.entries(factor || {})) bonus[k] = (bonus[k] ?? 1) * v;
  return bonus;
}

// El rival guardado no recibe los modificadores de los ensayos ni los reintentos.
export function prepararPrueba(e) {
  const efectos = efectosExamen(e);
  if (e.apoyo && e.plantel.includes(e.apoyo) && !e.titulares.includes(e.apoyo)) {
    const apoyo = apoyoDe(e.apoyo);
    efectos.bonus = combinar(efectos.bonus, apoyo.bonus);
    const practica = practicaActiva(e);
    if (apoyo.extra || practica) {
      efectos.mods = { ...efectos.mods };
      for (const id of e.titulares) {
        if (apoyo.extra) efectos.mods[id] = sumarExtra(efectos.mods[id], apoyo.extra);
        if (practica) efectos.mods[id] = sumarExtra(efectos.mods[id], practica.extra);
      }
    }
  }
  const reto = retoActual(e);
  if (!reto) return { ...efectos, rival: e.ultimoRival };
  const rival = { ...e.ultimoRival };
  rival.bonus = combinar(rival.bonus, reto.rival);
  if (reto.extra) {
    rival.mods = { ...rival.mods };
    for (const id of rival.titulares) rival.mods[id] = sumarExtra(rival.mods[id], reto.extra);
  }
  return { ...efectos, bonus: combinar(efectos.bonus, reto.propio), rival };
}
