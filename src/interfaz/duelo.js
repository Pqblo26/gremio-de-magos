// Duelo de exhibición: dos grupos cerrados, en el mismo ordenador o contra la IA. No da premios.
import { ico, t } from './capa.js';
import { hueste, careo, bando } from './careo.js';
import { lamina, constela } from './magia.js';
import { fondo } from '../core/fondos.js';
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
  const lado = (k) => bando(gr[k].nombre, k ? (local ? 'Jugador 2' : 'La IA') : 'Jugador 1', Math.round(gr[k].cartas.reduce((a, id) => a + med(id), 0) / 5), { der: !!k, cl: 'gira13', antes: `<span class="pasa13"><button data-a="grupo:${k}/-1" aria-label="Grupo anterior">‹</button>${constela(gr[k].formacion)}<button data-a="grupo:${k}/1" aria-label="Grupo siguiente">›</button></span>` });
  if (!quieta) fondo(s, 'campo_coliseo', { ancla: 1 });
  pintarModo(s, 'Duelo de exhibición', ['Sin premios, por diversión'], `${ayuda ? `<div class="abs laminas12 reglas13">${REGLAS.map(([i, n, x], k) => lamina(['bt_coliseo', 'bt_patio', 'santuario', 'bt_capital', 'biblioteca'][k], `${ico(i, 9)}<b class="t">${n}</b><small>${x}</small>`, { cl: 'fija13' })).join('')}</div>` : careo(hueste(gr[0].cartas, gr[0].formacion), hueste(gr[1].cartas, gr[1].formacion, { der: true }), { cl: 'corto13' }) + lado(0) + lado(1)}
    <div class="abs mando12"><button class="btn chico azu" data-a="ayuda">${ayuda ? 'Ver los equipos' : 'Cómo se juega'}</button><button class="btn ver jugar12" data-a="jugar">Comenzar duelo</button><span class="quien13"><button class="btn chico ${local ? '' : 'oro'}" data-a="local:">Contra la IA</button><button class="btn chico ${local ? 'oro' : ''}" data-a="local:1">Dos jugadores</button></span></div>`, {
    quieta, clase: 'duelo13', libre: true, acciones: {
      local: (v) => re({ local: !!v, ayuda: false }), ayuda: () => re({ ayuda: !ayuda }), ficha: (id) => abrirFicha(s, id, { tiene: true }),
      grupo: (a) => { const [k, dir] = a.split('/').map(Number), p = [...pares]; p[k] = (p[k] + dir + GRUPOS.length) % GRUPOS.length; re({ pares: p }); },
      jugar: () => {
        const eq = (n, nombre) => ({ nombre, titulares: [...GRUPOS[n].cartas], formacion: GRUPOS[n].formacion });
        s.scene.start('TurnBattle', { modo: 'duelo', local, indices: pares, ...eq(pares[0], 'Jugador 1'), rival: eq(pares[1], local ? 'Jugador 2' : GRUPOS[pares[1]].nombre) });
      },
    },
  });
}
