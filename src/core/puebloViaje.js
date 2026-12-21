import { DATA } from './data.js';
import pueblos from '../data/puebloViaje.json';
import { completarTitulares, pasarAnos, subirXp, INTENTOS, nivelEdad, modsGrupo } from './viaje.js';

const ruta = ['fragua', 'escuela', 'muralla', 'refugio'];

export function encuentro(e) {
  return pueblos[ruta[e.era]];
}

export function decisionPueblo(e) {
  // La primera versión de V01 ofrecía la fragua en las cuatro eras.
  const anterior = e.fragua?.[e.era];
  if (anterior != null) return { opcion: pueblos.fragua.opciones[anterior] };
  const registro = e.pueblos?.[e.era];
  if (registro) return { opcion: encuentro(e).opciones[registro.indice], id: registro.id };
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
  if (o.xp && (miembro ? miembro.nivel >= 6 : e.grupo.every(m => m.nivel >= 6))) return 'Nivel máximo alcanzado.';
  return '';
}

// La previsión usa exactamente las reglas de retiro y declive del viaje.
export function preverEdad(e, anos) {
  const copia = { anos: e.anos, grupo: e.grupo.map(m => ({ ...m })), titulares: [...e.titulares], retirados: [], recuerdos: [] };
  pasarAnos(copia, anos);
  return e.grupo.map(m => {
    const futuro = copia.grupo.find(x => x.id === m.id);
    if (!futuro) return 'Se retira';
    if (nivelEdad(futuro) < nivelEdad(m)) return '−1 nivel por edad';
    return '';
  });
}

export function elegirPueblo(e, indice, id) {
  if (e.fase !== 'pueblo' || decisionPueblo(e) || !Number.isInteger(indice)) return false;
  const o = encuentro(e)?.opciones[indice];
  const miembro = e.grupo.find(m => m.id === id);
  if (!o || (o.individual && !miembro) || impedimento(e, o, miembro)) return false;
  e.oro += o.oro || 0;
  e.intentos += o.intentos || 0;
  const frases = pasarAnos(e, o.anos || 0);
  const afectados = o.individual ? [miembro] : e.grupo;
  if (o.xp) subirXp(e, afectados.map(m => m.id), o.xp);
  for (const m of afectados) {
    for (const [k, n] of Object.entries(o.extra || {})) m.extra[k] = (m.extra[k] || 0) + n;
  }
  completarTitulares(e);
  e.pueblos ??= {};
  e.pueblos[e.era] = o.individual ? { indice, id } : { indice };
  e.aviso = [o.nombre + ' · ' + efectoPueblo(o), ...frases.slice(1)].join(' ');
  return true;
}

export function resumenMejora(e, m, o) {
  if (o.xp) {
    const copia = { ...m };
    subirXp({ grupo: [copia] }, [m.id], o.xp);
    return `Nivel ${m.nivel} → ${copia.nivel} · XP ${m.xp} → ${copia.xp}`;
  }
  const { extra } = modsGrupo(e)[m.id];
  return Object.entries(o.extra).map(([k, n]) => {
    const valor = DATA.personajes[m.id].stats[k] + (extra[k] || 0);
    return `${k} ${valor} → ${valor + n}`;
  }).join(' · ');
}
