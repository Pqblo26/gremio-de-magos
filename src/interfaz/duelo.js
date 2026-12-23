// Duelo de exhibición: dos grupos cerrados, en el mismo ordenador o contra la IA. No da premios.
import { ico, t } from './capa.js';
import { tablero, enPuestos, miniFormacion } from './estampa.js';
import { pintarModo } from './marco.js';
import { DATA, media } from '../core/data.js';
import { abrirFicha } from './ventana.js';

const GRUPOS = [...DATA.torre.grupos, ...DATA.torre.jefes];
const REGLAS = [
  ['liga', 'Cómo se gana', 'Rompe el sello rival o deja fuera de combate a sus cinco. El sello solo se puede atacar cuando ha caído toda su vanguardia. A las 30 rondas gana quien esté más entero.'],
  ['espadas', 'Cada ronda', 'Eliges qué hace cada uno y luego actúan por orden de velocidad. Cuerpo a cuerpo solo se llega a la primera fila; la magia alcanza a cualquiera.'],
  ['baston', 'Maná y escuelas', 'Los hechizos gastan maná y tienen recarga. Ocultar el maná lo recupera antes y tu siguiente hechizo pega más. Cada escuela tiene ventaja sobre otra.'],
  ['corona', 'Ulti', 'Cuando se llena la Resonancia del gremio, uno de los tuyos puede usar su técnica especial.'],
  ['entreno', 'Teclado', 'Flechas para moverte, Intro para elegir y Esc para volver. El turno automático deja elegir a la IA por los que falten.'],
];

export function mostrarDuelo(s, d, { quieta = false } = {}) {
  const { pares, local, ayuda } = d, re = (x) => mostrarDuelo(s, { ...d, ...x }, { quieta: true });
  const med = (id) => media(DATA.personajes[id].stats), gr = pares.map((n) => GRUPOS[n]);
  const gente = (k) => enPuestos(gr[k].cartas, gr[k].formacion, (id) => ({ media: med(id), a: `ficha:${id}` }));
  const lado = (k) => `<div class="placa11 ${k ? 'der' : ''}"><button class="btn" data-a="grupo:${k}/-1" aria-label="Grupo anterior">‹</button><span><small>${k ? (local ? 'Jugador 2' : 'Rival de práctica') : 'Jugador 1'}</small><b class="t">${t(gr[k].nombre)}</b></span>${miniFormacion(gr[k].formacion)}<strong class="t">${Math.round(gr[k].cartas.reduce((a, id) => a + med(id), 0) / 5)}</strong><button class="btn" data-a="grupo:${k}/1" aria-label="Grupo siguiente">›</button></div>`;
  pintarModo(s, 'Duelo de exhibición', [], `${ayuda ? `<div class="apartados5">${REGLAS.map(([i, n, x]) => `<div class="panel">${ico(i, 6)}<span><b class="t">${n}</b><p>${x}</p></span></div>`).join('')}</div>` : `<div class="mapa8 llena8 plaza11">${tablero('bt_coliseo', gente(0), gente(1), gr[0].formacion, gr[1].formacion, [], true)}<b class="tit vs11">VS</b></div><div class="placas11">${lado(0)}${lado(1)}</div>`}
    <div class="fila3 mandos11"><button class="btn chico ${local ? 'oro' : ''}" data-a="local:1">Dos jugadores</button><button class="btn chico ${local ? '' : 'oro'}" data-a="local:">Contra la IA</button><button class="btn chico azu" data-a="ayuda">${ayuda ? 'Ver los equipos' : 'Cómo se juega'}</button><button class="btn ver" data-a="jugar">Comenzar duelo</button></div>`, {
    quieta, clase: 'viaje4 duelo6', acciones: {
      local: (v) => re({ local: !!v, ayuda: false }), ayuda: () => re({ ayuda: !ayuda }), ficha: (id) => abrirFicha(s, id, { tiene: true }),
      grupo: (a) => { const [k, dir] = a.split('/').map(Number), p = [...pares]; p[k] = (p[k] + dir + GRUPOS.length) % GRUPOS.length; re({ pares: p }); },
      jugar: () => {
        const eq = (n, nombre) => ({ nombre, titulares: [...GRUPOS[n].cartas], formacion: GRUPOS[n].formacion });
        s.scene.start('TurnBattle', { modo: 'duelo', local, indices: pares, ...eq(pares[0], 'Jugador 1'), rival: eq(pares[1], local ? 'Jugador 2' : GRUPOS[pares[1]].nombre) });
      },
    },
  });
}
