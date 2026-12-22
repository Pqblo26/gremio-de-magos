import datos from '../data/historiasViaje.json';
import { formacionPara, pasarAnos, completarTitulares } from './viaje.js';
import { repartirVictoria } from './aprendizViaje.js';

export const { eras, reliquias, limite } = datos;
const enRuta = e => e.fase === 'mapa' && !e.viajando;

// Se sortea al entrar en la era. Guardamos también a quienes hablaron, incluso si luego se retiran.
export function iniciarHistoria(e, azar = Math.random) {
  if (!enRuta(e) || e.historias?.[e.era] || e.grupo.length < 2) return false;
  const sucesos = eras[e.era].sucesos;
  const indice = Math.floor(azar() * sucesos.length);
  const ids = e.grupo.map(m => m.id);
  const primero = ids.splice(Math.floor(azar() * ids.length), 1)[0];
  e.historias ??= {};
  e.historias[e.era] = { indice, voces: [primero, ids[Math.floor(azar() * ids.length)]], ano: e.anos };
  return true;
}

export function hallazgos(e) {
  const ids = [];
  for (const [i, era] of eras.entries()) {
    const h = e.historias?.[i];
    if (h?.eleccion != null) ids.push(era.premios[h.eleccion]);
    if (h?.duelo === 'L') ids.push(era.secreto.premio);
  }
  return ids;
}

export function alternarReliquia(e, id) {
  if (!enRuta(e) || !hallazgos(e).includes(id)) return false;
  e.equipadas ??= [];
  if (e.equipadas.includes(id)) e.equipadas = e.equipadas.filter(x => x !== id);
  else if (e.equipadas.length < limite) e.equipadas.push(id);
  else return false;
  return true;
}

function recoger(e, id) {
  const activa = !e.equipadas?.includes(id) && alternarReliquia(e, id);
  return `${reliquias[id].nombre} · ${activa ? 'Equipada' : 'Guardada en la colección'}.`;
}

export function elegirHistoria(e, indice) {
  const h = e.historias?.[e.era];
  if (!enRuta(e) || !h || h.eleccion != null || ![0, 1].includes(indice)) return false;
  h.eleccion = indice;
  e.aviso = recoger(e, eras[e.era].premios[indice]);
  return true;
}

export function aplicarReliquias(e, mods) {
  for (const id of e.equipadas || []) {
    for (const [k, n] of Object.entries(reliquias[id].extra)) {
      for (const m of Object.values(mods)) m.extra[k] = (m.extra[k] || 0) + n;
    }
  }
  return mods;
}

export function desvio(e) {
  const h = e.historias?.[e.era];
  const secreto = eras[e.era]?.secreto;
  if (!enRuta(e) || !secreto || h?.eleccion == null || h.duelo || e.etapa < 2) return null;
  const { nombre, equipo, nivel } = secreto;
  const mods = Object.fromEntries(equipo.map(id => [id, { nivel }]));
  return { tipo: 'secreto', anos: 1, rival: { nombre, titulares: [...equipo], nivel, mods, formacion: formacionPara(equipo) } };
}

// El desvío conserva la misma oferta de ruta, incluido el jefe obligatorio.
export function resolverDesvio(e, resultado, demora) {
  const h = e.historias?.[e.era];
  const secreto = eras[e.era]?.secreto;
  if (e.fase !== 'combate' || e.paradaActual?.tipo !== 'secreto' || !secreto || h?.eleccion == null || h.duelo) return [];
  h.duelo = resultado;
  e.fase = 'mapa';
  const frases = [];
  if (resultado === 'L') {
    e.victorias++;
    frases.push('¡Victoria en el desvío!', recoger(e, secreto.premio), ...repartirVictoria(e, 1));
  } else {
    e.intentos--;
    frases.push('El desvío se cierra. Perdéis un intento.');
    if (e.intentos <= 0) { e.fase = 'fin'; e.ganado = false; }
  }
  frases.push(...pasarAnos(e, e.paradaActual.anos + (resultado === 'L' ? 0 : demora)));
  completarTitulares(e);
  return frases;
}

export function epilogo(e) {
  const historias = Object.values(e.historias || {});
  const ayudas = historias.filter(h => h.eleccion === 0).length;
  const victorias = historias.filter(h => h.duelo === 'L').length;
  const { umbrales, finales } = datos;
  let clave;
  if (!e.ganado) clave = e.retirados.length ? 'despedida' : 'derrota';
  else if (victorias === eras.filter(era => era.secreto).length) clave = 'secretos';
  else if (ayudas >= umbrales.ayudas) clave = 'ayuda';
  else if (e.retirados.length >= umbrales.retiros) clave = 'legado';
  else clave = e.anos <= umbrales.anos ? 'rapido' : 'largo';
  const [titulo, texto] = finales[clave];
  return { clave, titulo, texto, ayudas, victorias };
}
