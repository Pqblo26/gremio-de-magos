// La Sede: cartel de la próxima batalla, entrenamiento de la jornada, últimos resultados y carruaje.
import { viva, ico, t, retrato, conVentana } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { DATA } from '../core/data.js';
import { fondo } from '../core/fondos.js';
import { FASES, nivel, puntosEntreno, vidaEntreno } from '../core/aldea.js';
import { disponible, novedad } from '../core/descubrimiento.js';
import { planActual } from '../core/planes.js';
import { candidatos } from '../core/busqueda.js';
import { modsDe, modDe } from '../core/progreso.js';
import { abrirFicha } from '../core/ficha.js';

const FOCOS = [['poder', 'Poder', 'Puntería de Zoltraak', 'espadas'], ['defensa', 'Defensa', 'Aguantar la barrera', 'murallas'], ['control', 'Control', 'Meditar ocultando maná', 'farolillo'], ['velocidad', 'Velocidad', 'Esquivar como Stark', 'rayo']];

export function mostrarSede(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, { g, local, idx } = scene.rivalDeJornada(), listo = e.titulares.length === 5;
  const pos = scene.clasificacion().findIndex((f) => f.i === 0) + 1, posR = scene.clasificacion().findIndex((f) => f.i === idx) + 1;
  const med = (ids, m) => Math.round(scene.mediaEquipo(ids, m)), sello = local && nivel(e.aldea, 'murallas');
  if (!quieta) fondo(scene, 'sede');
  const lado = (i, ids, m, p) => `<div class="lado0">${blason(scene, i, 6)}<b class="t">${t(scene.nombreGremio(i))}</b><small>${p}.º en la liga</small><u class="t">${med(ids, m)}</u><div class="caras0">${ids.map((q) => `<button data-ficha="${q}" data-a="ficha:${q}">${retrato(scene, q, 4, i ? '#ef9aa0' : '#bfe0f7')}</button>`).join('')}</div></div>`;
  const nota = novedad(e) || (disponible(e, 'estrategia') ? `Plan para hoy: ${planActual(e).nombre}` : '');
  // En el cartel sale tu inicial, si juega, y el mejor rival que no sea el mismo personaje.
  const base = (q) => DATA.personajes[q]?.base, yo = e.titulares.includes(e.inicial) ? e.inicial : e.titulares[0] || e.inicial;
  const el = [...g.titulares].filter((q) => base(q) !== base(yo)).sort((a, b) => scene.mediaEquipo([b], g.mods) - scene.mediaEquipo([a], g.mods))[0];
  // Entrenamiento
  const pts = puntosEntreno(e.aldea).toLocaleString('es-ES'), vida = vidaEntreno(e.aldea), extra = vida ? ` y +${vida.toLocaleString('es-ES')} de vida` : '';
  const entreno = !listo ? `<b class="t">Falta gente</b><p>Completa los cinco puestos para entrenar y jugar la jornada.</p><button class="btn oro chico" data-a="ir:alineacion">Completar equipo</button>`
    : !disponible(e, 'entreno') ? '<b class="t">Tu primera jornada</b><p>Con «Jugar» diriges la batalla, con «Ver simulación» la miras y con «Resultado rápido» vas directo al marcador.</p>'
      : e.entrenado ? '<b class="t">Entrenamiento</b><p>Ya habéis entrenado. Vuelve tras la próxima batalla.</p>'
        : `<b class="t">Entrenamiento</b><p>Los cinco titulares ganan +${pts} en lo que elijas${extra}, para siempre.</p><div class="focos0">${FOCOS.map(([k, n, d, i]) => `<button data-a="entrenar:${k}">${ico(i, 3)}<span><b class="t">${n}</b><small>${d}</small></span></button>`).join('')}</div>`;
  const ult = e.ultimos.slice(0, 3).map((x) => { const r = /Victoria/.test(x) ? 'V' : /Empate/.test(x) ? 'E' : 'D'; return `<div><i class="t r${r}">${r}</i>${t(x.replace(/^(J\d+): (Victoria|Empate|Derrota) /, '$1 · '))}</div>`; }).join('');
  const hay = e.oferta || (e.carruajes.listos && candidatos(e).length);
  pintarSeccion(scene, 'Sede', [`${pos}.º en la liga`, `${FASES[e.aldea.fase].nombre} · ${e.aldea.habitantes.toLocaleString('es-ES')} hab.`], `
    <div class="cartel0"><div class="duelo0">${viva(yo, 45, 'left:1rem;bottom:0')}${viva(el, 50, 'right:1rem;bottom:0')}<div class="vs0"><b class="tit">VS</b></div></div>
      <div class="panel marcador0"><div class="cab1"><b class="t">Jornada ${Math.min(e.jornada + 1, 30)}</b><span>${local ? 'En casa' : 'Fuera de casa'}${sello ? ` · sello +${8 * sello} %` : ''} · rival en ${g.formacion}</span><em>${t(nota)}</em></div>
        <div class="lados0">${lado(0, e.titulares, modsDe(e), pos)}${lado(idx, g.titulares, g.mods, posR)}</div>
        <div class="tres0"><button class="btn ver" data-a="jugar" ${listo ? '' : 'disabled'}>Jugar</button><button class="btn" data-a="simular" ${listo ? '' : 'disabled'}>Ver simulación</button><button class="btn" data-a="rapido" ${listo ? '' : 'disabled'}>Resultado rápido</button></div></div></div>
    <div class="lateral0"><div class="panel">${entreno}</div>
      <div class="panel"><b class="t">Últimos resultados</b><div class="ult0">${ult || '<p>Aún no habéis jugado esta temporada.</p>'}</div></div>
      <div class="panel carr0">${ico('carruaje', 5)}<span><b class="t">Carruaje de viajeros</b><p>${t(scene.textoCarruaje())}</p>${hay ? '<button class="btn chico oro" data-a="ir:carruaje">Abrir carruaje</button>' : ''}</span></div></div>`, {
    quieta, clase: 'sede',
    acciones: {
      jugar: () => scene.jugar(false), simular: () => scene.jugar(true), rapido: () => scene.rapido(),
      entrenar: (k) => { scene.entrenar(k); guardar(e); scene.aviso = `Tus titulares ganan +${pts} de ${FOCOS.find((f) => f[0] === k)[1].toLowerCase()}${extra}.`; mostrarSede(scene, guardar, { quieta: true }); },
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: e.titulares.includes(q) ? modDe(e, q) : g.mods?.[q], tiene: e.plantel.includes(q) })),
    },
  });
}
