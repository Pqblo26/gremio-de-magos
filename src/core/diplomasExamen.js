import { DATA } from './data.js';
import { aciertos } from './oralExamen.js';

export const diplomas = [
  ...DATA.examen.diplomas,
  ...DATA.examen.honor.map(h => ({
    id: h.id, nombre: h.distincion, texto: 'Vence en el duelo de honor «' + h.nombre + '».', icono: 'liga',
  })),
];

export function obtenidos(e) {
  const ids = [];
  if (aciertos(e) === DATA.examen.oral.length) ids.push('oral');
  if (Object.keys(e.meritos || {}).length === DATA.examen.retos.length) ids.push('merito');
  if (e.ganado) {
    ids.push(e.inicial);
    if (e.vidas > 0) ids.push('invicto');
    if (!e.usados?.length) ids.push('austero');
    const miembros = Object.values(e.mods);
    if (e.plantel.length > 5 && miembros.some(m => m.habilidades) && miembros.some(m => m.nivel > 0)) ids.push('versatil');
    if (e.honor?.resultado === 'L') ids.push(e.honor.id);
  }
  return ids;
}

// El récord anterior solo permite deducir el inicial de un aprobado.
export function expediente(anterior, e) {
  const rec = { ...anterior };
  const ids = new Set(rec.diplomas || []);
  if (rec.pruebas === DATA.examen.pruebas.length && rec.inicial) ids.add(rec.inicial);
  if (e) {
    if (rec.pruebas == null || e.ronda > rec.pruebas) {
      rec.pruebas = e.ronda;
      rec.inicial = e.inicial;
    }
    for (const id of obtenidos(e)) ids.add(id);
  }
  return { ...rec, diplomas: [...ids] };
}
