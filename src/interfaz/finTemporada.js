// Fin de temporada: podio, premio de liga, objetivo del año y tu equipo celebrándolo (o no).
import { pintar, ico, t, urlSprite, viva } from './capa.js';
import { blason } from './marco.js';
import { circulo } from './magia.js';
import { fondo } from '../core/fondos.js';
import { CRISTALES } from '../core/cristales.js';
import { objetivo, progreso } from '../core/temporada.js';

export function mostrarFinTemporada(scene, guardar) {
  const e = scene.e, cl = scene.clasificacion(), pos = cl.findIndex((f) => f.i === 0) + 1, premio = scene.premioLiga(pos), cr = CRISTALES.finTemporada(pos), { prima, valor } = progreso(e), ob = objetivo(e);
  fondo(scene, 'liga', { clima: pos <= 3 ? 'petalos' : 'polvo' });
  const jefe = pos === 1 ? (e.titulares.includes(e.inicial) ? e.inicial : e.titulares[0]) : cl[0].i ? e.gremios[cl[0].i - 1].titulares[0] : e.inicial;
  const col = (k) => { const f = cl[k]; return `<div class="p${k + 1} ${f.i ? '' : 'yo'}">${blason(scene, f.i, k ? 7 : 9)}<b class="t">${t(scene.nombreGremio(f.i))}</b><div><u class="t">${k + 1}.º</u><small>${f.pts} puntos</small></div></div>`; };
  const resto = cl.map((f, k) => [f, k]).slice(3, 8); if (pos > 8) resto.push([cl[pos - 1], pos - 1]);
  const dato = (i, n, v) => `<div>${ico(i, 3.4)}<span>${n}</span><b class="t">${v}</b></div>`;
  pintar(scene, `<div class="abs vela12 modo13v"></div><b class="abs tit fin0">${pos === 1 ? '¡Campeones de la liga!' : `Fin de la temporada ${e.temporada}`}</b>
    <div class="abs campeon0">${circulo(38, { n: 7, c: '#ffd45c', suelo: true })}${viva(jefe, 44, 'position:relative')}</div>
    <div class="abs podio0">${col(1)}${col(0)}${col(2)}</div>
    <div class="abs cobro0"><b class="t">Habéis quedado ${pos}.º</b>${dato('oro', 'Premio de liga', `+${premio}`)}${dato('cristal', 'Cristales', `+${cr}`)}${dato('temporada', `${t(ob.nombre)}<small>${t(ob.unidad)}: ${valor}</small>`, `+${prima}`)}<p class="sub">El nivel máximo de tu gente sube a ${Math.min(10, e.temporada + 1)}. Los rivales también buscan fichajes.</p><button class="btn ver" data-a="nueva">Nueva temporada</button></div>
    <div class="abs resto0">${resto.map(([f, k]) => `<div class="${f.i ? '' : 'yo'}"><b class="t">${k + 1}</b>${blason(scene, f.i, 2.6)}<span class="t">${t(scene.nombreGremio(f.i))}</span><small>${f.pts}</small></div>`).join('')}</div>
    <div class="abs cinco0 ${pos <= 3 ? 'fiesta' : ''}">${e.titulares.map((q, i) => `<span class="px" style="background-image:url(${urlSprite(q)});animation-delay:${i * .13}s"></span>`).join('')}</div>`, {
    clase: 'finT', acciones: {
      nueva: () => { if (!scene.renovar()) return; guardar(e); scene.tab = 'plaza'; scene.aviso = `Empieza la temporada ${e.temporada}. Has cobrado ${premio + prima} oro y ${cr} cristales de premio.`; scene.mostrar(); },
    },
  });
}
