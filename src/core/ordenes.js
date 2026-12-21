import { DATA } from './data.js';

export const estilo = ordenes => DATA.ordenes.estilos.find(x => x.id === ordenes?.estilo) || DATA.ordenes.estilos[0];

export function preferidos(validos,orden) {
  if (!orden || orden === 'mixto') return validos;
  const unidades = validos.filter(o => !o.sello);
  if (!unidades.length) return validos;
  if (orden === 'sello' && validos.some(o => o.sello)) return validos.filter(o => o.sello);
  if (orden === 'sello' || orden === 'apoyos') {
    const rol = orden === 'sello' ? 'vanguardia' : 'retaguardia';
    const fila = unidades.filter(o => o.rol === rol);
    return fila.length ? fila : validos;
  }
  if (orden === 'heridos' || orden === 'magia') {
    const prioridad = u => orden === 'heridos' ? 1 - u.vida/u.vidaMax : u.poder;
    const max = Math.max(...unidades.map(prioridad));
    return unidades.filter(o => prioridad(o) === max);
  }
  return validos;
}
