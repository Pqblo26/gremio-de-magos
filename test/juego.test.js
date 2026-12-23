import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';

// El mismo tratamiento de JSON y módulos que usa el juego, sin abrir puertos.
const vite = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, configFile: false });
after(() => vite.close());
const { DATA } = await vite.ssrLoadModule('/src/core/data.js');
const { ofertas, enviar, avanzarEncargo, ausente } = await vite.ssrLoadModule('/src/core/encargos.js');
const { tirar, GACHA, faltanGarantia } = await vite.ssrLoadModule('/src/core/gacha.js');
const { TurnBattle, MAX_RONDAS } = await vite.ssrLoadModule('/src/battle/TurnBattle.js');

test('Cartas, técnicas, banners y arte registrado', () => {
  for (const [id, c] of Object.entries(DATA.personajes)) {
    assert.ok(DATA.escuelas.escuelas[c.escuela], id);
    assert.equal(c.habilidades.length, 3, id);
    if (c.firma !== null) assert.ok(DATA.habilidades[c.firma], id + ': firma ' + c.firma);
    for (const h of c.habilidades) assert.ok(DATA.habilidades[h], id + ': ' + h);
    for (const k of ['vida','poder','mana','velocidad','defensa','control']) assert.ok(Number.isFinite(c.stats[k]), id + ': ' + k);
  }
  for (const b of GACHA.banners) {
    assert.ok(b.personajes.length, b.id);
    for (const id of b.personajes) assert.ok(DATA.personajes[id], id);
  }
  for (const recursos of [DATA.sprites, DATA.ilustraciones]) {
    for (const [id, ruta] of Object.entries(recursos)) {
      if (!id.startsWith('_')) assert.ok(existsSync('public/' + ruta), ruta);
    }
  }
});

test('La tirada de garantía concede variante y reinicia el contador tras cada premio', () => {
  const b = GACHA.banners.find(b => b.id === 'navidad');
  const e = { oro: 0, plantel: ['fern_inicio'], mods: {} };
  const tirarMal = n => tirar(e, b, n, () => 0.99);
  tirarMal(GACHA.garantia - 1);
  assert.equal(faltanGarantia(e,b), 1);
  const [premio] = tirarMal(1);
  assert.equal(premio.estado, 'nueva');
  assert.ok(e.plantel.includes(premio.id));
  assert.equal(faltanGarantia(e,b), GACHA.garantia);
  for (let i = 1; i <= GACHA.despertarMax; i++) {
    tirarMal(GACHA.garantia);
    assert.equal(e.mods[premio.id].despertar, i);
  }
  assert.equal(tirarMal(GACHA.garantia).at(-1).estado, 'repetida');
  assert.equal(e.plantel.length, 2);
});

test('Cada carta acaba una batalla automática sin valores inválidos', () => {
  const rival = DATA.equipos.rivales.halcon_gris;
  for (const id of Object.keys(DATA.personajes)) {
    let semilla = 2026;
    const rnd = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
    const cartas = [id, ...DATA.equipos.plantillaInicial.filter(x => x !== id).slice(0,4)];
    const b = new TurnBattle({ L: { cartas, formacion: '2-2-1' }, R: { cartas: rival.titulares, formacion: rival.formacion } }, rnd);
    assert.equal(b.unidades.length, 10, id);
    for (let i = 0; i < MAX_RONDAS && !b.fin; i++) {
      b.resolverRonda(b.accionesIA('L', b.accionesIA('R')));
      for (const u of b.unidades) assert.ok(Number.isFinite(u.vida) && Number.isFinite(u.mana), id);
    }
    assert.ok(['L','R','empate'].includes(b.fin?.ganador), id);
  }
});

