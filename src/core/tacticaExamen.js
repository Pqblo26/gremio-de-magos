import { DATA } from './data.js';
import { multEscuela } from '../battle/rules.js';

// El motor coloca al primero del rol solicitado o, en su defecto, al primero libre.
export function analizarEquipo(ids, formacion, rivales) {
  const libres = [...ids];
  const bases = ids.map(id => DATA.personajes[id].base);
  const vinculos = DATA.vinculos.filter(v => bases.includes(v.a) && bases.includes(v.b));
  const filas = DATA.formaciones[formacion].map(({ rol }) => {
    const pos = libres.findIndex(id => DATA.personajes[id].rol === rol);
    const [id] = libres.splice(Math.max(0, pos), 1);
    const c = DATA.personajes[id];
    const ventaja = rivales.filter(r => multEscuela(c.escuela, DATA.personajes[r].escuela) > 1);
    const aliados = ids.filter(t => vinculos.some(v => {
      const base = DATA.personajes[t].base;
      return (v.a === c.base && v.b === base) || (v.b === c.base && v.a === base);
    }));
    return { id, rol, fuera: c.rol !== rol, ventaja, aliados };
  });
  return { filas, vinculos, fuera: filas.filter(f => f.fuera).length };
}

export function apoyoDe(id) {
  return DATA.examen.apoyos[DATA.personajes[id]?.rol];
}

export function puedenPracticar(e, apoyo = e.apoyo, ids = e.titulares) {
  return !!apoyo && e.plantel.includes(apoyo) && !ids.includes(apoyo) &&
    e.plantel.some(id => e.mods[id]?.habilidades);
}

export function practicaActiva(e) {
  if (puedenPracticar(e)) return DATA.examen.practicas.find(p => p.id === e.practica);
}

export function aplicarEquipo(e, ids, formacion, apoyo = null, practica = null) {
  if (e.fase !== 'hub' || !Object.hasOwn(DATA.formaciones, formacion)) return false;
  if (ids.length !== 5 || new Set(ids).size !== 5 || !ids.every(id => e.plantel.includes(id))) return false;
  if (apoyo && (!e.plantel.includes(apoyo) || ids.includes(apoyo))) return false;
  if (practica && (!puedenPracticar(e,apoyo,ids) || !DATA.examen.practicas.some(p=>p.id===practica))) return false;
  if (practica) e.practica = practica;
  else delete e.practica;
  if (apoyo) e.apoyo = apoyo;
  else delete e.apoyo;
  e.titulares = [...ids];
  e.formacion = formacion;
  return true;
}

export function resolverEnsayo(e, resultado) {
  if (!e.ensayo || e.fase !== 'combate') return false;
  delete e.ensayo;
  e.fase = 'hub';
  const resumen = { L: 'Victoria', R: 'Derrota', empate: 'Empate' };
  e.aviso = (resumen[resultado] || 'Interrupción') + ' en el ensayo. Sin coste ni premios.';
  return true;
}

// El cambio desde la preparación quita al saliente y añade al entrante al final.
export function compararPuestos(e, id, formacion) {
  return e.titulares.map(sale => {
    const ids = [...e.titulares.filter(t => t !== sale),id];
    const plan = analizarEquipo(ids,formacion,[]);
    return { fuera:plan.fuera, vinculos:plan.vinculos.length };
  });
}
