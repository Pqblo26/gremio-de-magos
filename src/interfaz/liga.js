// Clasificación de la Liga de la Asociación, con el próximo rival y las jornadas que vienen.
import { viva, t, retrato } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { fondo } from '../core/fondos.js';
import { disponible } from '../core/descubrimiento.js';

export function mostrarLiga(scene) {
  const e = scene.e, { g, idx } = scene.rivalDeJornada(), tabla = scene.clasificacion();
  fondo(scene, 'liga');
  const filas = tabla.map((f, k) => `<tr class="${f.i === 0 ? 'yo' : f.i === idx ? 'riv' : ''}"><td class="t ${k < 1 ? 'pri' : k >= 13 ? 'cola' : ''}">${k + 1}</td><td><span>${blason(scene, f.i, 2.3)}<b class="t">${t(scene.nombreGremio(f.i))}</b></span></td>${[f.pj, f.g, f.e, f.p, `${f.kf}-${f.kc}`, f.kf - f.kc].map((v) => `<td>${v}</td>`).join('')}<td class="t">${f.pts}</td></tr>`).join('');
  const desde = Math.max(0, Math.min(e.jornada, e.calendario.length - 4));
  const fechas = e.calendario.slice(desde, desde + 4).map((ps, k) => {
    const j = desde + k, [a, b] = ps.find((p) => p.includes(0)), r = a || b;
    return `<div class="${j === e.jornada ? 'si' : ''}"><b class="t">J${j + 1}</b>${retrato(scene, e.gremios[r - 1].titulares[0], 3.6, '#ef9aa0')}<span><b class="t">${t(scene.nombreGremio(r))}</b><small>${j < e.jornada ? 'Jugada' : a === 0 ? 'En casa' : 'Fuera'}</small></span></div>`;
  }).join('');
  pintarSeccion(scene, 'Liga', [`Temporada ${e.temporada}`, `Jornada ${Math.min(e.jornada + 1, 30)} de 30`], `
    <div class="panel tabla1"><table><thead><tr><th></th><th>Gremio</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>KO</th><th>Dif</th><th>Pts</th></tr></thead><tbody>${filas}</tbody></table></div>
    <div class="derecha0"><div class="rival0">${viva(g.titulares[0], 40, 'left:50%;translate:-50% 0;top:0')}<div class="panel"><span><small>Próximo rival</small><b class="t">${t(g.nombre)}</b></span>${disponible(e, 'estrategia') ? '<button class="btn chico azu" data-a="ir:estrategia">Analizar</button>' : ''}</div></div>
      <div class="panel fechas0">${fechas}</div>
      <div class="panel reglas0">Victoria 3 puntos, empate 1. Desempata la diferencia de KO. Los tres últimos cobran medio premio.</div></div>`, { clase: 'liga' });
}
