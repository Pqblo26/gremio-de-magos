// Lo que los demás modos traen al gremio de Historia. Cada uno aporta algo distinto:
// el Viaje, experiencia; el Examen, pergaminos de hechizo; la Torre, reliquias; el Reto semanal, cristales.
// Lógica pura sobre la partida de Historia (e), salvo premiar(), que la abre y la guarda.
import { DATA } from './data.js';
import { PRUEBAS } from './pruebas.js';
import { tecnicas, reserva, sustituir } from './recompensasExamen.js';

const P = DATA.progreso;
const CLAVE = 'gremio_historia';

export function bolsa(e) {
  const b = (e.bolsa ??= {});
  b.exp ??= 0;
  b.pergaminos ??= [];
  b.reliquias ??= {};
  return b;
}

// ===== Niveles =====
export const tope = (e) => PRUEBAS ? P.topeMaximo : Math.min(P.topeMaximo, P.topeInicial + e.temporada);
export const nivelDe = (e, id) => e.mods[id]?.nivel || 0;
export const costeNivel = (n) => P.paso * (n + 1);
/** Experiencia invertida en llegar al nivel n. */
export const expDe = (n) => P.paso * n * (n + 1) / 2;
export const puedeSubir = (e, id) => e.plantel.includes(id) && nivelDe(e, id) < tope(e) && bolsa(e).exp >= costeNivel(nivelDe(e, id));

export function subirNivel(e, id) {
  if (!puedeSubir(e, id)) return false;
  const n = nivelDe(e, id);
  bolsa(e).exp -= costeNivel(n);
  e.mods[id] = { ...e.mods[id], nivel: n + 1 };
  return true;
}

/** Devuelve toda la experiencia de un personaje para dársela a otro. */
export function recuperarExp(e, id) {
  const n = nivelDe(e, id);
  if (!n) return 0;
  bolsa(e).exp += expDe(n);
  e.mods[id] = { ...e.mods[id], nivel: 0 };
  return expDe(n);
}

// ===== Reliquias =====
const base = (id) => DATA.torre.reliquias.find((r) => r.id === id);
export const RANGO = ['', 'I', 'II', 'III'];

