import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, configFile: false });
after(() => vite.close());
const premios = await vite.ssrLoadModule('/src/core/recompensasExamen.js');

function partida() {
  const titulares = ['fern_inicio', 'stark', 'eisen', 'land', 'sein'];
  return {
    fase: 'fichar', titulares, plantel: [...titulares], ofertas: ['denken', 'aura', 'edel'],
    mods: { stark: { nivel: 2 } }, usados: ['temple'], cristales: 30,
  };
}

test('El relevo compara los niveles sin cambiar el equipo. Fichar solo añade un suplente', () => {
  const e = partida();
  const antes = structuredClone(e);
  const media = (id, nivel = 0) => (id === 'denken' ? 60 : 50) + nivel * 5;
  assert.deepEqual(premios.compararFichaje(e, 'denken', media), { actual: 52, relevos: [54, 52, 54, 54, 54] });
  assert.deepEqual(e, antes);
  assert.ok(!premios.fichar(e, 'serie'));
  assert.ok(premios.fichar(e, 'denken'));
  assert.ok(!premios.fichar(e, 'denken'));
  assert.deepEqual(e, { ...antes, plantel: [...antes.plantel, 'denken'] });
  e.plantel.push('ubel', 'heiter');
  assert.ok(!premios.fichar(e, 'aura'));
});

test('Recupera el sorteo visible de partidas antiguas sin pisar la otra oferta', () => {
  for (const fase of ['fichar', 'copiar', 'copiarUnidad']) {
    const e = partida();
    e.fase = fase;
    const tipo = fase === 'fichar' ? fase : 'copiar';
    if (tipo === 'copiar') e.ofertas = ['zoltraak', 'defensa'];
    assert.ok(premios.conservarOfertas(e));
    assert.deepEqual(e.ofertasRecompensa[tipo], e.ofertas);
    assert.ok(!premios.conservarOfertas(e));
  }
});

test('Compara la técnica aprendida, respeta las demás y solo permite confirmar una vez', () => {
  const e = partida();
  Object.assign(e, { fase: 'copiarUnidad', hechizo: 'zoltraak', ofertas: ['zoltraak', 'defensa'] });
  e.mods.stark.habilidades = ['tajo', 'defensa', 'provocar'];
  e.mods.fern_inicio = { habilidades: ['zoltraak', 'rafaga', 'defensa'] };
  const antes = structuredClone(e);
  const cambio = premios.compararCopia(e, 'stark', 1);
  assert.equal(cambio.pierde, 'defensa');
  assert.equal(cambio.aprende, 'zoltraak');
  assert.equal(premios.compararCopia(e, 'fern_inicio', 1), null);
  assert.equal(premios.compararCopia(e, 'stark', 3), null);
  assert.equal(premios.compararCopia(e, 'aura', 0), null);
  assert.ok(!premios.copiar(e, { ...cambio, pierde: 'tajo' }));
  assert.deepEqual(e, antes);
  assert.ok(premios.copiar(e, cambio));
  assert.ok(!premios.copiar(e, cambio));
  antes.mods.stark.habilidades[1] = 'zoltraak';
  antes.hechizo = null;
  assert.deepEqual(e, antes);
});

test('Puede enseñar a un suplente sin modificar la carta original', () => {
  const e = partida();
  e.plantel.push('aura');
  const originales = premios.tecnicas(e, 'aura');
  const hechizo = ['tajo', 'defensa', 'zoltraak', 'provocar'].find(h => !originales.includes(h));
  Object.assign(e, { fase: 'copiarUnidad', hechizo, ofertas: [hechizo] });
  assert.ok(premios.copiar(e, premios.compararCopia(e, 'aura', 2)));
  assert.equal(e.mods.aura.habilidades[2], hechizo);
  assert.ok(!originales.includes(hechizo));
});
