import { DATA } from './data.js';
import { rendimiento } from './obras.js';

// La fecha de liga fija la oferta. Recargar no cambia los contratos.
export function ofertas(e) {
  const fecha = (e.temporada - 1) * 30 + e.jornada;
  return [1, 2, 3].map(d => {
    const lista = DATA.encargos.filter(m => m.duracion === d);
    return lista[(Math.floor(fecha / (3 ** (d - 1))) + fecha * (d - 1)) % lista.length];
  });
}

export const ausente = (e, id) => e.mentor === id || !!e.encargos?.activo?.grupo.includes(id);
export function premio(e, m, grupo) {
  const cartas = grupo.map(id => DATA.personajes[id]);
  const bases = cartas.map(c => c.base);
  const vinculo = DATA.vinculos.find(v => bases.includes(v.a) && bases.includes(v.b));
  const rol = cartas.some(c => c.rol === m.rol);
  const edificio = 3 * e.aldea.edificios[m.edificio];
  const porcentaje = (rol ? 20 : 0) + (vinculo ? 15 : 0) + edificio;
  const total = n => Math.round(n * (100 + porcentaje) / 100);
  return { oro: total(m.oro), habitantes: total(m.habitantes) + rendimiento(e.aldea,true).regreso, rol, vinculo: vinculo?.nombre, edificio };
}

export function enviar(e, id, grupo) {
  const m = ofertas(e).find(x => x.id === id);
  if (!m || e.finTemporada || e.encargos?.activo || grupo.length !== 2 || e.plantel.length < (e.mentor ? 8 : 7) ||
      grupo.some(p => p === e.mentor || !e.plantel.includes(p) || e.titulares.includes(p)) ||
      new Set(grupo.map(p => DATA.personajes[p].base)).size !== 2) return false;
  e.encargos ??= {};
  e.encargos.activo = { id, nombre: m.nombre, grupo: [...grupo], restantes: m.duracion,
    duracion: m.duracion, ...premio(e, m, grupo) };
  return true;
}

// Cerrar una jornada es el único reloj. El pago se pacta antes de partir.
export function avanzarEncargo(e) {
  const m = e.encargos?.activo;
  if (!m || --m.restantes > 0) return null;
  e.oro += m.oro;
  e.aldea.habitantes += m.habitantes;
  e.encargos.ultimo = m;
  e.encargos.completados = (e.encargos.completados || 0) + 1;
  delete e.encargos.activo;
  return m;
}
