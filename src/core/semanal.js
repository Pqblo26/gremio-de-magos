import { DATA, esDeLaObra } from './data.js';
import { ganarCristales } from './cristales.js';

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
    for (let i = 0; i < 3; i++) oferta.push(ids.splice(Math.floor(rnd() * ids.length),1)[0]);
  }
  const formaciones = Object.keys(DATA.formaciones);
  const formacion = formaciones[Math.floor(rnd()*formaciones.length)];
  const titulares = equipoPorRol(oferta,formacion);
  return { semana, regla, oferta, formacion, titulares, cambio:LUNES + (semana + 1) * SEMANA };
}

export function equipoPorRol(oferta,formacion) {
  const libres = [...oferta];
  return DATA.formaciones[formacion].map(slot => libres.splice(libres.findIndex(id => DATA.personajes[id].rol === slot.rol),1)[0]);
}

export function configurar(d,titulares,formacion) {
  const mods = Object.fromEntries(d.oferta.map(id => [id,{ extra:{...d.regla.extra} }]));
  const bonus = { ...d.regla.bonus };
  return {
    modo:'semanal', semana:d.semana, nombre:'Tu expedición', titulares:[...titulares], formacion, mods, bonus,
    rival:{ nombre:'Los ecos', titulares:d.titulares, formacion:d.formacion, mods, bonus },
  };
}

export function marca(semana) {
  try { return JSON.parse(localStorage.getItem(CLAVE))?.[semana] || {}; } catch { return {}; }
}

export function puntuar(previo,d) {
  const regla = desafio(d.cfg.semana).regla;
  const victoria = d.fin.ganador === 'L';
  const cumple = { rapido:d.rondas <= 8, defender:d.sellos.L >= 0.75, grupo:d.stats.R.kos <= 2, sello:d.fin.motivo === 'sello' };
  const reto = victoria && cumple[regla.condicion];
  const premio = (victoria && !previo.ganado ? DATA.semanal.primera : 0) +
    (reto && !previo.reto ? DATA.semanal.extra : 0);
  const ficha = { intentos:(previo.intentos || 0) + 1, ganado:previo.ganado || victoria, reto:previo.reto || reto,
    rondas:victoria ? Math.min(previo.rondas ?? Infinity,d.rondas) : previo.rondas,
    equipo:[...d.cfg.titulares], formacion:d.cfg.formacion };
  return { ficha, premio };
}

export function registrarSemanal(d) {
  const semana = d.cfg.semana;
  const { ficha,premio } = puntuar(marca(semana),d);
  try {
    const registros = JSON.parse(localStorage.getItem(CLAVE)) || {};
    registros[semana] = ficha;
    localStorage.setItem(CLAVE,JSON.stringify(registros));
  } catch { return 'Sin almacenamiento. No se pudo registrar el desafío.'; }
  ganarCristales(premio);
  return 'Desafío semanal   ·   ' + (premio ? '+' + premio + ' cristales' : 'Intento ' + ficha.intentos) +
    (ficha.rondas ? '   ·   Récord ' + ficha.rondas + ' rondas' : '');
}
