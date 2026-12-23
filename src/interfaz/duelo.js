// Duelo de exhibición: dos grupos cerrados, en el mismo ordenador o contra la IA. No da premios.
import { ico, t, cromo, encuadre, conVentana } from './capa.js';
import { pintarModo } from './marco.js';
import { DATA, media } from '../core/data.js';
import { abrirFicha } from '../core/ficha.js';

const GRUPOS = [...DATA.torre.grupos, ...DATA.torre.jefes];
const REGLAS = [
  ['liga', 'Cómo se gana', 'Rompe el sello rival o deja fuera de combate a sus cinco. El sello solo se puede atacar cuando ha caído toda su vanguardia. A las 30 rondas gana quien esté más entero.'],
  ['espadas', 'Cada ronda', 'Eliges qué hace cada uno y luego actúan por orden de velocidad. Cuerpo a cuerpo solo se llega a la primera fila; la magia alcanza a cualquiera.'],
  ['baston', 'Maná y escuelas', 'Los hechizos gastan maná y tienen recarga. Ocultar el maná lo recupera antes y tu siguiente hechizo pega más. Cada escuela tiene ventaja sobre otra.'],
  ['corona', 'Firma', 'Cuando se llena la Resonancia del gremio, uno de los tuyos puede usar su técnica especial.'],
  ['entreno', 'Teclado', 'Flechas para moverte, Intro para elegir y Esc para volver. El turno automático deja elegir a la IA por los que falten.'],
];

export function mostrarDuelo(s, d, { quieta = false } = {}) {
  const { pares, local, ayuda } = d, re = (x) => mostrarDuelo(s, { ...d, ...x }, { quieta: true });
  const lado = (k) => {
    const g = GRUPOS[pares[k]], ms = g.cartas.map((id) => media(DATA.personajes[id].stats));
    return `<div class="panel bando6 ${k ? 'der' : ''}"><div class="ventana4">${encuadre(g.cartas[0])}</div><div class="que3"><small>${k ? (local ? 'Jugador 2' : 'Rival de práctica') : 'Jugador 1'}</small>
      <div class="fila3 gira6"><button class="btn chico" data-a="grupo:${k}/-1" aria-label="Grupo anterior">‹</button><b class="t">${t(g.nombre)}</b><button class="btn chico" data-a="grupo:${k}/1" aria-label="Grupo siguiente">›</button></div>
      <i>Formación ${g.formacion}, media ${Math.round(ms.reduce((a, b) => a + b, 0) / 5)}</i></div><div class="caras3">${g.cartas.map((id, i) => cromo(s, id, ms[i], 9, `data-a="ficha:${id}"`)).join('')}</div></div>`;
  };
  pintarModo(s, 'Duelo de exhibición', [], `<div class="fila3"><button class="btn chico ${local ? 'oro' : ''}" data-a="local:1">Dos jugadores</button><button class="btn chico ${local ? '' : 'oro'}" data-a="local:">Contra la IA</button><p class="panel nota3">${local ? 'Compartid la pantalla por turnos. Las órdenes se ocultan hasta que los dos hayáis elegido.' : 'Practica contra cualquiera de los seis grupos.'}</p><button class="btn chico azu" data-a="ayuda">${ayuda ? 'Ver los equipos' : 'Cómo se juega'}</button></div>
    ${ayuda ? `<div class="apartados5">${REGLAS.map(([i, n, x]) => `<div class="panel">${ico(i, 6)}<span><b class="t">${n}</b><p>${x}</p></span></div>`).join('')}</div>` : `<div class="bandos6">${lado(0)}<b class="tit">VS</b>${lado(1)}</div>`}
    <div class="panel pie4"><p>Los duelos no dan premios ni cambian nada en tu gremio. Podéis usar el mismo grupo.</p><button class="btn ver" data-a="jugar">Comenzar duelo</button></div>`, {
    quieta, clase: 'viaje4 duelo6', acciones: {
      local: (v) => re({ local: !!v, ayuda: false }), ayuda: () => re({ ayuda: !ayuda }), ficha: (id) => conVentana(() => abrirFicha(s, id, { tiene: true })),
      grupo: (a) => { const [k, dir] = a.split('/').map(Number), p = [...pares]; p[k] = (p[k] + dir + GRUPOS.length) % GRUPOS.length; re({ pares: p }); },
      jugar: () => {
        const eq = (n, nombre) => ({ nombre, titulares: [...GRUPOS[n].cartas], formacion: GRUPOS[n].formacion });
        s.scene.start('TurnBattle', { modo: 'duelo', local, indices: pares, ...eq(pares[0], 'Jugador 1'), rival: eq(pares[1], local ? 'Jugador 2' : GRUPOS[pares[1]].nombre) });
      },
    },
  });
}
