import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, configFile: false });
after(() => vite.close());
const { DATA } = await vite.ssrLoadModule('/src/core/data.js');
const { viajeNuevo, avanzar, generarOpciones, nuevoMiembro, ofertasPorRol, pool, pasarAnos, entrenar, entrenosLibres, ERAS, ETAPAS_POR_ERA } = await vite.ssrLoadModule('/src/core/viaje.js');
const { avisoMejora, formarRelevo, planRelevo, elegirPueblo, preverEdad, decisionPueblo, resumenMejora, encuentro } = await vite.ssrLoadModule('/src/core/puebloViaje.js');

const { prepararCampamento, preparacionActiva, modsCampamento, cerrarCampamento, demoraCombate } =
  await vite.ssrLoadModule('/src/core/campamentoViaje.js');

const { mentorDe, asignarAprendiz, repartirVictoria } = await vite.ssrLoadModule('/src/core/aprendizViaje.js');

const historias = await vite.ssrLoadModule('/src/core/historiasViaje.js');

function pueblo() {
  const e = viajeNuevo('fern_inicio');
  e.grupo[0].extra = {}; // sin la ventaja inicial, para que las cuentas de los premios sean exactas
  return { ...e, fase: 'pueblo', ofertas: ['sein', null, 'land'], cartas: { 0: { indice: 1, ano: 0 } } };
}

test('Fragua en partida anterior: respeta saldo, ofertas, correo y elección al recargar', () => {
  const e = pueblo();
  e.oro = 59;
  assert.equal(elegirPueblo(e, 0), false);
  assert.equal(e.oro, 59);
  e.oro++;
  e.grupo[0].extra.defensa = 2;
  assert.ok(elegirPueblo(e, 0, e.grupo[0].id));
  assert.equal(e.grupo[0].extra.defensa, 3);
  assert.equal(e.oro, 0);
  assert.equal(e.anos, 0);
  assert.deepEqual(e.ofertas, pueblo().ofertas);
  assert.deepEqual(e.cartas, pueblo().cartas);
  const copia = JSON.parse(JSON.stringify(e));
  for (const i of [0, 1]) assert.equal(elegirPueblo(copia, i), false);
  assert.deepEqual(copia, e);
});

test('La escolta retira a los veteranos y deja el mismo jefe al volver al pueblo', () => {
  const e = pueblo();
  e.etapa = ETAPAS_POR_ERA - 1;
  e.opciones = generarOpciones(e);
  const jefe = e.opciones[0];
  e.grupo[0].edad = 67;
  e.grupo.push(nuevoMiembro('sein'));
  assert.ok(elegirPueblo(e, 1));
  assert.equal(e.anos, 1);
  assert.equal(e.oro, 190);
  assert.equal(e.recuerdos.length, 1);
  assert.deepEqual(e.titulares, ['sein']);
  avanzar(e);
  assert.equal(e.era, 0);
  assert.equal(e.opciones[0], jefe);
  e.fase = 'pueblo';
  assert.equal(elegirPueblo(e, 1), false);
  avanzar(e, true);
  assert.equal(elegirPueblo(e, 1), false);
  e.fase = 'pueblo';
  assert.ok(elegirPueblo(e, 0, e.grupo[0].id));
});

test('Se puede seguir sin participar incluso si se retira todo el grupo', () => {
  const e = pueblo();
  e.grupo[0].edad = 67;
  assert.ok(elegirPueblo(e, 1));
  assert.equal(e.grupo.length, 0);
  avanzar(e);
  assert.equal(e.fase, 'mapa');
  const otra = pueblo();
  avanzar(otra);
  assert.equal(otra.pueblos, undefined);
  assert.equal(otra.oro, 150);
});

test('Una fragua antigua en otra era sigue cobrada, incluso con índice cero', () => {
  const e = { ...pueblo(), era: 2, fragua: { 2: 0 } };
  assert.equal(decisionPueblo(e).opcion.nombre, 'Reforzar armaduras');
  assert.equal(elegirPueblo(e, 1), false);
});