test('Prepararse no salta al jefe de ninguna era, ni siquiera en Aureole', async () => {
  const { viajeNuevo, avanzar, ERAS, ETAPAS_POR_ERA } = await vite.ssrLoadModule('/src/core/viaje.js');
  const e = viajeNuevo('frieren_inicio');
  for (let era = 0; era < ERAS.length; era++) {
    for (let i = 1; i < ETAPAS_POR_ERA; i++) avanzar(e);
    const jefe = e.opciones[0];
    assert.equal(jefe.tipo, 'jefe');
    for (const fase of ['pueblo', 'mapa']) {
      e.fase = fase;
      avanzar(e);
      assert.equal(e.fase, 'mapa');
      assert.equal(e.era, era);
      assert.equal(e.opciones[0], jefe);
      assert.ok(!e.ganado);
    }
    avanzar(e, true);
    assert.equal(e.era, era + 1);
  }
  assert.ok(e.ganado);
});

test('Historia admite todas las cartas, incluidas las promocionales, sin duplicarlas', () => {
  const basicas = Object.keys(DATA.personajes).filter(id => !id.endsWith('_inicio') && DATA.personajes[id].origen === 'obra');
  const oro = basicas.filter(id => DATA.personajes[id].rareza === 'oro');
  const e = { plantel: basicas.filter(id => id !== oro[0]), mods: {}, oro: 0 };
  assert.ok(e.plantel.length > 16);
  const azar = [GACHA.prob.destacado + 0.01, 0];
  const [p] = tirar(e, GACHA.banners[0], 1, () => azar.shift());
  assert.equal(p.estado, 'nueva');
  assert.equal(p.id, oro[0]);
  for (const b of GACHA.banners) {
    b.personajes.forEach((id, i) => {
      const tirada = [0, (i + 0.5) / b.personajes.length];
      tirar(e, b, 1, () => tirada.shift());
      assert.ok(e.plantel.includes(id), id);
    });
  }
  assert.equal(e.plantel.length, new Set(e.plantel).size);
  assert.equal(e.plantel.length, Object.keys(DATA.personajes).filter(id => !id.endsWith('_inicio')).length);
});

test('Resultado rápido: mismos turnos, ganador, motivo y bajas que la simulación visible', async () => {
  const { resolverBatalla } = await vite.ssrLoadModule('/src/battle/TurnBattle.js');
  const g = DATA.equipos.rivales.halcon_gris;
  const l = { ...g, bonus: { sello: 1.24, coste: 0.9 }, mods: { yun: { extra: { defensa: 5 } } } };
  const bando = e => ({ ...e, cartas: e.titulares });
  const azar = semilla => () => (semilla = semilla * 48271 % 2147483647) / 2147483647;
  for (let i = 1; i <= 20; i++) {
    const visible = new TurnBattle({ simular: true, L: bando(l), R: bando(g) }, azar(i));
    for (let j = 0; j < MAX_RONDAS && !visible.fin; j++) {
      const acciones = new Map();
      visible.accionesIA('R', acciones);
      visible.accionesIA('L', acciones);
      visible.resolverRonda(acciones);
    }
    const rapido = resolverBatalla(l, g, azar(i));
    assert.deepEqual(rapido, { ...visible.fin, stats: visible.stats, rondas: visible.ronda - 1 });
    const suma = (lado,k) => rapido.stats[lado].detalle.reduce((n,r) => n + r[k],0);
    for (const [equipo,rival] of [['L','R'],['R','L']]) {
      assert.equal(suma(equipo,'kos'),rapido.stats[equipo].kos);
      assert.equal(suma(equipo,'dano'),suma(rival,'recibido'));
      assert.equal(suma(equipo,'sello'),visible.sellos[rival].max-visible.sellos[rival].vida);
    }
  }
});

test('La estrategia acumula bonos de aldea sin alterar las mejoras permanentes', async () => {
  const { prepararPartido } = await vite.ssrLoadModule('/src/core/planes.js');
  const e = { titulares:['a'], mods:{a:{ nivel:2, extra:{ poder:3 } }}, aldea:{ edificios:{ biblioteca:2, murallas:3 } } };
  const antiguo = structuredClone(e.mods);
  assert.deepEqual(prepararPartido(e,true).bonus,{ sello:1.24, coste:0.9 });
  e.plan = 'asalto';
  assert.deepEqual(prepararPartido(e,true).mods.a,{ nivel:2, extra:{poder:8,defensa:-5} });
  e.plan = 'bastion';
  assert.equal(prepararPartido(e,false).bonus.sello,1.2);
  assert.deepEqual(e.mods,antiguo);
});

