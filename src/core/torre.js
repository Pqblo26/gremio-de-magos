import { DATA, esDeLaObra } from './data.js';

const T = DATA.torre;
export const CLAVE_TORRE = 'gremio_torre';
export const esJefe = piso => piso % T.intervalo === 0;
const tomar = (lista,azar) => lista.splice(Math.floor(azar()*lista.length),1)[0];

function enemigo(piso,sala,azar) {
  const nivel = Math.floor((piso - 1)/3);
  const formacion = sala.formacion || tomar(Object.keys(DATA.formaciones),azar);
  const rangos = piso < 3 ? ['bronce','plata'] : piso < 7 ? ['plata','oro'] : ['oro','leyenda'];
  const libres = Object.keys(DATA.personajes).filter(id => !id.endsWith('_inicio') && esDeLaObra(DATA.personajes[id]));
  const titulares = sala.cartas || DATA.formaciones[formacion].map(slot => {
    const rol = libres.filter(id => DATA.personajes[id].rol === slot.rol);
    const pool = rol.filter(id => rangos.includes(DATA.personajes[id].rareza));
    const id = tomar(pool.length ? pool : rol,azar);
    libres.splice(libres.indexOf(id),1);
    return id;
  });
  const mods = Object.fromEntries(titulares.map(id => [id,{nivel,extra:{...sala.extra}}]));
  return { nombre:sala.nombre, texto:sala.texto, formacion, titulares, mods, bonus:sala.bonus, nivel };
}

function preparar(e,azar) {
  e.fase = 'puertas';
  const salas = [...T.salas];
  e.rivales = esJefe(e.piso)
    ? [enemigo(e.piso,T.jefes[(e.piso/T.intervalo - 1)%T.jefes.length],azar)]
    : [enemigo(e.piso,tomar(salas,azar),azar),enemigo(e.piso,tomar(salas,azar),azar)];
  e.puerta = 0;
}

export function torreNueva(grupo,azar = Math.random) {
  const e = { grupo, piso:1, intentos:T.vidas, reliquias:{}, derrotas:0, rondas:0 };
  preparar(e,azar);
  return e;
}

export function configurarTorre(e,simular = false) {
  const g = T.grupos[e.grupo];
  const extra = {};
  let sello = 100, coste = 100, nivel = 0;
  for (const r of T.reliquias) {
    const n = e.reliquias[r.id] || 0;
    for (const [k,v] of Object.entries(r.extra || {})) extra[k] = (extra[k] || 0) + v*n;
    sello += n*(r.sello || 0);
    coste -= n*(r.coste || 0);
    nivel += n*(r.nivel || 0);
  }
  const mods = Object.fromEntries(g.cartas.map(id => {
    const stats = DATA.personajes[id].stats;
    const ajustes = Object.fromEntries(Object.entries(extra).map(([k,v]) => [k,Math.max(1-stats[k],v)]));
    return [id,{ nivel, extra:ajustes }];
  }));
  return { modo:'torre', simular, nombre:g.nombre, titulares:g.cartas, formacion:g.formacion, mods,
    bonus:{ sello:sello/100,coste:coste/100 }, rival:e.rivales[e.puerta],
    musica:esJefe(e.piso) ? 'jefe' : 'combate', arena:{fase:Math.min(5,Math.floor(e.piso/T.intervalo))} };
}

export function resultadoTorre(e,res,rondas,azar = Math.random) {
  if (e.fase !== 'combate') return;
  e.rondas += rondas || 0;
  if (res !== 'L') {
    e.derrotas++;
    e.intentos--;
    e.fase = e.intentos ? 'puertas' : 'fin';
    return;
  }
  const pool = T.reliquias.filter(r => !r.jefe && (!r.max || (e.reliquias[r.id] || 0) < r.max) &&
    (!r.cura || e.intentos < T.vidas));
  e.botin = esJefe(e.piso) ? [T.reliquias.find(r => r.jefe).id] : [];
  while (e.botin.length < 3) e.botin.push(tomar(pool,azar).id);
  e.fase = 'botin';
}

export function recoger(e,id,azar = Math.random) {
  if (e.fase !== 'botin' || !e.botin.includes(id)) return false;
  const r = T.reliquias.find(r => r.id === id);
  if (r.cura) e.intentos = Math.min(T.vidas,e.intentos+r.cura);
  else e.reliquias[id] = (e.reliquias[id] || 0) + 1;
  e.piso++;
  delete e.botin;
  preparar(e,azar);
  return true;
}
