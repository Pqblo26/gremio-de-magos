import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { appendFileSync } from 'node:fs';

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { DATA } = await vite.ssrLoadModule('/src/core/data.js');
  const { TurnBattle, MAX_RONDAS, resolverBatalla } = await vite.ssrLoadModule('/src/battle/TurnBattle.js');
  const { Battle } = await vite.ssrLoadModule('/src/battle/Battle.js');
  const { INICIALES } = await vite.ssrLoadModule('/src/core/viaje.js');
  const halcon = DATA.equipos.rivales.halcon_gris;
  const navidad = DATA.banners.banners.find(b => b.id === 'navidad');
  const azar = semilla => () => (semilla = semilla * 48271 % 2147483647) / 2147483647;
  const mods = (cartas, nivel) => Object.fromEntries(cartas.map(id => [id, { nivel }]));
  // En el Examen cada inicial lleva además su ventaja.
  const modsExamen = (cartas, nivel) => Object.fromEntries(cartas.map(id => [id, { nivel, extra: DATA.examen.iniciales[id]?.extra }]));
  function equipo(id) {
    const cartas = [id];
    for (const hueco of DATA.formaciones['2-2-1']) {
      const rol = hueco.rol;
      const plazas = DATA.formaciones['2-2-1'].filter(s => s.rol === rol).length;
      if (cartas.filter(c => DATA.personajes[c].rol === rol).length < plazas)
        cartas.push(DATA.equipos.plantillaInicial.find(c => !cartas.includes(c) && DATA.personajes[c].rol === rol));
    }
    return { cartas, formacion: '2-2-1' };
  }

  const resumen = ['## Simulaciones con IA en ambos bandos', '',
    'Partida rápida contra Halcón Gris, sin mejoras. La carta indicada ocupa su rol en la formación inicial. Las variantes son una referencia de potencia, no opciones de inicio.', '',
    '| Carta | Victorias | Empates | Derrotas | Rondas medias |', '|---|---:|---:|---:|---:|'];
  for (const id of [...INICIALES, ...navidad.personajes]) {
    const resultados = { L: 0, R: 0, empate: 0 };
    let rondas = 0;
    for (let i = 0; i < 200; i++) {
      const b = new TurnBattle({ simular: true, L: equipo(id), R: { cartas: halcon.titulares, formacion: halcon.formacion } }, azar(1765 + i * 577));
      while (!b.fin && b.ronda <= MAX_RONDAS) {
        b.resolverRonda(b.accionesIA('L', b.accionesIA('R')));
        rondas++;
      }
      assert.ok(b.fin && Object.hasOwn(resultados, b.fin.ganador), id);
      resultados[b.fin.ganador]++;
      for (const lado of ['L','R']) assert.ok(b.stats[lado].kos <= 5, 'Más bajas que magos');
    }
    resumen.push('| ' + [id, resultados.L, resultados.empate, resultados.R, (rondas / 200).toFixed(1)].join(' | ') + ' |');
  }
  // Curva de dificultad. Mantenemos el mismo equipo y lo entrenamos tras cada
  // prueba. Los rivales se muestrean por rol y rareza, sin cartas promocionales.
  const candidatos = Object.keys(DATA.personajes).filter(id =>
    DATA.personajes[id].origen === 'obra' && !id.endsWith('_inicio'));
  function contrincante(prueba, rnd) {
    const tomar = lista => lista[Math.floor(rnd() * lista.length)];
    const cartas = [];
    if (prueba.fijo) cartas.push(...prueba.fijo.titulares);
    else for (const { rol } of DATA.formaciones['2-2-1']) {
      const libres = candidatos.filter(id => !cartas.includes(id));
      const pool = libres.filter(id => prueba.rarezas.includes(DATA.personajes[id].rareza));
      const preferidas = pool.filter(id => DATA.personajes[id].rol === rol);
      cartas.push(tomar(preferidas.length ? preferidas : pool.length ? pool : libres));
    }
    return { cartas, formacion: prueba.fijo?.formacion || tomar(Object.keys(DATA.formaciones)),
      mods: mods(cartas, prueba.nivel) };
  }

  resumen.push('', 'Examen · combates independientes en tiempo real con IA. Se entrena al equipo inicial una vez por ronda superada, sin fichajes ni hechizos copiados. Rivales aleatorios por rol y rareza salvo la escolta fija de Serie.', '',
    '| Prueba | Inicial | Victorias | Empates | Derrotas |',
    '|---|---|---:|---:|---:|');
  for (const [nivel, prueba] of DATA.examen.pruebas.entries()) {
    for (const id of INICIALES) {
      const L = equipo(id);
      L.mods = modsExamen(L.cartas, nivel);
      const resultados = { L: 0, R: 0, empate: 0 };
      for (let i = 0; i < 50; i++) {
        const R = contrincante(prueba, azar(591 + i * 389));
        const b = new Battle({ simular: true, L, R }, azar(1709 + i * 577));
        for (let j = 0; j < 7200 && !b.fin; j++) {
          b.update(1 / 30);
          b.fx.length = b.textos.length = 0;
        }
        assert.ok(b.fin && Object.hasOwn(resultados, b.fin.ganador), 'Examen sin final: ' + id);
        assert.ok(b.unidades.every(u => [u.x,u.y,u.vida,u.mana].every(Number.isFinite)));
        resultados[b.fin.ganador]++;
      }
      resumen.push('| ' + [prueba.nombre, id, resultados.L, resultados.empate, resultados.R].join(' | ') + ' |');
    }
  }
  // Repetimos la final con distintos compañeros de draft. Se elige el rol que
  // falta en la formación y el último compañero es plata. No se toca el balance.
  resumen.push('', 'Final con 50 grupos por inicial · dos formaciones y cuatro entrenamientos. Con 2-2-1 repetimos los mismos grupos y semillas bajando solo el nivel de la escolta de Serie.', '',
    '| Inicial | Formación | Nivel rival | Victorias | Empates | Derrotas |',
    '|---|---|---:|---:|---:|---:|');
  for (const id of INICIALES) {
    const final = DATA.examen.pruebas.at(-1);
    const escenarios = [['2-2-1', final.nivel], ['1-3-1', final.nivel]];
    for (let nivel = final.nivel - 1; nivel >= 0; nivel--) escenarios.push(['2-2-1', nivel]);
    for (const [formacion, nivel] of escenarios) {
      const puntos = { L: 0, R: 0, empate: 0 };
      for (let i = 0; i < 50; i++) {
        const rnd = azar(329 + i * 1789);
        const cartas = [id];
        const roles = DATA.formaciones[formacion].map(s => s.rol);
        roles.splice(roles.indexOf(DATA.personajes[id].rol), 1);
        for (const rol of roles) {
          const usados = cartas.map(k => DATA.personajes[k].base);
          const libres = candidatos.filter(k => !usados.includes(DATA.personajes[k].base) &&
            (DATA.personajes[k].rareza === 'plata' || (cartas.length < 4 && DATA.personajes[k].rareza === 'bronce')));
          const preferidos = libres.filter(k => DATA.personajes[k].rol === rol);
          const bolsa = preferidos.length ? preferidos : libres;
          cartas.push(bolsa[Math.floor(rnd() * bolsa.length)]);
        }
        const L = { cartas, formacion, mods: modsExamen(cartas, 4) };
        const R = contrincante({ ...final, nivel }, rnd);
        const b = new Battle({ simular: true, L, R }, azar(1709 + i * 577));
        for (let j = 0; j < 7200 && !b.fin; j++) {
          b.update(1 / 30);
          b.fx.length = b.textos.length = 0;
        }
        assert.ok(b.fin && Object.hasOwn(puntos, b.fin.ganador));
        puntos[b.fin.ganador]++;
      }
      resumen.push('| ' + [id, formacion, nivel, puntos.L, puntos.empate, puntos.R].join(' | ') + ' |');
    }
  }
  const jornadas = [];
  for (let j = 0; j < 31; j++) {
    const inicio = performance.now();
    for (let i = 0; i < 8; i++) {
      const L = equipo(INICIALES[i % 3]);
      resolverBatalla({ ...L, titulares: L.cartas }, halcon, azar(632 + j * 8 + i));
    }
    if (j) jornadas.push(performance.now() - inicio);
  }
  jornadas.sort((a,b) => a - b);
  resumen.push('', 'Coste de ocho combates sin dibujo (30 jornadas tras calentamiento) · mediana ' +
    jornadas[15].toFixed(2) + ' ms · p95 ' + jornadas[28].toFixed(2) + ' ms en el runner de Node.');
  console.log(resumen.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumen.join('\n') + '\n');
} finally {
  await vite.close();
}
