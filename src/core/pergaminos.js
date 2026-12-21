import { DATA } from './data.js';

export const pergamino = e => DATA.pergaminos.find(p => p.id === e.pergamino && !e.usados?.includes(p.id));

export function equipar(e,id) {
  if (e.fase !== 'hub' || (id && (!DATA.pergaminos.some(p => p.id === id) || e.usados?.includes(id)))) return false;
  e.pergamino = id;
  return true;
}

export function efectosExamen(e) {
  const p = pergamino(e);
  if (!p?.extra) return { mods:e.mods, bonus:p?.bonus };
  const mods = { ...e.mods };
  for (const id of e.plantel) {
    const extra = { ...mods[id]?.extra };
    for (const [k,v] of Object.entries(p.extra)) extra[k] = (extra[k] || 0) + v;
    mods[id] = { ...mods[id], extra };
  }
  return { mods };
}

// Interrumpir la batalla o empatar conserva el pergamino elegido.
export function consumir(e,res) {
  const p = pergamino(e);
  if (!p || (res !== 'L' && res !== 'R')) return;
  e.usados ??= [];
  e.usados.push(p.id);
  delete e.pergamino;
}
