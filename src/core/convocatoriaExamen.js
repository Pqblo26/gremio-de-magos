import { DATA, esDeLaObra } from './data.js';
import { reserva, tecnicas } from './recompensasExamen.js';

export const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
export const ROLES = ['vanguardia', 'media', 'retaguardia'];
export const codigoValido = codigo => typeof codigo === 'string' && /^[0-9]{4}$/.test(codigo);

export function convocatoria(codigo) {
  if (codigoValido(codigo)) return { codigo, simulacro:true };
  return { codigo:String(Math.floor(Math.random()*10000)).padStart(4,'0') };
}

// Secuencias separadas para que un cambio en el draft no cambie los rivales.
// Los guardados sin código siguen utilizando el azar anterior.
export function generador(e, tipo) {
  if (!codigoValido(e.codigo)) return Math.random;
  const indice = { draft:0, rival:1, fichar:2, copiar:3, alternativa:4 }[tipo];
  const ronda = tipo === 'draft' || tipo === 'alternativa' ? e.draft : e.ronda;
  let n = Number(e.codigo)*997 + indice*557 + ronda*281;
  return () => ((n = (Math.imul(n,1664525) + 1013904223) >>> 0) / 4294967296);
}

function barajar(lista, rnd) {
  const salida = [...lista];
  for (let i=salida.length-1; i>0; i--) {
    const j = Math.floor(rnd()*(i+1));
    [salida[i],salida[j]] = [salida[j],salida[i]];
  }
  return salida;
}

const azar = (lista, rnd) => lista[Math.floor(rnd()*lista.length)];
const bases = e => e.plantel.map(id => DATA.personajes[id].base);

export function bolsa(rarezas, excluirBases) {
  return Object.keys(DATA.personajes).filter(id => {
    const c = DATA.personajes[id];
    return !INICIALES.includes(id) && esDeLaObra(c) && rarezas.includes(c.rareza) && !excluirBases.includes(c.base);
  });
}

function porRol(roles, rarezas, usadas, fallback, rnd) {
  return roles.map(rol => {
    const libres = bolsa(rarezas, usadas);
    const opciones = barajar(libres.filter(id => DATA.personajes[id].rol === rol),rnd);
    const id = opciones[0] || (fallback ? azar(libres,rnd) : null) ||
      azar(bolsa(fallback || ['bronce','plata'],usadas),rnd);
    usadas.push(DATA.personajes[id].base);
    return id;
  });
}

export function aspirantes(e) {
  return porRol(ROLES, e.draft === 3 ? ['plata'] : ['bronce','plata'], bases(e), null, generador(e,'draft'));
}

export function rivalDePrueba(e) {
  const p = DATA.examen.pruebas[e.ronda];
  const rnd = generador(e,'rival');
  const roles = DATA.formaciones['2-2-1'].map(p => p.rol);
  const rival = p.fijo || {
    titulares:porRol(roles,p.rarezas,[],['bronce','plata','oro'],rnd),
    nombre:azar(DATA.examen.gremiosRivales,rnd),
    formacion:azar(Object.keys(DATA.formaciones),rnd),
  };
  return { ...rival, mods:Object.fromEntries(rival.titulares.map(id=>[id,{nivel:p.nivel}])) };
}

export function fichajes(e) {
  const rnd = generador(e,'fichar');
  const rarezas = e.ronda <= 1 ? ['bronce','plata'] : e.ronda === 2 ? ['plata','oro'] : ['plata','oro','leyenda'];
  const opciones = barajar(bolsa(rarezas,bases(e)),rnd);
  const salida = opciones.filter(id => DATA.personajes[id].rareza !== 'leyenda').slice(0,3);
  const leyenda = opciones.find(id => DATA.personajes[id].rareza === 'leyenda');
  if (leyenda && rnd() < 0.35) salida[2] = leyenda;
  return salida;
}

// Solo hechizos que alguien del grupo pueda aprender: uno que ya saben todos no es un premio.
export function copias(e) {
  const sabe = id => new Set([...DATA.personajes[id].habilidades, ...tecnicas(e, id), ...reserva(e, id)]);
  const saben = e.plantel.map(sabe);
  const habilidades = [...new Set(e.ultimoRival.titulares.flatMap(id=>DATA.personajes[id].habilidades))].filter(h => saben.some(s => !s.has(h)));
  return barajar(habilidades,generador(e,'copiar')).slice(0,3);
}
