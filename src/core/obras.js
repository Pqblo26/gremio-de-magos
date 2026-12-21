import { DATA } from './data.js';

export function puedeConstruir(e,obra) {
  const a = e.aldea;
  return !!obra && !a.construccion && !a.obras?.[obra.id] && a.fase >= obra.fase && e.oro >= obra.coste;
}

export function construir(e,id,ruta) {
  const obra = DATA.obras.find(o => o.id === id);
  if (!puedeConstruir(e,obra) || !obra.rutas.some(r => r.id === ruta)) return false;
  e.aldea.construccion = { id, ruta, restantes:obra.duracion };
  e.oro -= obra.coste;
  return true;
}

export function terminarObra(a) {
  const c = a.construccion;
  if (!c || --c.restantes > 0) return null;
  a.obras ??= {};
  a.obras[c.id] = c.ruta;
  delete a.construccion;
  return DATA.obras.find(o => o.id === c.id)?.nombre;
}

export function rendimiento(a,local) {
  const ingresos = { oro:0, habitantes:0, regreso:0 };
  for (const obra of DATA.obras) {
    const ruta = obra.rutas.find(r => r.id === a.obras?.[obra.id]);
    if (!ruta || (ruta.local !== undefined && ruta.local !== local)) continue;
    for (const k of Object.keys(ingresos)) ingresos[k] += ruta[k] || 0;
  }
  return ingresos;
}
