import { DATA } from './data.js';
import { multEscuela, TEC, TECNICAS } from '../battle/rules.js';

export const aciertos = e => Object.values(e.oral || {}).filter(r => r.correcta).length;
export const minimoOral = DATA.examen.honor.find(h => h.aciertos).aciertos;

// El rival ya sorteado fija la pregunta sin consumir azar de fichajes ni combates.
export function pregunta(e) {
  const modelo = DATA.examen.oral[e.ronda];
  const grupo = e.ultimoRival.titulares;
  const semilla = [...[e.inicial,...grupo,e.ronda,e.codigo || ''].join('/')].reduce((n,c) => (n*31+c.charCodeAt(0)) >>> 0, 0);
  let rival, opciones, solucion, pista;
  if (modelo.tipo === 'ataque' || modelo.tipo === 'defensa') {
    const escuelas = DATA.escuelas.escuelas;
    const objetivo = DATA.personajes[grupo[semilla % grupo.length]].escuela;
    const valida = id => modelo.tipo === 'ataque' ? multEscuela(id,objetivo)>1 : multEscuela(objetivo,id)<1;
    const ids = Object.keys(escuelas);
    const correctas = ids.filter(valida);
    const otras = ids.filter(id => id !== objetivo && !valida(id));
    const correcta = correctas[semilla % correctas.length];
    rival = escuelas[objetivo].nombre;
    solucion = escuelas[correcta].nombre;
    opciones = [correcta, otras[semilla % otras.length], otras[(semilla+1) % otras.length]].map(id=>escuelas[id].nombre);
  } else {
    const tri = modelo.tipo === 'cadena' ? (semilla%2 ? 'A' : 'B') : e.ronda === 0 ? 'A' : 'B';
    const grupo = TECNICAS.filter(t => t.tri === tri);
    const tecnica = grupo[semilla % grupo.length];
    rival = tecnica.nombre;
    pista = TEC[tecnica.gana].nombre;
    solucion = TEC[tecnica.pierde].nombre;
    opciones = grupo.map(t=>t.nombre);
  }
  const rotacion = (semilla >>> 8) % opciones.length;
  opciones = [...opciones.slice(rotacion),...opciones.slice(0,rotacion)];
  const completar = texto => texto.replace('{rival}',rival).replace('{solucion}',solucion).replace('{pista}',pista);
  return { titulo:modelo.nombre, texto:completar(modelo.enunciado), opciones,
    solucion, explicacion:completar(modelo.explicacion), rival, pista };
}

export function responder(e, opcion) {
  if (e.fase !== 'hub' || e.oral?.[e.ronda] || !DATA.examen.oral[e.ronda]) return false;
  const q = pregunta(e);
  if (!q.opciones.includes(opcion)) return false;
  e.oral ??= {};
  e.oral[e.ronda] = { opcion, correcta:opcion === q.solucion, texto:q.texto, explicacion:q.explicacion };
  return true;
}
