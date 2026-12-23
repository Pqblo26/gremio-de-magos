import { DATA } from './data.js';
import { CLAVE_TORRE } from './torre.js';
import { FORMAS,DIBUJOS,METALES } from './escudos.js';
import { PRUEBAS } from './pruebas.js';
import { CLAVE_RECORD_VIAJE } from './viaje.js';

const leer = clave => {
  try { return JSON.parse(localStorage.getItem(clave)) || {}; } catch { return {}; }
};

export function insignias(e,obtener = leer) {
  const hs = e.historial || [];
  const abiertas = {
    estrella:true, llama:true, hoja:true, luna:true,
    espada:hs.reduce((n,r) => n + r.g,e.tabla[0].g) >= 5,
    flor:e.encargos?.completados >= 5,
    arbol:e.aldea.fase >= 2,
    corona:hs.some(r => r.puesto === 1),
    copo:Number.isFinite(obtener(CLAVE_RECORD_VIAJE).anos),
    ojo:obtener('gremio_examen_record').pruebas >= 5,
    rayo:Object.values(obtener('gremio_semanal')).some(m => m.ganado),
    buho:(e.historial || []).reduce((n,r) => n + r.g,e.tabla[0].g) >= 25,
    lirio:e.encargos?.completados >= 15,
    halcon:(e.plantel || []).length >= 30,
    baston:obtener(CLAVE_TORRE).record >= 15,
    sol:hs.filter(r => r.puesto === 1).length >= 3,
    torre:obtener(CLAVE_TORRE).record >= 5,
  };
  return DATA.blason.simbolos.filter(x => PRUEBAS || abiertas[x.id] || e.blason?.simbolo === x.id);
}

/** Guarda el escudo. adorno: { forma, dibujo, metal, color2 }, todo opcional para las partidas de antes. */
export function personalizar(e,simbolo,color,adorno = {}) {
  const { forma,dibujo,metal,color2 } = adorno, C = DATA.blason.colores;
  if ((forma && !FORMAS.includes(forma)) || (dibujo && !DIBUJOS[dibujo]) || (metal && !METALES.includes(metal)) || (color2 && !C.includes(color2))) return false;
  if (!C.includes(color) || !insignias(e).some(i => i.id === simbolo)) return false;
  e.blason = { simbolo,color,...Object.fromEntries(Object.entries({ forma,dibujo,metal,color2 }).filter(([,v]) => v)) };
  return true;
}