test('La escuela admite suplentes, conserva la experiencia y valida el objetivo al pagar', () => {
  const e = { ...pueblo(), era: 1 };
  e.grupo[0].nivel = 6;
  e.grupo.push({ ...nuevoMiembro('sein'), xp: 2 });
  for (const id of [undefined, 'land', 'fern_inicio']) assert.equal(elegirPueblo(e, 0, id), false);
  assert.equal(e.oro, 150);
  assert.ok(elegirPueblo(e, 0, 'sein'));
  assert.equal(e.oro, 70);
  assert.equal(e.grupo[1].nivel, 1);
  assert.equal(e.grupo[1].xp, 2);
  assert.equal(decisionPueblo(JSON.parse(JSON.stringify(e))).id, 'sein');
});

test('La previsión no altera el grupo y coincide con los retiros y el declive reales', () => {
  const e = { ...pueblo(), era: 1 };
  e.grupo[0].edad = 49;
  e.grupo.push({ ...nuevoMiembro('sein'), edad: 67 }, nuevoMiembro('frieren_inicio'));
  const antes = structuredClone(e);
  assert.deepEqual(preverEdad(e, 1).map(r => r.texto), ['−1 nivel por edad', 'Se retira', '']);
  assert.deepEqual(e, antes);
  assert.ok(elegirPueblo(e, 1));
  assert.equal(e.retirados[0].id, 'sein');
  assert.equal(e.grupo[0].edad, 50);
  assert.ok(e.grupo.every(m => m.extra.mana === 5));
});

test('Muralla y refugio respetan destinatario, bonos previos y límite de intentos', () => {
  const e = { ...pueblo(), era: 2 };
  e.grupo.push(nuevoMiembro('sein'));
  e.grupo[1].extra.vida = 4;
  assert.ok(elegirPueblo(e, 0, 'sein'));
  assert.deepEqual(e.grupo[1].extra, { vida: 20, defensa: 2 });
  assert.deepEqual(e.grupo[0].extra, {});
  const ronda = { ...pueblo(), era: 2 };
  assert.ok(elegirPueblo(ronda, 1));
  assert.equal(ronda.grupo[0].extra.velocidad, 3);
  const fin = { ...pueblo(), era: 3 };
  assert.equal(elegirPueblo(fin, 0), false);
  assert.equal(fin.oro, 150);
  const arma = structuredClone(fin);
  assert.ok(elegirPueblo(arma, 1, 'fern_inicio'));
  assert.equal(arma.grupo[0].extra.poder, 5);
  fin.intentos--;
  assert.ok(elegirPueblo(fin, 0));
  assert.equal(fin.intentos, 3);
  assert.equal(fin.oro, 0);
});

test('No se puede perder un año por una mejora que nadie recibirá', () => {
  const e = { ...pueblo(), era: 2 };
  e.grupo[0].edad = 67;
  const antes = structuredClone(e);
  assert.equal(elegirPueblo(e, 1), false);
  assert.deepEqual(e, antes);
  assert.ok(elegirPueblo(e, 0, 'fern_inicio'));
});

test('El resumen cuenta recuerdos y mejoras sin cobrar ni adelantar el tiempo', () => {
  const e = pueblo();
  const m = e.grupo[0];
  e.recuerdos.push({ extra: { defensa: 2 } });
  m.extra.defensa = 3;
  const antes = structuredClone(e);
  const resumen = resumenMejora(e, m, encuentro(e).opciones[0]);
  const base = DATA.personajes[m.id].stats.defensa + 5;
  assert.equal(resumen, `defensa ${base} → ${base + 1}`);
  assert.deepEqual(e, antes);
});

test('El maná previsto incluye el recuerdo de la retaguardia que se retira ese año', () => {
  const e = { ...pueblo(), era: 1 };
  e.grupo.push({ ...nuevoMiembro('sein'), edad: 67 });
  const mana = DATA.personajes.fern_inicio.stats.mana;
  const pronostico = preverEdad(e, 1)[0];
  const resumen = resumenMejora(e, e.grupo[0], encuentro(e).opciones[1], pronostico);
  assert.equal(resumen, `maná ${mana} → ${mana + 11}`);
  assert.ok(elegirPueblo(e, 1));
  assert.equal(e.grupo[0].extra.mana + e.recuerdos[0].extra.mana, 11);
});

