import { DATA, esDeLaObra } from './data.js';
import { ganarCristales } from './cristales.js';
import { premiar } from './progreso.js';

const CLAVE = 'gremio_semanal';
const LUNES = Date.UTC(1970,0,5);
const SEMANA = 7 * 86400000;
export const semanaActual = (fecha = Date.now()) => Math.floor((fecha - LUNES) / SEMANA);

function generador(semana) {
  let n = 100003 + semana * 7919;
  return () => (n = n * 48271 % 2147483647) / 2147483647;
}

// Mismo sorteo para todos. El adversario usa cinco de los nueve préstamos,
// así que siempre se puede igualar su equipo sin depender de una colección.
export function desafio(semana = semanaActual()) {
  const rnd = generador(semana);
  const reglas = DATA.semanal.reglas;
  const regla = reglas[semana % reglas.length];
  const cartas = Object.keys(DATA.personajes).filter(id =>
    esDeLaObra(DATA.personajes[id]) && !id.endsWith('_inicio')).sort();
  const oferta = [];
  for (const rol of ['vanguardia','media','retaguardia']) {
    const ids = cartas.filter(id => DATA.personajes[id].rol === rol);
    for (let i = 0; i < 3 && ids.length; i++) oferta.push(ids.splice(Math.floor(rnd() * ids.length),1)[0]);
  }
  const libres = cartas.filter(id=>!oferta.includes(id));
  while (oferta.length<9 && libres.length) oferta.push(libres.splice(Math.floor(rnd()*libres.length),1)[0]);
  const formaciones = Object.keys(DATA.formaciones);
  const formacion = formaciones[Math.floor(rnd()*formaciones.length)];
  const titulares = equipoPorRol(oferta,formacion);
  return { semana, regla, oferta, formacion, titulares, cambio:LUNES + (semana + 1) * SEMANA };
}

export function equipoPorRol(oferta,formacion) {
  const libres = [...new Set(oferta)].filter(id=>DATA.personajes[id]);
  return DATA.formaciones[formacion].flatMap(slot => {
    const i = libres.findIndex(id => DATA.personajes[id].rol === slot.rol);
    return libres.splice(i<0 ? 0 : i,1);
  });
}

function valido(d,ids) {
  return Array.isArray(ids) && ids.length===5 && new Set(ids).size===5 && ids.every(id=>d.oferta.includes(id));
}

export function recuperarEquipo(d,m) {
  return valido(d,m.equipo) ? [...m.equipo] : [...d.titulares];
}

export function extraEcos(d) {
  const extra = {...d.regla.extra};
  for (const [k,v] of Object.entries(DATA.semanal.refuerzo)) extra[k]=(extra[k] || 0)+v;
  return extra;
}

export function configurar(d,titulares,formacion) {
  if (!valido(d,titulares) || !Object.hasOwn(DATA.formaciones,formacion)) return null;
  const mods = Object.fromEntries(d.oferta.map(id => [id,{ extra:{...d.regla.extra} }]));
  const bonus = { ...d.regla.bonus };
  const ecos = Object.fromEntries(d.titulares.map(id=>[id,{extra:extraEcos(d)}]));
  return {
    modo:'semanal', semana:d.semana, nombre:'Tu expedición', titulares:[...titulares], formacion, mods, bonus,
    rival:{ nombre:'Los ecos', titulares:d.titulares, formacion:d.formacion, mods:ecos, bonus },
  };
}

function registros() {
  const datos = JSON.parse(localStorage.getItem(CLAVE)) || {};
  return typeof datos==='object' && !Array.isArray(datos) ? datos : {};
}

export function marca(semana) {
  try { return registros()[semana] || {}; } catch { return {}; }
}

// Se cuenta al entrar para que cerrar una pelea no borre el intento.
// No se limita el número de partidas ni se cambia el premio de la semana.
export function iniciarSemanal(cfg) {
  try {
    const datos = registros();
    const anterior = datos[cfg.semana] || {};
    const intento = (anterior.intentos || 0)+1;
    datos[cfg.semana] = {...anterior,intentos:intento,equipo:cfg.titulares,formacion:cfg.formacion};
    localStorage.setItem(CLAVE,JSON.stringify(datos));
    cfg.intento = intento;
  } catch { cfg.sinRegistro = true; }
  return cfg;
}

export function puntuar(previo,d) {
  const regla = desafio(d.cfg.semana).regla;
  const victoria = d.fin.ganador === 'L';
  const cumple = { rapido:d.rondas <= 8, defender:d.sellos.L >= 0.75, grupo:d.stats.R.kos <= 2, sello:d.fin.motivo === 'sello' };
  const reto = victoria && cumple[regla.condicion];
  const premio = (victoria && !previo.ganado ? DATA.semanal.primera : 0) +
    (reto && !previo.reto ? DATA.semanal.extra : 0);
  const ficha = { intentos:d.cfg.intento ?? ((previo.intentos || 0) + 1), ganado:previo.ganado || victoria, reto:previo.reto || reto,
    rondas:victoria ? Math.min(previo.rondas ?? Infinity,d.rondas) : previo.rondas,
    equipo:[...d.cfg.titulares], formacion:d.cfg.formacion };
  return { ficha, premio };
}

export function registrarSemanal(d) {
  const semana = d.cfg.semana;
  if (d.cfg.sinRegistro) return 'Sin almacenamiento. No se pudo registrar el desafío.';
  let ficha, premio, previa;
  try {
    const datos = registros();
    previa = datos[semana] || {};
    const intento = d.cfg.intento;
    if (intento && (intento > previa.intentos || intento <= (previa.ultimoCierre || 0)))
      return 'Desafío semanal   ·   Intento ya registrado';
    ({ficha,premio} = puntuar(previa,d));
    if (intento) {
      ficha.ultimoCierre = intento;
      ficha.intentos = previa.intentos;
    }
    datos[semana] = ficha;
    localStorage.setItem(CLAVE,JSON.stringify(datos));
  } catch { return 'Sin almacenamiento. No se pudo registrar el desafío.'; }
  ganarCristales(premio);
  // La experiencia va con los mismos premios, así que también se cobra una vez por semana.
  const X = DATA.progreso.exp.semanal, exp = (ficha.ganado && !previa.ganado ? X.victoria : 0) + (ficha.reto && !previa.reto ? X.reto : 0);
  const gremio = exp ? premiar({ exp }) : [];
  return 'Desafío semanal   ·   ' + (premio ? ['+' + premio + ' cristales',...gremio].join('   ·   ') : 'Intento ' + ficha.intentos) +
    (ficha.rondas ? '   ·   Récord ' + ficha.rondas + (ficha.rondas === 1 ? ' ronda' : ' rondas') : '');
}
