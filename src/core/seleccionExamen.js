import { DATA, esDeLaObra } from './data.js';

export function candidatos(e, indice) {
  if (e.fase !== 'draft' || e.alternativa || !e.ofertas?.[indice]) return [];
  const rol = DATA.personajes[e.ofertas[indice]].rol;
  const ocupadas = new Set([...e.plantel,...e.ofertas].map(id => DATA.personajes[id].base));
  const rarezas = e.draft === 3 ? ['plata'] : ['bronce','plata'];
  return Object.keys(DATA.personajes).filter(id => {
    const c = DATA.personajes[id];
    return esDeLaObra(c) && !id.endsWith('_inicio') && c.rol === rol &&
      rarezas.includes(c.rareza) && !ocupadas.has(c.base);
  });
}

export function buscarAlternativa(e, indice, rnd = Math.random) {
  const opciones = candidatos(e,indice);
  if (!opciones.length) return false;
  e.alternativa = { draft:e.draft, indice, reserva:e.ofertas[indice] };
  e.ofertas[indice] = opciones[Math.floor(rnd()*opciones.length)];
  return true;
}

export function alternar(e, indice) {
  const a = e.alternativa;
  if (e.fase !== 'draft' || !a || a.draft !== e.draft || a.indice !== indice) return false;
  [a.reserva, e.ofertas[indice]] = [e.ofertas[indice], a.reserva];
  return true;
}

export function afinidades(plantel, id) {
  const base = DATA.personajes[id].base;
  return plantel.filter(t => {
    const otro = DATA.personajes[t].base;
    return DATA.vinculos.some(v => (v.a === base && v.b === otro) || (v.a === otro && v.b === base));
  });
}
