import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
after(() => vite.close());
const cargar = (n) => vite.ssrLoadModule('/src/' + n + '.js');
const memoria = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v) } });
const { DATA } = await cargar('core/data');
const P = await cargar('core/progreso');
const { tecnicas, reserva } = await cargar('core/recompensasExamen');
const { TurnBattle } = await cargar('battle/TurnBattle');
const { torreNueva, configurarTorre, grupoGremio, reanudarTorre } = await cargar('core/torre');
const { prepararPartido } = await cargar('core/planes');
const { aldeaNueva } = await cargar('core/aldea');

const equipo = ['frieren', 'fern', 'stark', 'heiter', 'eisen'];
const gremio = () => ({ nombre: 'Prueba', temporada: 1, jornada: 0, plantel: [...equipo, 'sein'], titulares: [...equipo], formacion: '2-2-1', mods: {}, aldea: aldeaNueva() });

test('Subir de nivel gasta experiencia, respeta el tope de la temporada y se puede recuperar entera', () => {
  const e = { ...gremio(), temporada: 2 };
  assert.ok(!P.subirNivel(e, 'fern'));
  P.aplicarPremio(e, { exp: 40 });
  assert.ok(P.subirNivel(e, 'fern') && P.subirNivel(e, 'fern'));
  assert.ok(!P.subirNivel(e, 'fern'), 'tope de la temporada');
  assert.equal(P.nivelDe(e, 'fern'), P.tope(e));
  e.temporada = 3;
  assert.ok(P.subirNivel(e, 'fern'));
  P.recuperarExp(e, 'fern');
  assert.equal(P.bolsa(e).exp, 40);
  assert.equal(P.nivelDe(e, 'fern'), 0);
  e.temporada = 99;
  assert.equal(P.tope(e), DATA.progreso.topeMaximo);
});

test('El guardián mejora una reliquia hasta el rango de su planta y después da experiencia', () => {
  const e = gremio(), ids = DATA.progreso.reliquias.ids;
  for (let i = 0; i < ids.length; i++) P.aplicarPremio(e, { guardian: 5 }, () => 0);
  assert.deepEqual(P.reliquiasDe(e).map((r) => r.n), ids.map(() => 1));
  P.aplicarPremio(e, { guardian: 5 }, () => 0);
  assert.equal(P.bolsa(e).exp, DATA.progreso.reliquias.repetida);
  P.aplicarPremio(e, { guardian: 10 }, () => 0);
  assert.equal(P.bolsa(e).reliquias[ids[0]], 2);
});

test('Una reliquia la lleva un solo personaje y cuenta en el combate sin tocar sus mejoras', () => {
  const e = gremio();
  P.aplicarPremio(e, { guardian: 5 }, () => 0);
  assert.ok(P.equipar(e, 'fern', 'brasa') && P.equipar(e, 'stark', 'brasa'));
  assert.ok(!P.equipar(e, 'stark', 'roca'));
  assert.equal(P.portador(e, 'brasa'), 'stark');
  assert.equal(prepararPartido(e, true).mods.stark.extra.poder, 3);
  assert.equal(e.mods.stark.extra, undefined);
});

test('El pergamino enseña un hechizo que se equipa y se cambia sin perder los propios', () => {
  const e = gremio();
  P.aplicarPremio(e, { pergaminos: 1 }, () => 0.4);
  const h = P.bolsa(e).pergaminos[0].find((x) => !P.conoce(e, 'fern', x)), propio = DATA.personajes.fern.habilidades[0];
  assert.ok(P.aprender(e, 'fern', 0, h));
  assert.equal(P.bolsa(e).pergaminos.length, 0);
  assert.ok(P.cambiarHechizo(e, 'fern', 0, h));
  assert.equal(tecnicas(e, 'fern')[0], h);
  assert.ok(reserva(e, 'fern').includes(propio));
  assert.ok(P.cambiarHechizo(e, 'fern', 0, propio));
  assert.ok(reserva(e, 'fern').includes(h));
  assert.deepEqual(prepararPartido(e, true).mods.fern.habilidades, DATA.personajes.fern.habilidades);
});

test('Ganar juntos en los modos estrecha solo los vínculos de tu gremio y sube su bono en combate', () => {
  const e = gremio();
  for (let i = 0; i < 10; i++) P.aplicarPremio(e, { juntos: ['frieren_inicio', 'fern_inicio', 'himmel'] });
  assert.equal(e.lazos['frieren/fern'], 10);
  assert.equal(e.lazos['himmel/frieren'], undefined);
  const luchar = (bonus) => new TurnBattle({ L: { nombre: 'a', cartas: equipo, formacion: '2-2-1', bonus }, R: { nombre: 'b', cartas: equipo, formacion: '2-2-1' } });
  const b = luchar(prepararPartido(e, false).bonus), fern = (l) => b.unidades.find((u) => u.id === 'fern' && u.equipo === l);
  assert.ok(fern('L').poder > fern('R').poder);
});

test('La Torre admite tu gremio con sus mejoras y paga una sola vez cada planta', () => {
  const e = gremio();
  P.aplicarPremio(e, { exp: 5 }); P.subirNivel(e, 'fern');
  const a = torreNueva(grupoGremio(e), () => 0.3), cfg = configurarTorre(a);
  assert.deepEqual(cfg.titulares, equipo);
  assert.equal(cfg.mods.fern.nivel, 1);
  const partida = JSON.parse(JSON.stringify({ actual: a }));
  partida.actual.fase = 'combate';
  reanudarTorre(partida, { resultado: 'L', rondas: 3 }, () => 0.3);
  assert.equal(partida.actual.fase, 'botin');
  assert.equal(grupoGremio({ titulares: ['fern'] }), null);
});

test('Los modos guardan el premio en la partida de Historia y no hacen nada sin gremio', () => {
  memoria.clear();
  assert.deepEqual(P.premiar(P.premioViaje(true, true, equipo)), []);
  assert.equal(memoria.size, 0);
  memoria.set('gremio_historia', JSON.stringify(gremio()));
  assert.ok(P.premiar(P.premioViaje(true, true, equipo)).length);
  assert.equal(JSON.parse(memoria.get('gremio_historia')).bolsa.exp, 14);
  P.premiar(P.premioExamen(3, false, equipo)); P.premiar(P.premioExamen(5, true, equipo));
  assert.equal(JSON.parse(memoria.get('gremio_historia')).bolsa.pergaminos.length, 3);
});
