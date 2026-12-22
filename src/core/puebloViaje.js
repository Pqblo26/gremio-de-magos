import { aplicarReliquias } from './historiasViaje.js';
import { DATA } from './data.js';
import pueblos from '../data/puebloViaje.json';
import { anosHastaRetiro, completarTitulares, pasarAnos, subirXp, INTENTOS, nivelEdad, modsGrupo, extraRecuerdos } from './viaje.js';

const ruta = ['fragua', 'escuela', 'muralla', 'refugio'];

export function encuentro(e, era = e.era) {
  return pueblos[ruta[era]];
}

export function decisionPueblo(e, era = e.era) {
  // La primera versión de V01 ofrecía la fragua en las cuatro eras.
  const anterior = e.fragua?.[era];
  if (anterior != null) return { lugar: pueblos.fragua, opcion: pueblos.fragua.opciones[anterior] };
  const registro = e.pueblos?.[era];
  if (registro) {
    const lugar = encuentro(e, era);
    return { lugar, opcion: lugar.opciones[registro.indice], id: registro.id, ano: registro.ano };
  }
}

export function efectoPueblo(o) {
  const partes = [];
  if (o.anos) partes.push(`+${o.anos} año`);
  if (o.oro) partes.push(`${o.oro > 0 ? '+' : '−'}${Math.abs(o.oro)} de oro`);
  if (o.intentos) partes.push(`+${o.intentos} intento`);
  if (o.xp) partes.push(`+${o.xp} de experiencia`);
  for (const [k, n] of Object.entries(o.extra || {})) partes.push(`+${n} de ${k === 'mana' ? 'maná' : k}`);
  return partes.join(' · ');
}

export function impedimento(e, o, miembro) {
  if (!e.grupo.length) return 'Recluta a alguien primero.';
  if (e.oro + (o.oro || 0) < 0) return `Faltan ${-o.oro - e.oro} de oro.`;
  if (o.intentos && e.intentos >= INTENTOS) return 'Ya tienes todos los intentos.';
  if (o.anos && o.extra && preverEdad(e, o.anos).every(r => r.retiro)) return 'Todo el grupo se retiraría.';
  if (o.xp && (miembro ? miembro.nivel >= 6 : e.grupo.every(m => m.nivel >= 6))) return 'Nivel máximo alcanzado.';
  return '';
}

// La previsión usa exactamente las reglas de retiro y declive del viaje.
export function preverEdad(e, anos) {
  const copia = { anos: e.anos, grupo: e.grupo.map(m => ({ ...m })), titulares: [...e.titulares], retirados: [], recuerdos: [...e.recuerdos] };
  pasarAnos(copia, anos);
  const nuevosBonos = extraRecuerdos({ recuerdos: copia.recuerdos.slice(e.recuerdos.length) });
  return e.grupo.map(m => {
    const futuro = copia.grupo.find(x => x.id === m.id);
    if (!futuro) return { retiro: true, texto: 'Se retira' };
    const cambio = nivelEdad(futuro) - nivelEdad(m);
    return { retiro: false, nuevosBonos, texto: cambio ? `−${-cambio} nivel por edad` : '' };
  });
}

export function elegirPueblo(e, indice, id) {
  if (e.fase !== 'pueblo' || decisionPueblo(e) || !Number.isInteger(indice)) return false;
  const o = encuentro(e)?.opciones[indice];
  const miembro = e.grupo.find(m => m.id === id);
  if (!o || (o.individual && !miembro) || impedimento(e, o, miembro)) return false;
  e.oro += o.oro || 0;
  e.intentos += o.intentos || 0;
  const retirados = e.retirados.length;
  if (o.anos) pasarAnos(e, o.anos);
  const afectados = o.individual ? [miembro] : e.grupo;
  if (o.xp) subirXp(e, afectados.map(m => m.id), o.xp);
  for (const m of afectados) {
    for (const [k, n] of Object.entries(o.extra || {})) m.extra[k] = (m.extra[k] || 0) + n;
  }
  completarTitulares(e);
  e.pueblos ??= {};
  e.pueblos[e.era] = { indice, ano: e.anos };
  if (o.individual) e.pueblos[e.era].id = id;
  const bajas = e.retirados.slice(retirados).map(r => DATA.personajes[r.id].nombre);
  const aviso = bajas.length ? ' · Retiros: ' + bajas.join(', ') : '';
  e.aviso = o.nombre + ' · ' + efectoPueblo(o) + aviso;
  return true;
}

export function resumenMejora(e, m, o, prevision) {
  if (o.xp) {
    const copia = { ...m };
    subirXp({ grupo: [copia] }, [m.id], o.xp);
    return `Nivel ${m.nivel} → ${copia.nivel} · XP ${m.xp} → ${copia.xp}`;
  }
  const { extra } = aplicarReliquias(e, modsGrupo(e))[m.id];
  return Object.entries(o.extra).map(([k, n]) => {
    const valor = DATA.personajes[m.id].stats[k] + (extra[k] || 0);
    const total = valor + n + (prevision?.nuevosBonos?.[k] || 0);
    return `${k === 'mana' ? 'maná' : k} ${valor} → ${total}`;
  }).join(' · ');
}

export const relevo = pueblos.relevo;
// Las notas valen más cuanto más lejos llega el viaje, para que un recluta tardío pueda alcanzar al grupo.
export const topeRelevo = e => relevo.nivelMaximo + e.era;

// Un recuerdo aporta sus notas sin perder el bono colectivo.
export function planRelevo(e, id) {
  const m = e.grupo.find(x => x.id === id);
  if (!m || e.fase !== 'pueblo' || e.relevos?.[e.era] || m.nivel >= topeRelevo(e)) return null;
  const rol = DATA.personajes[id].rol;
  const guia = e.recuerdos.find(r => DATA.personajes[r.id]?.rol === rol);
  if (!guia) return null;
  return { guia: guia.id, desde: m.nivel, niveles: Math.min(relevo.maximoPorVez, topeRelevo(e) - m.nivel) };
}

export function formarRelevo(e, id, niveles) {
  const plan = planRelevo(e, id);
  if (!plan || !Number.isInteger(niveles) || niveles < 1 || niveles > plan.niveles) return false;
  const coste = niveles * relevo.precioNivel;
  if (e.oro < coste) return false;
  e.oro -= coste;
  const miembro = e.grupo.find(m => m.id === id);
  miembro.nivel += niveles;
  e.relevos ??= {};
  e.relevos[e.era] = { id, guia: plan.guia, niveles, coste, ano: e.anos };
  e.aviso = `${DATA.personajes[id].nombre} alcanza el nivel ${miembro.nivel} con las notas de ${DATA.personajes[plan.guia].nombre}. −${coste} de oro.`;
  return true;
}

export function avisoMejora(m) {
  const anos = anosHastaRetiro(m);
  if (!Number.isFinite(anos)) return '';
  return `Retiro en ${anos} ${anos === 1 ? 'año' : 'años'} · La mejora se pierde al retirarse.`;
}
