import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { appendFileSync } from 'node:fs';

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null } });
try {
  const { DATA } = await vite.ssrLoadModule('/src/core/data.js');
  const { TurnBattle, MAX_RONDAS } = await vite.ssrLoadModule('/src/battle/TurnBattle.js');
  const { Battle } = await vite.ssrLoadModule('/src/battle/Battle.js');
  const { INICIALES } = await vite.ssrLoadModule('/src/core/viaje.js');
  const halcon = DATA.equipos.rivales.halcon_gris;
  const navidad = DATA.banners.banners.find(b => b.id === 'navidad');
  const rivales = DATA.examen.pruebas.at(-1);
  const azar = semilla => () => (semilla = semilla * 48271 % 2147483647) / 2147483647;
  const mods = (cartas, nivel) => Object.fromEntries(cartas.map(id => [id, { nivel }]));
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
  resumen.push('', 'Examen, escenario de referencia en tiempo real. Cuatro entrenamientos sobre el equipo inicial, sin fichajes ni hechizos copiados, contra la escolta de Serie.', '');
  for (const id of INICIALES) {
    const L = equipo(id);
    L.mods = mods(L.cartas, 4);
    const R = { cartas: rivales.fijo.titulares, formacion: rivales.fijo.formacion, mods: mods(rivales.fijo.titulares, rivales.nivel) };
    const resultados = { L: 0, R: 0, empate: 0 };
    for (let i = 0; i < 20; i++) {
      const b = new Battle({ simular: true, L, R }, azar(1709 + i * 577));
      for (let j = 0; j < 7200 && !b.fin; j++) {
        b.update(1 / 30);
        b.fx.length = b.textos.length = 0;
      }
      assert.ok(b.fin && Object.hasOwn(resultados, b.fin.ganador), 'Examen sin final: ' + id);
      assert.ok(b.unidades.every(u => [u.x,u.y,u.vida,u.mana].every(Number.isFinite)));
      resultados[b.fin.ganador]++;
    }
    resumen.push('- ' + id + ' · ' + resultados.L + ' victorias, ' + resultados.empate + ' empates y ' + resultados.R + ' derrotas.');
  }
  console.log(resumen.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, resumen.join('\n') + '\n');
} finally {
  await vite.close();
}
