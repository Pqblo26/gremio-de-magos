import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, configFile: false });
after(() => vite.close());
const { viajeNuevo, avanzar, generarOpciones, nuevoMiembro, ETAPAS_POR_ERA } = await vite.ssrLoadModule('/src/core/viaje.js');
const { elegirFragua } = await vite.ssrLoadModule('/src/core/puebloViaje.js');

function pueblo() {
  const e = viajeNuevo('fern_inicio');
  return { ...e, fase: 'pueblo', ofertas: ['sein', null, 'land'], cartas: { 0: { indice: 1, ano: 0 } } };
}

test('Fragua en partida anterior: respeta saldo, ofertas, correo y elección al recargar', () => {
  const e = pueblo();
  e.oro = 59;
  assert.equal(elegirFragua(e, 0), false);
  assert.equal(e.oro, 59);
  e.oro++;
  e.grupo[0].extra.defensa = 2;
  assert.ok(elegirFragua(e, 0));
  assert.equal(e.grupo[0].extra.defensa, 3);
  assert.equal(e.oro, 0);
  assert.equal(e.anos, 0);
  assert.deepEqual(e.ofertas, pueblo().ofertas);
  assert.deepEqual(e.cartas, pueblo().cartas);
  const copia = JSON.parse(JSON.stringify(e));
  for (const i of [0, 1]) assert.equal(elegirFragua(copia, i), false);
  assert.deepEqual(copia, e);
});

test('La escolta retira a los veteranos y deja el mismo jefe al volver al pueblo', () => {
  const e = pueblo();
  e.etapa = ETAPAS_POR_ERA - 1;
  e.opciones = generarOpciones(e);
  const jefe = e.opciones[0];
  e.grupo[0].edad = 67;
  e.grupo.push(nuevoMiembro('sein'));
  assert.ok(elegirFragua(e, 1));
  assert.equal(e.anos, 1);
  assert.equal(e.oro, 190);
  assert.equal(e.recuerdos.length, 1);
  assert.deepEqual(e.titulares, ['sein']);
  avanzar(e);
  assert.equal(e.era, 0);
  assert.equal(e.opciones[0], jefe);
  e.fase = 'pueblo';
  assert.equal(elegirFragua(e, 1), false);
  avanzar(e, true);
  assert.equal(elegirFragua(e, 1), false);
  e.fase = 'pueblo';
  assert.ok(elegirFragua(e, 0));
});

test('Se puede seguir sin participar incluso si se retira todo el grupo', () => {
  const e = pueblo();
  e.grupo[0].edad = 67;
  assert.ok(elegirFragua(e, 1));
  assert.equal(e.grupo.length, 0);
  avanzar(e);
  assert.equal(e.fase, 'mapa');
  const otra = pueblo();
  avanzar(otra);
  assert.equal(otra.fragua, undefined);
  assert.equal(otra.oro, 150);
});