test('El historial combina la fragua antigua con encargos nuevos sin reabrir premios al final', () => {
  const e = { ...pueblo(), era: 2, anos: 12, fragua: { 1: 1 } };
  assert.ok(elegirPueblo(e, 0, 'fern_inicio'));
  e.fase = 'fin';
  e.era = 4;
  const antes = structuredClone(e);
  assert.equal(decisionPueblo(e, 0), undefined);
  assert.equal(decisionPueblo(e, 1).lugar.titulo, 'La fragua del pueblo');
  assert.equal(decisionPueblo(e, 2).ano, 12);
  assert.equal(decisionPueblo(e, 2).id, 'fern_inicio');
  assert.equal(elegirPueblo(e, 0), false);
  assert.deepEqual(e, antes);
});

test('Las 81 rutas de encargos conservan las cuatro barreras de jefe al recargar', () => {
  // Por era: pasar, primera opción o segunda opción. Solo se simula la victoria del jefe.
  for (let ruta = 0; ruta < 3 ** ERAS.length; ruta++) {
    let e = { ...pueblo(), oro: 500, intentos: 2, fase: 'mapa' };
    for (let era = 0; era < ERAS.length; era++) {
      while (e.etapa < ETAPAS_POR_ERA - 1) avanzar(e);
      const jefe = e.opciones.find(o => o.tipo === 'jefe');
      assert.equal(jefe.rival.nombre, ERAS[era].jefe.nombre);
      const indice = Math.floor(ruta / 3 ** era) % 3 - 1;
      pasarAnos(e, e.opciones.find(o => o.tipo === 'pueblo').anos);
      e.fase = 'pueblo';
      if (indice >= 0) assert.ok(elegirPueblo(e, indice, 'fern_inicio'));
      e = JSON.parse(JSON.stringify(e));
      if (indice >= 0) {
        assert.equal(elegirPueblo(e, 1 - indice, 'fern_inicio'), false);
      } else {
        assert.equal(decisionPueblo(e), undefined);
      }
      avanzar(e);
      assert.equal(e.era, era);
      assert.deepEqual(e.opciones.find(o => o.tipo === 'jefe'), jefe);
      avanzar(e, true);
    }
    assert.equal(e.ganado, true);
    assert.deepEqual(e.cartas, pueblo().cartas);
  }
});

test('Los retirados no vuelven rejuvenecidos y el último candidato sigue disponible', () => {
  const e = pueblo();
  const ids = pool(['bronce', 'plata', 'oro'], ['fern'], true);
  e.retirados = ids.filter(id => id !== 'sein').map(id => ({ id }));
  assert.deepEqual(ofertasPorRol(e, ['plata']).filter(Boolean), ['sein']);
  e.retirados.push({ id: 'sein' });
  const emergencia = ofertasPorRol(e, ['oro']).filter(Boolean);
  assert.equal(emergencia.length, 1);
  assert.notEqual(DATA.personajes[emergencia[0]].base, 'fern');
});

test('El retiro de una inicial también excluye su otra carta', () => {
  const e = pueblo();
  e.retirados = pool(['bronce', 'plata', 'oro'], ['stark', 'fern', 'kraft'], true).map(id => ({ id }));
  e.retirados.push({ id: 'stark_inicio' });
  assert.deepEqual(ofertasPorRol(e, ['oro']).filter(Boolean), ['kraft']);
});

test('Una reincorporación guardada conserva los bonos anteriores sin duplicar el recuerdo', () => {
  const e = pueblo();
  e.recuerdos = [{ id: 'fern', extra: { poder: 2 } }];
  e.grupo[0].edad = 67;
  e.grupo.push(nuevoMiembro('sein'));
  assert.deepEqual(preverEdad(e, 1)[1].nuevosBonos, {});
  pasarAnos(e, 1);
  assert.deepEqual(e.recuerdos, [{ id: 'fern', extra: { poder: 2 } }]);
  assert.deepEqual(e.titulares, []);
});

test('El relevo conserva XP, recuerdos, ofertas y encargo, incluso al recargar', () => {
  const e = pueblo();
  e.oro = 200;
  e.grupo[0].xp = 2;
  e.recuerdos.push({ id: 'land', extra: { poder: 2 } });
  assert.ok(elegirPueblo(e, 0));
  const antes = structuredClone(e);
  assert.ok(formarRelevo(e, 'fern_inicio', 2));
  assert.equal(e.oro, 0);
  assert.equal(e.grupo[0].nivel, 2);
  assert.equal(e.grupo[0].xp, 2);
  for (const k of ['recuerdos', 'pueblos', 'ofertas', 'cartas', 'anos', 'etapa', 'titulares']) assert.deepEqual(e[k], antes[k]);
  e.grupo.push(nuevoMiembro('kanne'));
  const copia = JSON.parse(JSON.stringify(e));
  copia.oro = 500;
  assert.equal(formarRelevo(copia, 'kanne', 1), false);
  copia.era++;
  assert.equal(formarRelevo(copia, 'kanne', 1), true);
  assert.equal(copia.oro, 430);
});