test('Objetivos: cierre en la quinta fecha, prima sin sumar tramos y registro único', async () => {
  const { elegirObjetivo, progreso, archivar } = await vite.ssrLoadModule('/src/core/temporada.js');
  const e = { temporada:1, jornada:4, tabla:[{pts:24,kf:100}], oro:0, servicios:8 };
  assert.ok(elegirObjetivo(e,'duelo'));
  e.jornada++;
  assert.ok(!elegirObjetivo(e,'rutas'));
  assert.equal(progreso(e).prima,500);
  assert.ok(!archivar(e,1,'Local'));
  e.finTemporada = true;
  archivar(e,1,'Local');
  assert.ok(!archivar(e,1,'Local'));
  assert.equal(e.historial.length,1);
  assert.equal(e.oro,500);
  assert.equal(e.historial[0].servicios,8);
  assert.ok(!e.servicios && !e.objetivo);
});

test('Desafío: lunes UTC, sorteos por rol y premios únicos aunque se mejore la marca', async () => {
  const { desafio, semanaActual, configurar, puntuar } = await vite.ssrLoadModule('/src/core/semanal.js');
  const lunes = Date.UTC(2026,11,21);
  assert.equal(semanaActual(lunes - 1) + 1,semanaActual(lunes));
  for (let i = 2900; i < 2952; i++) {
    const d = desafio(i);
    assert.deepEqual(desafio(i),d);
    assert.equal(new Set(d.oferta).size,9);
    assert.equal(new Set(d.titulares).size,5);
    assert.deepEqual(d.titulares.map(id => DATA.personajes[id].rol),DATA.formaciones[d.formacion].map(s => s.rol));
    const cfg = configurar(d,d.titulares,d.formacion);
    assert.deepEqual(cfg.bonus,cfg.rival.bonus);
    const res = { cfg, fin:{ ganador:'R', motivo:'ko' }, rondas:12, sellos:{L:0.2}, stats:{R:{kos:4}} };
    assert.equal(puntuar({},res).premio,0);
    res.fin.ganador = 'L';
    const a = puntuar({},res);
    assert.equal(a.premio,DATA.semanal.primera);
    res.rondas = 7; res.sellos.L = 1; res.stats.R.kos = 0; res.fin.motivo = 'sello';
    const b = puntuar(a.ficha,res);
    assert.equal(b.premio,DATA.semanal.extra);
    assert.equal(puntuar(b.ficha,res).premio,0);
    assert.equal(b.ficha.rondas,7);
  }
});

test('Correo del norte: coste, elección única, envejecimiento y alternativas sin requisitos', async () => {
  const { elegirCarta, disponible } = await vite.ssrLoadModule('/src/core/cartasViaje.js');
  const { viajeNuevo } = await vite.ssrLoadModule('/src/core/viaje.js');
  const e = viajeNuevo('fern_inicio');
  e.grupo[0].extra = {};
  e.fase = 'cartas'; e.oro = 0;
  assert.ok(DATA.cartasViaje.every(c => c.opciones.some(o => disponible(e,o))));
  assert.ok(!elegirCarta(e,0));
  assert.ok(elegirCarta(e,1));
  assert.equal(e.oro,80);
  e.fase = 'cartas';
  assert.ok(!elegirCarta(e,1));
  e.era = 1;
  assert.ok(!elegirCarta(e,1));
  assert.ok(elegirCarta(e,0));
  assert.equal(e.grupo[0].extra.vida,10);
  assert.equal(e.anos,1);
  assert.equal(e.etapa,0);
});

