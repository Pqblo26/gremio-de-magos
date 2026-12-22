import { DATA } from './data.js';
import { CLAVE_TORRE } from './torre.js';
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
    torre:obtener(CLAVE_TORRE).record >= 5,
  };
  return DATA.blason.simbolos.filter(x => abiertas[x.id] || e.blason?.simbolo === x.id);
}

export function personalizar(e,simbolo,color) {
  if (!DATA.blason.colores.includes(color) || !insignias(e).some(i => i.id === simbolo)) return false;
  e.blason = { simbolo,color };
  return true;
}