export function reliquia(id, n = 1) {
  const r = base(id), k = P.reliquias.potencia[Math.max(1, Math.min(n, 3)) - 1];
  const extra = Object.fromEntries(Object.entries(r.extra).map(([s, v]) => [s, v > 0 ? Math.round(v * k) : v]));
  const texto = Object.entries(extra).map(([s, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${s === 'defensa' && Object.keys(extra).length > 1 ? 'def.' : s === 'velocidad' && Object.keys(extra).length > 1 ? 'vel.' : s}`).join(', ');
  return { id, n, nombre: `${r.nombre} ${RANGO[n]}`, icono: r.icono, extra, texto };
}
export const reliquiasDe = (e) => P.reliquias.ids.filter((id) => bolsa(e).reliquias[id]).map((id) => reliquia(id, bolsa(e).reliquias[id]));
export const portador = (e, rid) => e.plantel.find((id) => e.mods[id]?.reliquia === rid) || null;

/** Cada reliquia la lleva un solo personaje, y cada personaje lleva una. */
export function equipar(e, id, rid) {
  if (!e.plantel.includes(id) || (rid && !bolsa(e).reliquias[rid])) return false;
  const antes = rid && portador(e, rid);
  if (antes) e.mods[antes] = { ...e.mods[antes], reliquia: null };
  e.mods[id] = { ...e.mods[id], reliquia: rid || null };
  return true;
}

/** Mods de una carta con la reliquia ya sumada: es lo que se enseña y lo que combate. */
export function modDe(e, id) {
  const m = e.mods?.[id] || {};
  const n = m.reliquia && e.bolsa?.reliquias?.[m.reliquia];
  if (!n) return m;
  const extra = { ...m.extra };
  for (const [k, v] of Object.entries(reliquia(m.reliquia, n).extra)) extra[k] = (extra[k] || 0) + v;
  return { ...m, extra };
}
export const modsDe = (e) => Object.fromEntries(Object.keys(e.mods).map((id) => [id, modDe(e, id)]));

// ===== Hechizos =====
const APRENDIBLES = Object.keys(DATA.habilidades).filter((h) => !DATA.habilidades[h].firma);
function sortearPergamino(azar) {
  const l = [...APRENDIBLES];
  return Array.from({ length: P.pergaminos.opciones }, () => l.splice(Math.floor(azar() * l.length), 1)[0]);
}
export const conoce = (e, id, h) => tecnicas(e, id).includes(h) || reserva(e, id).includes(h);

/** Gasta el pergamino i para que id aprenda h. Queda en su reserva: se equipa y se cambia cuando quieras. */
export function aprender(e, id, i, h) {
  const b = bolsa(e);
  if (!e.plantel.includes(id) || !b.pergaminos[i]?.includes(h) || conoce(e, id, h)) return false;
  b.pergaminos.splice(i, 1);
  const m = e.mods[id] || {};
  e.mods[id] = { ...m, archivo: [...(m.archivo || []), h] };
  return true;
}

/** Cambia el hechizo del hueco por uno que el personaje ya conoce. */
export function cambiarHechizo(e, id, hueco, h) {
  if (!tecnicas(e, id)[hueco] || !reserva(e, id).includes(h)) return false;
  sustituir(e, id, hueco, h);
  return true;
}

// ===== Lazos =====
const claveLazo = (v) => v.a + '/' + v.b;
export function rangoLazo(victorias) {
  const i = P.lazos.findLastIndex((l) => victorias >= l.victorias);
  return { ...P.lazos[i], sig: P.lazos[i + 1] || null };
}
/** Lo que cada pareja suma por encima del 6 % normal. Lo lee el motor de combate por turnos. */
export function bonoLazos(e) {
  const l = {};
  for (const v of DATA.vinculos) {
    const b = rangoLazo(e.lazos?.[claveLazo(v)] || 0).bono - P.lazos[0].bono;
    if (b > 0) l[claveLazo(v)] = b;
  }
  return l;
}
/** Las parejas que ganan juntas en cualquier modo se conocen mejor, si las dos están en tu gremio. */
function estrechar(e, ids) {
  const jugaron = new Set(ids.map((id) => DATA.personajes[id].base)), tuyos = new Set(e.plantel.map((id) => DATA.personajes[id].base));
  const frases = [];
  e.lazos ??= {};
  for (const v of DATA.vinculos) if ([v.a, v.b].every((b) => jugaron.has(b) && tuyos.has(b))) {
    const k = claveLazo(v), antes = rangoLazo(e.lazos[k] || 0), n = (e.lazos[k] = (e.lazos[k] || 0) + 1);
    if (rangoLazo(n).nombre !== antes.nombre) frases.push(`${v.nombre}: ahora son ${rangoLazo(n).nombre.toLowerCase()}`);
  }
  return frases;
}

// ===== Premios de los modos =====
/**
 * Aplica un premio a la partida. que: { exp, pergaminos, guardian (piso), juntos (ids que ganaron) }.
 * Devuelve frases cortas para enseñar.
 */
export function aplicarPremio(e, que, azar = Math.random) {
  const b = bolsa(e), frases = [];
  let exp = que.exp || 0;
  if (que.guardian) {
    const maximo = Math.min(P.reliquias.potencia.length, Math.floor(que.guardian / DATA.torre.intervalo));
    const l = P.reliquias.ids.filter((id) => (b.reliquias[id] || 0) < maximo);
    if (l.length) {
      const id = l[Math.floor(azar() * l.length)];
      b.reliquias[id] = (b.reliquias[id] || 0) + 1;
      frases.push(`${reliquia(id, b.reliquias[id]).nombre} para tu gremio`);
    } else exp += P.reliquias.repetida;
  }
  if (exp) { b.exp += exp; frases.unshift(`+${exp} de experiencia`); }
  for (let i = 0; i < (que.pergaminos || 0); i++) b.pergaminos.push(sortearPergamino(azar));
  if (que.pergaminos) frases.push(que.pergaminos === 1 ? '+1 pergamino de hechizo' : `+${que.pergaminos} pergaminos de hechizo`);
  if (que.juntos) frases.push(...estrechar(e, que.juntos));
  return frases;
}

/** Desde otro modo: abre la partida de Historia, aplica el premio y la guarda. Sin gremio no hace nada. */
export function premiar(que) {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE));
    if (!Array.isArray(e?.plantel)) return [];
    e.mods ??= {};
    const frases = aplicarPremio(e, que);
    localStorage.setItem(CLAVE, JSON.stringify(e));
    return frases;
  } catch { return []; }
}

/** Experiencia y pergaminos según lo logrado en cada modo. */
export const premioViaje = (jefe, completo, juntos) => ({ exp: (jefe ? P.exp.viaje.jefe : P.exp.viaje.combate) + (completo ? P.exp.viaje.completo : 0), juntos });
export const premioExamen = (superadas, aprobado, juntos) => ({ exp: P.exp.examen.prueba + (aprobado ? P.exp.examen.aprobado : 0),
  pergaminos: (superadas === P.pergaminos.desdePrueba ? 1 : 0) + (aprobado ? P.pergaminos.aprobado : 0), juntos });
export const premioTorre = (piso, juntos) => ({ exp: P.exp.torre.planta + (piso % DATA.torre.intervalo ? 0 : P.exp.torre.guardian), guardian: piso % DATA.torre.intervalo ? 0 : piso, juntos });

/** ¿Hay algo que gastar? Para los avisos de la aldea. */
export function pendientes(e) {
  const b = bolsa(e);
  return { nivel: e.titulares.some((id) => puedeSubir(e, id)), pergaminos: b.pergaminos.length, reliquias: reliquiasDe(e).filter((r) => !portador(e, r.id)).length };
}
