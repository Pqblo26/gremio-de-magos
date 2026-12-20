// Banners promocionales: las variantes (y más adelante las collabs) se consiguen tirando con cristales.
// Lógica pura sobre la partida de Historia (e): no dibuja nada.
import { DATA, esDeLaObra } from './data.js';
import { ganarCristales } from './cristales.js';

export const GACHA = DATA.banners;
export const PRECIO_REPETIDA = { bronce: 50, plata: 120, oro: 300, leyenda: 800 };
const STATS = ['vida', 'mana', 'poder', 'defensa', 'velocidad', 'control'];
const DESPERTAR = { vida: 6, mana: 4, poder: 2, defensa: 2, velocidad: 3, control: 2 };
const REEMBOLSO_MAX = 50; // cristales si la variante ya está despertada al máximo

const hoyISO = () => new Date().toISOString().slice(0, 10);

/** Banners abiertos hoy (los de tiempo limitado se cierran solos). */
export function bannersActivos(hoy = hoyISO()) {
  return GACHA.banners.filter((b) => b.abierto !== false && (!b.desde || b.desde <= hoy) && (!b.hasta || hoy <= b.hasta));
}

export function estadoGacha(e) {
  if (!e.gacha) e.gacha = { pity: {}, tiradas: 0 };
  return e.gacha;
}

/** Tiradas que faltan para la variante segura en este banner. */
export function faltanGarantia(e, banner) {
  return GACHA.garantia - (estadoGacha(e).pity[banner.id] || 0);
}

const alAzar = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
const cartasObra = (rareza) => Object.entries(DATA.personajes).filter(([id, c]) => esDeLaObra(c) && c.rareza === rareza && !id.endsWith('_inicio')).map(([id]) => id);

/**
 * Hace n tiradas en el banner, aplica lo obtenido a la partida y devuelve la lista de premios:
 * { tipo: 'variante' | 'carta' | 'oro', id?, oro?, estado: 'nueva' | 'despertar' | 'repetida' | 'llena', texto }
 */
export function tirar(e, banner, n, maxPlantel = 16, rnd = Math.random) {
  const g = estadoGacha(e);
  const p = GACHA.prob;
  const premios = [];
  for (let i = 0; i < n; i++) {
    const pity = (g.pity[banner.id] || 0) + 1;
    const r = rnd();
    let premio;
    if (pity >= GACHA.garantia || r < p.destacado) premio = { tipo: 'variante', id: alAzar(banner.personajes, rnd) };
    else if (r < p.destacado + p.oro) premio = { tipo: 'carta', id: alAzar(cartasObra('oro'), rnd) };
    else if (r < p.destacado + p.oro + p.plata) premio = { tipo: 'carta', id: alAzar(cartasObra('plata'), rnd) };
    else premio = { tipo: 'oro', oro: 60 + Math.floor(rnd() * 5) * 20 };
    g.pity[banner.id] = premio.tipo === 'variante' ? 0 : pity;
    g.tiradas++;
    aplicar(e, premio, maxPlantel);
    premios.push(premio);
  }
  return premios;
}

function aplicar(e, premio, maxPlantel) {
  if (premio.tipo === 'oro') {
    e.oro += premio.oro;
    premio.estado = 'oro';
    premio.texto = `+${premio.oro} oro`;
    return;
  }
  const carta = DATA.personajes[premio.id];
  if (premio.tipo === 'variante') {
    if (!e.plantel.includes(premio.id)) {
      e.plantel.push(premio.id); // las variantes entran aunque la plantilla esté llena
      premio.estado = 'nueva';
      premio.texto = '¡Nueva variante!';
      return;
    }
    const m = (e.mods[premio.id] = e.mods[premio.id] || {});
    if ((m.despertar || 0) < GACHA.despertarMax) {
      m.despertar = (m.despertar || 0) + 1;
      m.extra = m.extra || {};
      for (const k of STATS) m.extra[k] = (m.extra[k] || 0) + DESPERTAR[k];
      premio.estado = 'despertar';
      premio.texto = `Despertar ${m.despertar}/${GACHA.despertarMax}`;
    } else {
      ganarCristales(REEMBOLSO_MAX);
      premio.estado = 'repetida';
      premio.texto = `Al máximo: +${REEMBOLSO_MAX} cristales`;
    }
    return;
  }
  // Carta de la obra: si ya tienes ese personaje (o no cabe), se cobra en oro.
  const bases = e.plantel.filter((id) => esDeLaObra(DATA.personajes[id])).map((id) => DATA.personajes[id].base);
  const precio = PRECIO_REPETIDA[carta.rareza] || 100;
  if (bases.includes(carta.base)) {
    e.oro += precio;
    premio.estado = 'repetida';
    premio.texto = `Repetida: +${precio} oro`;
  } else if (e.plantel.length >= maxPlantel) {
    e.oro += precio;
    premio.estado = 'llena';
    premio.texto = `Plantilla llena: +${precio} oro`;
  } else {
    e.plantel.push(premio.id);
    premio.estado = 'nueva';
    premio.texto = 'Se une al gremio';
  }
}

/** Texto de probabilidades para la pantalla del banner. */
export function textoProbabilidades() {
  const p = GACHA.prob;
  const pc = (x) => `${Math.round(x * 100)} %`;
  return `Variante destacada ${pc(p.destacado)} · Carta de oro ${pc(p.oro)} · Carta de plata ${pc(p.plata)} · Bolsa de oro ${pc(1 - p.destacado - p.oro - p.plata)}`;
}