test('El relevo comprueba rol, nivel, fase y saldo al pagar', () => {
  const e = pueblo();
  e.grupo[0].nivel = 1;
  e.recuerdos.push({ id: 'sein' });
  assert.equal(planRelevo(e, 'fern_inicio'), null);
  e.recuerdos.push({ id: 'land' });
  assert.equal(planRelevo(e, 'fern_inicio').niveles, 1);
  const antes = structuredClone(e);
  for (const n of [0, -1, 0.5, 2]) assert.equal(formarRelevo(e, 'fern_inicio', n), false);
  assert.equal(formarRelevo(e, 'land', 1), false);
  assert.deepEqual(e, antes);
  e.oro = 69;
  assert.equal(formarRelevo(e, 'fern_inicio', 1), false);
  e.oro++;
  e.fase = 'mapa';
  assert.equal(formarRelevo(e, 'fern_inicio', 1), false);
  e.fase = 'pueblo';
  assert.ok(formarRelevo(e, 'fern_inicio', 1));
  assert.equal(e.grupo[0].nivel, 2);
  assert.equal(e.oro, 0);
});

test('El aviso de mejora distingue el último año de Stark, enanos y elfos', () => {
  assert.match(avisoMejora({ id: 'stark_inicio', edad: 67 }), /Retiro en 1 año ·/);
  assert.match(avisoMejora({ id: 'eisen', edad: 318 }), /Retiro en 2 años/);
  assert.equal(avisoMejora(nuevoMiembro('frieren_inicio')), '');
});

test('El relevo completo cuesta 140 y no recalcula un pago anterior', () => {
  const e = pueblo();
  e.recuerdos.push({ id: 'land' });
  e.relevos = { 0: { guia: 'land', id: 'kanne', niveles: 2, coste: 200, ano: 3 } };
  e.era = 1;
  e.oro = 139;
  assert.equal(formarRelevo(e, 'fern_inicio', 2), false);
  e.oro++;
  assert.ok(formarRelevo(e, 'fern_inicio', 2));
  assert.equal(e.oro, 0);
  assert.equal(e.relevos[1].coste, 140);
  assert.equal(e.relevos[0].coste, 200);
});

test('El campamento valida la fase y el saldo y no modifica las opciones de la ruta', () => {
  const e = pueblo();
  assert.equal(prepararCampamento(e, 'guias'), false);
  e.fase = 'mapa';
  e.opciones = generarOpciones(e);
  e.oro = 64;
  const antes = structuredClone(e);
  assert.equal(prepararCampamento(e, 'asalto'), false);
  assert.equal(prepararCampamento(e, 'otra'), false);
  assert.deepEqual(e, antes);
  e.oro++;
  assert.ok(prepararCampamento(e, 'asalto'));
  assert.equal(e.oro, 0);
  assert.deepEqual(e.opciones, antes.opciones);
  assert.equal(e.anos, 0);
});

test('El filo sigue a los titulares, no se acumula al recargar y se consume una vez', () => {
  const e = { ...pueblo(), fase: 'mapa' };
  e.grupo.push(nuevoMiembro('sein'));
  e.recuerdos.push({ id: 'land', extra: { poder: 2 } });
  assert.ok(prepararCampamento(e, 'asalto'));
  assert.deepEqual(modsCampamento(e).fern_inicio.extra, { poder: 6, defensa: -2 });
  e.titulares = ['sein'];
  e.fase = 'combate';
  const copia = JSON.parse(JSON.stringify(e));
  assert.deepEqual(modsCampamento(copia).fern_inicio.extra, { poder: 2 });
  assert.deepEqual(modsCampamento(copia).sein.extra, { poder: 6, defensa: -2 });
  assert.deepEqual(copia, e);
  cerrarCampamento(copia, 'L');
  assert.equal(preparacionActiva(copia), null);
  assert.deepEqual(modsCampamento(copia).sein.extra, { poder: 2 });
  copia.fase = 'mapa';
  assert.equal(prepararCampamento(copia, 'guias'), false);
  copia.era++;
  assert.ok(prepararCampamento(copia, 'guias'));
  assert.equal(copia.oro, 25);
});