test('Pergaminos: no se gastan al empatar y respetan técnicas copiadas y niveles', async () => {
  const { equipar, efectosExamen, consumir } = await vite.ssrLoadModule('/src/core/pergaminos.js');
  const e = { fase:'hub', plantel:['a','b'], mods:{a:{ nivel:2, habilidades:['x'] }} };
  assert.ok(equipar(e,'temple'));
  const r = efectosExamen(e);
  assert.equal(r.mods.b.extra.defensa,5);
  assert.equal(r.mods.a.nivel,2);
  assert.deepEqual(r.mods.a.habilidades,['x']);
  assert.ok(!e.mods.a.extra);
  consumir(e,'empate');
  assert.equal(e.pergamino,'temple');
  consumir(e,'L');
  assert.ok(!equipar(e,'temple'));
  assert.ok(equipar(e,'flujo'));
  assert.equal(efectosExamen(e).bonus.coste,0.8);
});

test('Trayectorias: edad anual, docencia reversible y partidos sin perder cartas', async () => {
  const { altas, cerrarAnio, experiencia, asignar, leccion } = await vite.ssrLoadModule('/src/core/trayectorias.js');
  const e = { temporada:1, plantel:['fern_inicio','stark','laufen','himmel','eisen','fern','ubel'], titulares:['fern_inicio'] };
  altas(e);
  for (let i=0;i<5;i++) experiencia(e,'L');
  assert.ok(!asignar(e,'fern_inicio'));
  e.titulares = ['stark'];
  assert.ok(asignar(e,'fern_inicio'));
  assert.equal(Object.values(leccion(e))[0],2);
  experiencia(e,'R',{grupo:['himmel','eisen']});
  assert.equal(e.carreras.fern_inicio.clases,1);
  assert.equal(e.carreras.himmel.encargos,1);
  const edad = e.edades.fern;
  cerrarAnio(e);
  assert.equal(e.edades.fern,edad+1);
  assert.ok(asignar(e,null));
  assert.deepEqual(leccion(e),{});
  assert.equal(e.plantel.length,7);
});

test('Torre: guardianes, intentos, rutas, bonificaciones y botín de una sola elección', async () => {
  const { torreNueva, configurarTorre, recoger, resultadoTorre } = await vite.ssrLoadModule('/src/core/torre.js');
  const azar = () => 0.21;
  for (const [grupo,g] of DATA.torre.grupos.entries()) {
    const e = torreNueva(grupo,azar);
    for (let piso = 1; piso <= 20; piso++) {
      const jefe = piso % 5 === 0;
      assert.equal(e.rivales.length,jefe ? 1 : 2);
      for (const r of [...e.rivales,{titulares:g.cartas,formacion:g.formacion}]) {
        assert.equal(new Set(r.titulares).size,5);
        assert.deepEqual(r.titulares.map(id => DATA.personajes[id].rol),DATA.formaciones[r.formacion].map(slot => slot.rol));
      }
      const cfg = configurarTorre(e);
      assert.equal(cfg.rival,e.rivales[0]);
      e.fase = 'combate';
      resultadoTorre(e,'L',4,azar);
      assert.equal(new Set(e.botin).size,3);
      assert.equal(e.botin.includes('campana'),jefe);
      const id = e.botin[0];
      assert.ok(recoger(e,id,azar));
      assert.ok(!recoger(e,id,azar));
      assert.equal(e.piso,piso+1);
    }
    const rival = e.rivales;
    for (const res of ['R','empate','R']) {
      e.fase = 'combate';
      resultadoTorre(e,res,3,azar);
      assert.equal(e.rivales,rival);
    }
    assert.equal(e.fase,'fin');
    assert.equal(e.rondas,89);
  }
});

