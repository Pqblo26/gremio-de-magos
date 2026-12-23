// La Sede: el próximo combate a toda pantalla. Tu equipo a un lado, el rival al otro y un tajo de luz en medio.
// Debajo, el botón de jugar; en las esquinas, el entrenamiento de hoy y el carruaje.
import { ico, t } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { persona, LUZ } from './magia.js';
import { repartir } from './equipo.js';
import { DATA } from '../core/data.js';
import { fondo } from '../core/fondos.js';
import { campoDe } from '../core/hudCombate.js';
import { nivel, puntosEntreno, vidaEntreno } from '../core/aldea.js';
import { disponible, novedad } from '../core/descubrimiento.js';
import { planActual } from '../core/planes.js';
import { candidatos } from '../core/busqueda.js';
import { modsDe, modDe } from '../core/progreso.js';
import { abrirFicha } from './ventana.js';

const FOCOS = [['poder', 'Poder', 'baston'], ['defensa', 'Defensa', 'murallas'], ['control', 'Control', 'grimorio'], ['velocidad', 'Velocidad', 'rayo']];

export function mostrarSede(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, { g, local, idx } = scene.rivalDeJornada(), listo = e.titulares.length === 5;
  const pos = scene.clasificacion().findIndex((f) => f.i === 0) + 1, posR = scene.clasificacion().findIndex((f) => f.i === idx) + 1;
  const med = (ids, m) => Math.round(scene.mediaEquipo(ids, m)), sello = local && nivel(e.aldea, 'murallas');
  if (!quieta) fondo(scene, `campo_${campoDe({ modo: 'historia', rival: g, arena: { casa: local, fase: e.aldea.fase } })}`, { clima: 'petalos', ancla: 1 });
  // Los dos equipos, en su formación y cara a cara
  const hueste = (ids, f, der) => { const F = DATA.formaciones[f], hu = repartir(ids, f), xs = F.map((p) => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs); return hu.map((q, i) => { if (!q) return ''; const p = F[i], x = 5 + (p.x - x0) / (x1 - x0) * 27 - (p.y - .5) * 8; return persona(q, { x: der ? 100 - x : x, y: 30 + p.y * 68, s: 13.5 + p.y * 7, c: LUZ[p.rol], gira: der, a: `ficha:${q}`, cl: 'muda12' }); }).join(''); };
  const ultimos = e.ultimos.slice(0, 5).map((x) => { const r = /Victoria/.test(x) ? 'V' : /Empate/.test(x) ? 'E' : 'D'; return `<i class="gema12 f-${r}" title="${t(x)}"></i>`; }).reverse().join('');
  const lado = (i, ids, m, p, der) => `<div class="abs bando12 ${der ? 'der' : ''}">${blason(scene, i, 9)}<div><b class="nomb12" style="font-size:${Math.min(4, 4 * 17 / scene.nombreGremio(i).length).toFixed(2)}rem">${t(scene.nombreGremio(i))}</b><span class="luz12">${p}.º en la liga ${der ? '' : ultimos}</span></div><u class="t">${med(ids, m)}</u></div>`;
  const pts = puntosEntreno(e.aldea).toLocaleString('es-ES'), vida = vidaEntreno(e.aldea), extra = vida ? ` y +${vida.toLocaleString('es-ES')} de vida` : '';
  const entreno = !listo ? '<button class="btn oro chico" data-a="ir:alineacion">Completar equipo</button>'
    : !disponible(e, 'entreno') ? ''
      : `<b class="t luz12">Entrenar</b><div class="${e.entrenado ? 'hecho12' : ''}">${FOCOS.map(([k, n, i]) => `<button data-a="entrenar:${k}" ${e.entrenado ? 'disabled' : ''} title="${e.entrenado ? 'Vuelve tras la próxima batalla' : `Los cinco titulares ganan +${pts} de ${n.toLowerCase()}${extra}, para siempre`}"><i class="hexa12">${ico(i, 3.4)}</i><span class="luz12">${n}</span></button>`).join('')}</div><small class="luz12">${e.entrenado ? 'Hecho por hoy' : `+${pts} a los cinco`}</small>`;
  const hay = e.oferta || (e.carruajes.listos && candidatos(e).length), nota = novedad(e);
  pintarSeccion(scene, 'Sede', [`Jornada ${Math.min(e.jornada + 1, 30)}`, local ? 'En casa' : 'Fuera de casa', sello && `${ico('cristal', 2.4)}Sello +${8 * sello} %`, disponible(e, 'estrategia') && `${ico('grimorio', 2.4)}${planActual(e).nombre}`], `
    <div class="abs tajo12"><i></i></div>
    <div class="abs lid12">${hueste(e.titulares, e.formacion)}${hueste(g.titulares, g.formacion, true)}</div>
    ${lado(0, e.titulares, modsDe(e), pos)}${lado(idx, g.titulares, g.mods, posR, true)}
    <b class="abs vs12">VS</b>
    <div class="abs mando12"><button class="btn chico" data-a="simular" ${listo ? '' : 'disabled'}>Ver simulación</button><button class="btn ver jugar12" data-a="jugar" ${listo ? '' : 'disabled'}>Jugar</button><button class="btn chico" data-a="rapido" ${listo ? '' : 'disabled'}>Resultado rápido</button></div>
    ${nota ? `<span class="abs nota12 luz12">${t(nota)}</span>` : ''}
    <div class="abs entreno12">${entreno}</div>
    ${hay ? `<button class="abs coche12" data-a="ir:carruaje" title="${t(scene.textoCarruaje())}">${ico('carruaje', 9)}<b class="t luz12">Abrir carruaje</b></button>` : ''}`, {
    quieta, clase: 'sede12', libre: true,
    acciones: {
      jugar: () => scene.jugar(false), simular: () => scene.jugar(true), rapido: () => scene.rapido(),
      entrenar: (k) => { scene.entrenar(k); guardar(e); scene.aviso = `Tus titulares ganan +${pts} de ${FOCOS.find((f) => f[0] === k)[1].toLowerCase()}${extra}.`; mostrarSede(scene, guardar, { quieta: true }); },
      ficha: (q) => abrirFicha(scene, q, { mods: e.titulares.includes(q) ? modDe(e, q) : g.mods?.[q], tiene: e.plantel.includes(q) }),
    },
  });
}