test('La guardia se conserva al visitar el pueblo y caduca al perder ante el jefe', () => {
  const e = { ...pueblo(), fase: 'mapa', etapa: ETAPAS_POR_ERA - 1 };
  e.opciones = generarOpciones(e);
  const jefe = structuredClone(e.opciones[0]);
  assert.ok(prepararCampamento(e, 'abrigo'));
  e.fase = 'pueblo';
  assert.ok(elegirPueblo(e, 0));
  avanzar(e);
  assert.deepEqual(e.opciones[0], jefe);
  assert.deepEqual(modsCampamento(e).fern_inicio.extra, { defensa: 3, vida: 10 });
  assert.equal(demoraCombate(preparacionActiva(e)), 2);
  e.fase = 'combate';
  cerrarCampamento(e, 'R');
  assert.deepEqual(modsCampamento(e).fern_inicio.extra, { defensa: 1 });
  assert.equal(e.era, 0);
});

test('Los guías evitan la demora en la retirada y dan XP una sola vez, también al banquillo', () => {
  for (const resultado of ['L', 'R', 'empate']) {
    const e = { ...pueblo(), fase: 'mapa' };
    e.grupo.push(nuevoMiembro('sein'));
    e.grupo[0].xp = 2;
    assert.ok(prepararCampamento(e, 'guias'));
    e.fase = 'combate';
    assert.equal(demoraCombate(preparacionActiva(e)), 0);
    cerrarCampamento(e, resultado);
    assert.deepEqual(cerrarCampamento(e, resultado), []);
    assert.equal(e.grupo[0].nivel, 1);
    assert.equal(e.grupo[1].xp, 1);
    assert.equal(demoraCombate(preparacionActiva(e)), 2);
    assert.equal(e.campamentos[0].resultado, resultado);
  }
});

test('El aprendiz recibe una de las tres XP del jefe sin multiplicar el premio al recargar', () => {
  const e = { ...pueblo(), fase: 'grupo' };
  e.grupo[0].nivel = 2;
  e.grupo.push(nuevoMiembro('land'), nuevoMiembro('sein'));
  e.titulares.push('sein');
  assert.equal(asignarAprendiz(e, 'fern_inicio'), false);
  assert.ok(asignarAprendiz(e, 'land'));
  const copia = JSON.parse(JSON.stringify(e));
  repartirVictoria(copia, 3);
  assert.deepEqual(copia.grupo.map(m => [m.nivel, m.xp]), [[2, 2], [0, 1], [1, 0]]);
  assert.equal(copia.oro, 150);
  assert.equal(copia.anos, 0);
});

test('El mentor de mayor nivel cede incluso al máximo y no lo hace si el aprendiz juega', () => {
  const e = { ...pueblo(), fase: 'grupo' };
  e.grupo.push(nuevoMiembro('land'), nuevoMiembro('sein'), nuevoMiembro('kanne'));
  assert.equal(asignarAprendiz(e, 'land'), false);
  e.grupo[0].nivel = 3;
  e.grupo[3].nivel = 6;
  e.titulares.push('kanne');
  assert.equal(asignarAprendiz(e, 'sein'), false);
  assert.ok(asignarAprendiz(e, 'land'));
  assert.equal(mentorDe(e, 'land').id, 'kanne');
  repartirVictoria(e, 1);
  assert.deepEqual(e.grupo.map(m => m.xp), [1, 1, 0, 0]);
  e.titulares.push('land');
  repartirVictoria(e, 1);
  assert.deepEqual(e.grupo.map(m => m.xp), [2, 2, 0, 0]);
});

test('Los guías y el aprendiz reparten XP por separado y respetan el límite de nivel', () => {
  const e = { ...pueblo(), fase: 'grupo' };
  e.grupo[0].nivel = 6;
  e.grupo.push({ ...nuevoMiembro('land'), nivel: 5, xp: 2 });
  assert.ok(asignarAprendiz(e, 'land'));
  e.fase = 'mapa';
  assert.ok(prepararCampamento(e, 'guias'));
  e.fase = 'combate';
  cerrarCampamento(e, 'L');
  assert.equal(mentorDe(e, e.aprendiz), null);
  repartirVictoria(e, 3);
  assert.deepEqual(e.grupo.map(m => [m.nivel, m.xp]), [[6, 0], [6, 0]]);
});

