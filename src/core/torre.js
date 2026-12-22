import { DATA, esDeLaObra } from './data.js';

const T = DATA.torre;
export const CLAVE_TORRE = 'gremio_torre';
export const esJefe = piso => piso % T.intervalo === 0;
const tomar = (lista,azar) => lista.splice(Math.floor(azar()*lista.length),1)[0];

function enemigo(piso,sala,azar) {
  const vuelta = T.intervalo*T.jefes.length;
  const previos = piso-1;
  const nivel = T.nivelInicial + Math.floor(Math.min(previos,vuelta)/T.pisosPorNivel +
    Math.max(0,previos-vuelta)/T.pisosPorNivelTrasVuelta);
  const formacion = sala.formacion || tomar(Object.keys(DATA.formaciones),azar);
  const rangos = piso < T.desdeOro ? ['bronce','plata'] : piso < T.desdeLeyenda ? ['plata','oro'] : ['oro','leyenda'];
  const libres = Object.keys(DATA.personajes).filter(id => !id.endsWith('_inicio') && esDeLaObra(DATA.personajes[id]));
  const titulares = sala.cartas || DATA.formaciones[formacion].map(slot => {
    const rol = libres.filter(id => DATA.personajes[id].rol === slot.rol);
    const pool = rol.filter(id => rangos.includes(DATA.personajes[id].rareza));
    const id = tomar(pool.length ? pool : rol.length ? rol : libres,azar);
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
  const extra = {...g.extra};
  let sello = 100, coste = 100, nivel = g.nivel || 0;
  for (const r of T.reliquias) {
    const n = copias(e,r);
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
  e.botin = [];
  completarBotin(e,azar);
  e.fase = 'botin';
}

export function recoger(e,id,azar = Math.random) {
  if (e.fase !== 'botin' || !e.botin.includes(id)) return false;
  const r = T.reliquias.find(r => r.id === id);
  if (!admisible(e,r)) return false;
  if (r.cura) e.intentos = Math.min(T.vidas,e.intentos+r.cura);
  else e.reliquias[id] = copias(e,r) + 1;
  e.piso++;
  delete e.botin;
  preparar(e,azar);
  return true;
}

function copias(e,r) {
  const n = e.reliquias?.[r.id];
  return Number.isSafeInteger(n) && n>0 ? Math.min(n,r.max ?? Infinity) : 0;
}

function admisible(e,r) {
  return r && (!r.jefe || esJefe(e.piso)) && (!r.cura || e.intentos<T.vidas) &&
    (!r.max || copias(e,r)<r.max);
}

function completarBotin(e,azar) {
  const opciones = T.reliquias.filter(r=>admisible(e,r));
  const guardado = Array.isArray(e.botin) ? e.botin : [];
  e.botin = [...new Set(guardado.filter(id=>opciones.some(r=>r.id===id)))].slice(0,3);
  const jefe = opciones.find(r=>r.jefe);
  if (jefe && !e.botin.includes(jefe.id) && e.botin.length<3) e.botin.push(jefe.id);
  const pool = opciones.filter(r=>!e.botin.includes(r.id));
  while (pool.length && e.botin.length<3) e.botin.push(tomar(pool,azar).id);
}

// Conserva las rutas y el botín ya sorteados. Una pelea iniciada debe tener
// resultado al volver. El resultado pendiente de la pantalla final tiene prioridad.
export function reanudarTorre(partida,data,azar = Math.random) {
  const e = partida.actual;
  if (!e || e.fase==='fin') return;
  if (!T.grupos[e.grupo] || !Number.isInteger(e.piso) || e.piso<1) {
    delete partida.actual;
    return;
  }
  e.rondas ??= 0;
  e.derrotas ??= 0;
  e.reliquias ??= {};
  e.intentos = Math.min(e.intentos ?? T.vidas,T.vidas);
  for (const r of T.reliquias) if (Object.hasOwn(e.reliquias,r.id)) e.reliquias[r.id] = copias(e,r);
  if (e.intentos<=0) e.fase='fin';
  if (e.fase==='combate') {
    delete e.cortes;
    resultadoTorre(e,data?.resultado || 'R',data?.rondas,azar);
  }
  if (e.fase==='botin') completarBotin(e,azar);
  else if (e.fase!=='fin') {
    const valido = r=>Array.isArray(r?.titulares) && r.titulares.length===5 &&
      r.titulares.every(id=>DATA.personajes[id]) && DATA.formaciones[r.formacion];
    if (!Array.isArray(e.rivales) || !e.rivales.length || !e.rivales.every(valido)) preparar(e,azar);
    if (!e.rivales[e.puerta]) e.puerta=0;
    e.fase='puertas';
  }
  partida.record = Math.max(partida.record || 0,e.piso-(e.fase==='botin' ? 0 : 1));
}