test('Insignias de Historia y de otros modos a partir del palmarés local', async () => {
  const { insignias, personalizar } = await vite.ssrLoadModule('/src/core/insignias.js');
  const e = { tabla:[{g:2}], aldea:{fase:0} };
  assert.equal(insignias(e,()=>({})).length,4);
  assert.ok(!personalizar(e,'corona',DATA.blason.colores[0]));
  e.historial = [{g:12,puesto:1}];
  e.encargos = {completados:5}; e.aldea.fase = 2;
  const datos = { gremio_torre:{ record:5 }, gremio_viaje_record:{anos:42},
    gremio_examen_record:{pruebas:5}, gremio_semanal:{1:{ganado:true}} };
  assert.equal(insignias(e,k=>datos[k]).length,12);
  assert.ok(personalizar(e,'corona',DATA.blason.colores[0]));
});

test('Obras: coste único, requisitos, final de obra, ingresos locales y comedor', async () => {
  const { construir, terminarObra, rendimiento } = await vite.ssrLoadModule('/src/core/obras.js');
  const e = { oro:400, aldea:{fase:0} };
  assert.ok(!construir(e,'huerto','comedor'));
  assert.ok(construir(e,'puente','peaje'));
  assert.equal(e.oro,0);
  e.oro = 5000; e.aldea.fase = 2;
  assert.ok(!construir(e,'huerto','cosecha'));
  terminarObra(e.aldea); terminarObra(e.aldea);
  assert.equal(rendimiento(e.aldea,true).oro,0);
  terminarObra(e.aldea);
  assert.ok(!construir(e,'puente','paso'));
  assert.ok(construir(e,'huerto','comedor'));
  for (let i=0;i<4;i++) terminarObra(e.aldea);
  assert.equal(rendimiento(e.aldea,true).oro,35);
  assert.equal(rendimiento(e.aldea,false).oro,0);
  assert.equal(rendimiento(e.aldea,true).regreso,65);
});

test('Copa: cuatro rondas sin alterar la liga, desempate, eliminación y pago único', async () => {
  const { sortear, jugarCopa, cerrarCopa, resumenCopa } = await vite.ssrLoadModule('/src/core/copa.js');
  const e = { temporada:1, jornada:0, oro:0, gremios:Array.from({length:15},(_,i)=>({nombre:'G'+i})),
    aldea:{edificios:{}}, mods:{}, titulares:['a','b','c','d','e'], plan:'bastion' };
  const ai = () => ({ganador:'L'});
  assert.ok(sortear(e));
  assert.ok(!sortear(e));
  assert.equal(new Set(e.copa.cuadro).size,16);
  const c = jugarCopa(e,true);
  assert.equal(c.bonus.sello,1);
  cerrarCopa(e,c.eliminatoria,'empate',ai);
  assert.equal(e.copa.cuadro.length,16);
  const eliminado = structuredClone(e);
  cerrarCopa(eliminado,jugarCopa(eliminado,true).eliminatoria,'R',ai);
  assert.equal(eliminado.copa.rondas.length,4);
  assert.equal(resumenCopa(eliminado).titulo,false);
  for (const [i,j] of [0,7,15,23].entries()) {
    if (i > 0) assert.ok(!jugarCopa(e,true));
    e.jornada = j;
    const cfg = jugarCopa(e,true);
    assert.ok(!jugarCopa(e,true));
    cerrarCopa(e,cfg.eliminatoria,'L',ai);
    assert.equal(cerrarCopa(e,cfg.eliminatoria,'L',ai),null);
    assert.equal(e.jornada,j);
    assert.equal(e.plan,'bastion');
  }
  assert.equal(e.oro,680);
  assert.equal(resumenCopa(e).titulo,true);
});

test('Calendario: el visitante puede ganar por sello con menos KO', async () => {
  const { registrarCruce, caraACara } = await vite.ssrLoadModule('/src/core/actas.js');
  const e = { jornada:0, calendario:[[[1,0]],[[0,1]]] };
  registrarCruce(e,0,1,'L',{ L:{kos:1}, R:{kos:3} });
  const serie = caraACara(e,1);
  assert.deepEqual(serie[0].partido,{ ganador:0, ko:[3,1] });
  assert.equal(serie[1].partido,undefined);
});