function ruta(era = 0) {
  const e = { ...pueblo(), fase: 'mapa', era, etapa: 3 };
  e.grupo.push(nuevoMiembro('land'));
  e.opciones = generarOpciones(e);
  historias.iniciarHistoria(e, () => 0);
  return e;
}

test('El encuentro no se vuelve a sortear ni paga dos veces y conserva las voces', () => {
  const e = ruta();
  const copia = structuredClone(e);
  assert.equal(historias.iniciarHistoria(e, () => 0.99), false);
  assert.deepEqual(e, copia);
  assert.equal(new Set(e.historias[0].voces).size, 2);
  assert.ok(historias.elegirHistoria(e, 0));
  assert.equal(historias.elegirHistoria(JSON.parse(JSON.stringify(e)), 1), false);
  assert.equal(modsCampamento(e).fern_inicio.extra.defensa, 1);
  assert.deepEqual(e.grupo[0].extra, {});
  assert.deepEqual(e.opciones, copia.opciones);
  assert.equal(e.anos, 0);
});

test('Cuatro hallazgos, tres huecos y cambio de reliquias sin acumular efectos', () => {
  const e = ruta();
  for (let era = 0; era < 4; era++) {
    e.era = era;
    historias.iniciarHistoria(e, () => 0.99);
    assert.ok(historias.elegirHistoria(e, 1));
  }
  assert.equal(historias.hallazgos(e).length, 4);
  assert.equal(e.equipadas.length, 3);
  assert.equal(historias.alternarReliquia(e, 'eco'), false);
  assert.equal(historias.alternarReliquia(e, 'lente'), false);
  assert.ok(historias.alternarReliquia(e, 'aguja'));
  assert.ok(historias.alternarReliquia(e, 'lente'));
  assert.ok(prepararCampamento(e, 'asalto'));
  assert.deepEqual(modsCampamento(e).fern_inicio.extra, { mana: 8, poder: 5, velocidad: 2, control: 2, defensa: -2 });
  assert.equal(e.grupo[0].extra.poder, undefined);
});

test('Los dos desvíos exigen una historia, solo se resuelven una vez y conservan al jefe', () => {
  for (const era of [1, 3]) {
    const e = ruta(era);
    const opciones = structuredClone(e.opciones);
    assert.equal(historias.desvio(e), null);
    historias.elegirHistoria(e, 0);
    e.etapa = 1;
    assert.equal(historias.desvio(e), null);
    e.etapa = 3;
    e.paradaActual = historias.desvio(e);
    assert.equal(new Set(e.paradaActual.rival.titulares).size, 5);
    e.fase = 'combate';
    historias.resolverDesvio(e, 'L', 2);
    assert.equal(e.anos, 1);
    assert.equal(e.era, era);
    assert.equal(e.etapa, 3);
    assert.deepEqual(e.opciones, opciones);
    assert.equal(e.victorias, 1);
    assert.equal(historias.hallazgos(e).length, 2);
    assert.equal(historias.desvio(e), null);
    assert.deepEqual(historias.resolverDesvio(e, 'L', 2), []);
    assert.equal(e.ganado, undefined);
  }
});

test('Un desvío puede terminar el viaje y respeta la retirada con guías', () => {
  for (const res of ['R', 'empate']) {
    const e = ruta(1);
    e.intentos = 1;
    historias.elegirHistoria(e, 1);
    prepararCampamento(e, 'guias');
    e.paradaActual = historias.desvio(e);
    e.fase = 'combate';
    const demora = demoraCombate(preparacionActiva(e));
    cerrarCampamento(e, res);
    historias.resolverDesvio(e, res, demora);
    assert.equal(e.anos, 1);
    assert.equal(e.intentos, 0);
    assert.equal(e.fase, 'fin');
    assert.equal(e.ganado, false);
    assert.equal(historias.hallazgos(e).length, 1);
  }
});

