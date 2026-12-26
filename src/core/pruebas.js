// Partida de pruebas: se abre con «?pruebas» al final de la dirección. Guarda aparte de la partida normal,
// con todos los personajes y secciones abiertos y sin gastar nada. main.js la importa antes que todo lo demás.
import { DATA } from './data.js';

export const PRUEBAS = typeof location !== 'undefined' && /[?&]pruebas\b/.test(location.search);

if (PRUEBAS) {
  // Todas las claves del juego pasan a llevar otro nombre: nada de lo que se haga aquí toca la partida normal.
  const P = Storage.prototype, { getItem, setItem, removeItem } = P, otra = (s, k) => (s === localStorage && String(k).startsWith('gremio_') ? `pruebas_${k}` : k);
  P.getItem = function (k) { return getItem.call(this, otra(this, k)); };
  P.setItem = function (k, v) { return setItem.call(this, otra(this, k), v); };
  P.removeItem = function (k) { return removeItem.call(this, otra(this, k)); };
}

const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
/** Deja la partida con todos los personajes, oro, experiencia, reliquias y carruajes. */
export function llenar(e) {
  if (!PRUEBAS || !e) return e;
  const faltan = Object.keys(DATA.personajes).filter((id) => !e.plantel.includes(id) && !INICIALES.includes(id));
  e.plantel.push(...faltan);
  delete e.descubrimiento;
  e.oro = 999999;
  const b = (e.bolsa ??= {});
  b.exp = 999999;
  b.pergaminos ??= [];
  b.reliquias = Object.fromEntries(DATA.progreso.reliquias.ids.map((id) => [id, DATA.progreso.reliquias.potencia.length]));
  if (e.carruajes) e.carruajes.listos = Math.max(e.carruajes.listos, 1);
  return faltan.length;
}

let abierto = null;
/** Pestaña «Pruebas» con atajos; escena da la escena de Historia si está en pantalla. */
export async function pestanaPruebas(game) {
  if (!PRUEBAS) return;
  const { ventana } = await import('../interfaz/ventana.js'), { EDIFICIOS, NIVEL_MAX, FASES, comprobarFase } = await import('./aldea.js');
  const b = document.createElement('button');
  b.className = 'pruebas8'; b.textContent = 'Pruebas';
  document.body.append(b);
  const escena = (k) => game.scene.getScenes(true).find((s) => s.scene.key === k);
  b.addEventListener('click', () => {
    if (abierto?.v.isConnected) return abierto.cerrar();
    const h = escena('Historia'), e = h?.e, c = escena('TurnBattle') || escena('Battle'), batalla = c?.b || c?.battle;
    const acabar = (ganador) => { batalla.fin = { ganador, motivo: 'ko' }; if (['menu', 'objetivo'].includes(c.modo)) c.terminar(); };
    const a = [
      e && ['aldea', 'Aldea al máximo', () => { for (const x of EDIFICIOS) e.aldea.edificios[x.id] = NIVEL_MAX; for (let i = 0; i < FASES.length; i++) comprobarFase(e.aldea); }],
      e && ['niveles', 'Todos a nivel 10', () => { for (const id of e.plantel) e.mods[id] = { ...e.mods[id], nivel: DATA.progreso.topeMaximo }; }],
      e && ['cero', 'Todos a nivel 0', () => { for (const id of e.plantel) if (e.mods[id]) e.mods[id].nivel = 0; }],
      e && !e.finTemporada && ['jornadas', 'Jugar 5 jornadas', () => { for (let i = 0; i < 5 && !e.finTemporada; i++) h.rapido(); }],
      e && !e.finTemporada && ['temporada', 'Ir al final de la temporada', () => { for (let i = 0; i < 40 && !e.finTemporada; i++) h.rapido(); }],
      batalla && !batalla.fin && ['gana', 'Ganar este combate', () => acabar('L')],
      batalla && !batalla.fin && ['pierde', 'Perder este combate', () => acabar('R')],
    ].filter(Boolean);
    const guardar = () => { if (e) { localStorage.setItem('gremio_historia', JSON.stringify(e)); h.mostrar(); } };
    abierto = ventana(`<div class="panel vpruebas8"><b class="t">Partida de pruebas</b><p>Está aparte de la tuya de siempre: aquí puedes romper lo que quieras. Oro, cristales y experiencia no se gastan.</p>
      <div>${a.map(([k, n]) => `<button class="btn chico" data-a="${k}">${n}</button>`).join('')}<button class="btn chico azu" data-a="borrar">Empezar las pruebas de cero</button><button class="btn chico azu" data-a="normal">Ir a mi partida normal</button></div><button class="btn ver" data-a="cerrar">Seguir probando</button></div>`, { acciones: {
      ...Object.fromEntries(a.map(([k, , f]) => [k, () => { f(); abierto.cerrar(); if (!['gana', 'pierde'].includes(k)) guardar(); }])),
      borrar: () => { for (const k of Object.keys(localStorage)) if (k.startsWith('pruebas_gremio_')) localStorage.removeItem(k); location.reload(); },
      normal: () => { location.href = location.pathname; },
    } });
  });
}