test('Hojas opcionales de 64 px: rango de cuadros, dimensiones y rutas', async () => {
  const { valida } = await vite.ssrLoadModule('/src/core/movimiento.js');
  const f = {ruta:'prueba.png',reposo:{fps:5,cuadros:[0,1]}};
  assert.ok(valida(f,128,64));
  assert.ok(!valida(f,63,128));
  assert.ok(!valida(f,64,64));
  const { readFileSync } = await import('node:fs');
  assert.ok(valida({...f,celda:[96,80]},192,80));
  assert.ok(!valida({...f,celda:[96,80]},128,64));
  for (const [id,ficha] of Object.entries(DATA.animaciones)) {
    if (id.startsWith('_')) continue;
    assert.ok(!ficha.ataque.impacto || ficha.ataque.impacto < ficha.ataque.cuadros.length);
    assert.ok(DATA.personajes[id] || Object.values(DATA.personajes).some(p => p.base === id));
    const png = readFileSync('public/' + ficha.ruta);
    assert.ok(valida(ficha,png.readUInt32BE(16),png.readUInt32BE(20)));
  }
});

test('Posada: contactos, restricciones, pagos y obtención por otro medio', async () => {
  const { candidatos, buscar, avanzarBusqueda, fichar } = await vite.ssrLoadModule('/src/core/busqueda.js');
  const e = { temporada:1, plantel:['fern_inicio'], oro:0, aldea:{edificios:{posada:0}} };
  assert.ok(candidatos(e).every(id => DATA.personajes[id].origen === 'obra' && DATA.personajes[id].base !== 'fern'));
  assert.ok(!buscar(e,'frieren'));
  e.aldea.edificios.posada = 2;
  assert.ok(buscar(e,'frieren'));
  assert.equal(e.busqueda.restantes,8);
  assert.ok(!buscar(e,'laufen'));
  for (let i=0;i<8;i++) avanzarBusqueda(e);
  assert.ok(!fichar(e));
  e.oro = 1450;
  e.oferta = ['frieren'];
  assert.ok(!fichar(e));
  e.oferta = null;
  assert.ok(fichar(e));
  assert.equal(e.oro,0);
  assert.equal(e.plantel.length,2);
  assert.ok(buscar(e,'laufen'));
  e.plantel.push('laufen');
  avanzarBusqueda(e);
  assert.ok(!e.busqueda);
});

test('Vínculos: prioridad a titulares, exclusión de ausentes y victoria por pareja', async () => {
  const { proponer, contarVinculos, estadoVinculo } = await vite.ssrLoadModule('/src/core/vinculos.js');
  const v = DATA.vinculos.find(v => v.a === 'frieren' && v.b === 'fern');
  const e = { plantel:['fern_inicio','frieren','stark','eisen','himmel','heiter','sein','land'],
    titulares:['fern_inicio','stark','eisen','heiter','land'], mentor:'himmel' };
  const q = proponer(e,v,() => 70);
  assert.equal(q.titulares.length,5);
  assert.ok(!q.titulares.includes(e.mentor));
  assert.equal(q.desajustes,0);
  e.titulares = q.titulares;
  contarVinculos(e);
  assert.equal(estadoVinculo(e,v).victorias,1);
  e.encargos = {activo:{grupo:['frieren','sein']}};
  assert.equal(proponer(e,v,() => 70),null);
});

test('Equipos favoritos: copia independiente y cambio completo sin rescatar ausentes', async () => {
  const { guardarEquipo, usarEquipo } = await vite.ssrLoadModule('/src/core/equipos.js');
  const titulares = ['stark','eisen','fern','frieren','heiter'];
  const e = { plantel:[...titulares,'sein'],titulares:[...titulares],formacion:'2-2-1' };
  assert.ok(guardarEquipo(e,0));
  e.titulares[4] = 'sein'; e.formacion = '1-3-1';
  e.mentor = 'heiter';
  assert.ok(!usarEquipo(e,0));
  assert.equal(e.formacion,'1-3-1');
  delete e.mentor;
  assert.ok(usarEquipo(e,0));
  assert.deepEqual(e.titulares,titulares);
  assert.equal(e.formacion,'2-2-1');
  assert.notEqual(e.titulares,e.equipos[0].titulares);
});