test('Finales según tiempo, decisiones, jefes y retiros, incluso sin datos nuevos', () => {
  const e = pueblo();
  const final = () => historias.epilogo(e).clave;
  assert.equal(final(), 'derrota');
  e.ganado = true;
  assert.equal(final(), 'rapido');
  e.anos = 41;
  assert.equal(final(), 'largo');
  e.retirados = [{}, {}, {}];
  assert.equal(final(), 'legado');
  e.historias = { 0: { eleccion: 0 }, 1: { eleccion: 0 }, 3: { eleccion: 0 } };
  assert.equal(final(), 'ayuda');
  e.historias[1].duelo = e.historias[3].duelo = 'L';
  assert.equal(final(), 'secretos');
  e.ganado = false;
  assert.equal(final(), 'despedida');
});

test('Los valores del pueblo incluyen la reliquia equipada, sin sumarla dos veces', () => {
  const e = ruta();
  historias.elegirHistoria(e, 0);
  e.fase = 'pueblo';
  const base = DATA.personajes.fern_inicio.stats.defensa;
  assert.equal(resumenMejora(e, e.grupo[0], encuentro(e).opciones[0]), `defensa ${base + 1} → ${base + 2}`);
  elegirPueblo(e, 0);
  assert.equal(modsCampamento(e).fern_inicio.extra.defensa, 2);
});

test('El desvío perdido deja intacta la ruta y no se repite al recargar', () => {
  const e = ruta(3);
  const antes = structuredClone(e.opciones);
  historias.elegirHistoria(e, 1);
  e.paradaActual = historias.desvio(e);
  e.fase = 'combate';
  historias.resolverDesvio(e, 'R', 2);
  const copia = JSON.parse(JSON.stringify(e));
  assert.equal(copia.anos, 3);
  assert.equal(copia.intentos, 2);
  assert.equal(copia.fase, 'mapa');
  assert.equal(historias.desvio(copia), null);
  assert.deepEqual(copia.opciones, antes);
  assert.equal(copia.oro, 150);
  assert.equal(copia.cristales, undefined);
});

test('Las ocho historias tienen respuestas y los diez hallazgos son distintos', () => {
  const premios = [];
  for (const era of historias.eras) {
    premios.push(...era.premios);
    if (era.secreto) {
      premios.push(era.secreto.premio);
      for (const id of era.secreto.equipo) assert.equal(DATA.personajes[id].origen, 'obra');
    }
    assert.equal(era.sucesos.length, 2);
    for (const suceso of era.sucesos) {
      assert.equal(suceso.dialogo.length, 2);
      assert.equal(suceso.opciones.length, 2);
    }
  }
  assert.deepEqual(premios.sort(), Object.keys(historias.reliquias).sort());
});

test('Solo se entrena dos veces por era, también al recargar y en partidas anteriores', () => {
  let e = { ...pueblo(), fase: 'mapa' };
  delete e.entrenos;
  const nivel = e.grupo[0].nivel;
  assert.equal(entrenar(e), true);
  e = JSON.parse(JSON.stringify(e));
  assert.equal(entrenar(e), true);
  assert.equal(entrenar(e), false);
  assert.equal(e.grupo[0].nivel, nivel + 2);
  e.etapa = 1;
  for (let i = 0; i < 100; i++) assert.ok(!generarOpciones(e).some(o => o.tipo === 'entrenar'));
  e.era++;
  assert.equal(entrenosLibres(e), 2);
});

test('El tope del relevo crece con la era, como mucho tres niveles de una vez', () => {
  const e = pueblo();
  e.recuerdos.push({ id: 'land' });
  const niveles = [0, 1, 2, 3].map(era => planRelevo({ ...e, era }, 'fern_inicio').niveles);
  assert.deepEqual(niveles, [2, 3, 3, 3]);
  e.grupo.find(m => m.id === 'fern_inicio').nivel = 4;
  assert.equal(planRelevo({ ...e, era: 2 }, 'fern_inicio'), null);
  assert.equal(planRelevo({ ...e, era: 3 }, 'fern_inicio').niveles, 1);
});

test('Fern y Stark empiezan con ventaja sin contaminar los datos ni las partidas guardadas', () => {
  for (const id of ['fern_inicio', 'stark_inicio']) {
    const e = viajeNuevo(id);
    assert.ok(e.grupo[0].extra.vida > 0);
    e.grupo[0].extra.vida += 100;
    assert.notEqual(viajeNuevo(id).grupo[0].extra.vida, e.grupo[0].extra.vida);
  }
  assert.deepEqual(viajeNuevo('frieren_inicio').grupo[0].extra, {});
});