test('Distinciones: la misma carta en dos gremios comparte título si hay empate', async () => {
  const { premiosAnuales, ranking, acumular } = await vite.ssrLoadModule('/src/core/premiosLiga.js');
  const e = {};
  const f = { id:'fern', dano:40, sello:0, kos:1, cura:0, escudo:0 };
  acumular(e,0,[f]); acumular(e,4,[f]);
  assert.equal(premiosAnuales(e).length,2);
  assert.equal(premiosAnuales(e)[0].ganadores.length,2);
  acumular(e,4,[f]);
  assert.equal(ranking(e,'kos')[0].gremio,4);
  assert.equal(ranking(e,'kos',true)[0].pj,1);
});

test('Órdenes: una prioridad solo puede seleccionar blancos válidos', async () => {
  const { preferidos, estilo } = await vite.ssrLoadModule('/src/core/ordenes.js');
  const a = { vida:45,vidaMax:100,poder:50,rol:'vanguardia' };
  const b = { vida:60,vidaMax:200,poder:38,rol:'retaguardia' };
  const sello = { sello:true };
  assert.deepEqual(preferidos([a,b],'sello'),[a]);
  assert.deepEqual(preferidos([sello,b],'sello'),[sello]);
  assert.deepEqual(preferidos([a,sello,b],'heridos'),[b]);
  assert.deepEqual(preferidos([a,b],'magia'),[a]);
  assert.deepEqual(preferidos([a],'apoyos'),[a]);
  assert.equal(estilo().tecnica,0.75);
});

test('Cada ejercicio del aula tiene exactamente una solución con las reglas del motor', async () => {
  const { prepararLeccion, intentar } = await vite.ssrLoadModule('/src/core/aula.js');
  for (const [i,l] of DATA.aula.lecciones.entries()) {
    const soluciones = prepararLeccion(i).opciones.filter((_,k) => intentar(prepararLeccion(i),k)?.exito);
    assert.equal(soluciones.length,1,l.nombre);
  }
});

test('Encargos: rotación, pago congelado, regreso único entre temporadas', () => {
  const e = { temporada:1, jornada:0, aldea:{ edificios:{}, habitantes:0 }, oro:0,
    plantel:Object.keys(DATA.personajes).slice(0,20), titulares:[] };
  for (const b of DATA.aldea.edificios) e.aldea.edificios[b.id] = 1;
  const ids = new Set();
  for (; e.jornada < 30; e.jornada++) {
    assert.deepEqual(ofertas(e).map(m => m.duracion),[1,2,3]);
    ofertas(e).forEach(m => ids.add(m.id));
  }
  assert.equal(ids.size,9);
  e.jornada = 29;
  const m = ofertas(e)[2], a = e.plantel[0], b = e.plantel.find(id => DATA.personajes[id].base !== DATA.personajes[a].base);
  e.titulares = [a];
  assert.ok(!enviar(e,m.id,[a,b]));
  e.titulares = [];
  assert.ok(!enviar(e,m.id,[a,a]));
  assert.ok(enviar(e,m.id,[a,b]));
  assert.ok(!enviar(e,m.id,[a,b]));
  const pago = e.encargos.activo.oro;
  assert.ok(ausente(e,a));
  e.aldea.edificios[m.edificio]++;
  avanzarEncargo(e);
  e.temporada++; e.jornada = 0;
  avanzarEncargo(e);
  assert.equal(e.oro,0);
  avanzarEncargo(e); avanzarEncargo(e);
  assert.equal(e.oro,pago);
  assert.ok(!ausente(e,b));
  assert.equal(e.encargos.completados,1);
});
