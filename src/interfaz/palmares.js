// Objetivo de la temporada, palmarés de los años anteriores y líderes de la liga.
import { t, ico, retrato, viva, barrah, enSuSitio } from './capa.js';
import { estampa, muneco } from './estampa.js';
import { pintarSeccion, blason } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { modDe } from '../core/progreso.js';
import { objetivo, progreso, elegirObjetivo } from '../core/temporada.js';
import { CATEGORIAS, ranking } from '../core/premiosLiga.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

export function mostrarTemporada(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, hs = e.historial || [], abierto = e.jornada < 5, act = objetivo(e), ver = hs.find((r) => r.temporada === scene.anio) || hs[0], re = () => mostrarTemporada(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'liga');
  const meta = (o, n) => {
    const { valor, grado } = progreso(e, o), si = o === act;
    return `<div class="panel meta3 ${si ? 'si' : ''}">${estampa(['bt_patio', 'bt_bosque', 'bt_aldea'][n % 3], e.titulares.slice(0, 5).map((id, k) => muneco(id, [50, 28, 72, 10, 90][(k + n) % 5], { alto: 10, pie: 6, gira: [72, 90].includes([50, 28, 72, 10, 90][(k + n) % 5]) })).join(''), { cl: 'escena11', y: 95 })}<b class="t">${o.nombre}</b><small>${o.unidad}: ${valor}</small>${barrah(valor / o.metas[2] * 100)}<div>${o.metas.map((m, j) => `<span class="${j < grado ? 'si' : ''}"><i class="medalla8 m${j}" title="${['Bronce', 'Plata', 'Oro'][j]}">${j < grado ? '✓' : ''}</i><b>${m}</b><em class="t">${ico('oro', 2)}${o.premios[j]}</em></span>`).join('')}</div>
      <button class="btn chico ${si ? 'oro' : 'ver'}" data-a="objetivo:${o.id}" ${abierto && !si ? '' : 'disabled'}>${si ? 'Objetivo activo' : abierto ? `Elegir ${o.nombre}` : 'Cerrado'}</button></div>`;
  };
  const premios = (r) => CATEGORIAS.map(([k, n]) => {
    const p = r.distinciones?.find((d) => d.k === k), g = p?.ganadores[0];
    return `<div class="${p?.ganadores.some((x) => x.gremio === 0) ? 'yo' : ''}"><small>${n}</small>${g && DATA.personajes[g.id] ? `${retrato(scene, g.id, 4.2, '#7fc4f5')}<span><b class="t">${t(DATA.personajes[g.id].nombre)}</b><small>${t(scene.nombreGremio(g.gremio))}${p.ganadores.length > 1 ? ` y ${p.ganadores.length - 1} más` : ''}</small></span><i>${p.valor.toLocaleString('es-ES')}</i>` : '<span>Sin registro</span>'}</div>`;
  }).join('');
  const titulos = hs.filter((r) => r.puesto === 1).length, copas = hs.filter((r) => r.copa?.titulo).length;
  pintarSeccion(scene, 'Temporada', [`Año ${e.temporada}`, hs.length && `${titulos} ligas y ${copas} copas`], `<div class="metas3">${DATA.objetivos.map(meta).join('')}</div>
    <p class="panel nota3 aviso3">${abierto ? 'Elige tu objetivo antes de acabar la jornada 5.' : `Objetivo cerrado: ${act.nombre}.`} Al terminar cobras el mejor tramo que alcances. Ahora serían ${progreso(e).prima} de oro.</p>
    ${hs.length ? `<div class="panel tabla1"><table><thead><tr><th>Año</th><th>Campeón</th><th>Puesto</th><th>Pts</th><th>G/E/P</th><th>KO</th><th>Prima</th></tr></thead><tbody>${hs.map((r) => `<tr class="${r === ver ? 'yo' : ''}" data-a="anio:${r.temporada}"><td class="t">${r.temporada}</td><td><span><b class="t">${t(r.campeon)}</b></span></td><td class="t ${r.puesto === 1 ? 'pri' : ''}">${r.puesto}.º</td><td>${r.pts}</td><td>${r.g}/${r.empates}/${r.p}</td><td>${r.kf}-${r.kc}</td><td>${r.prima}</td></tr>`).join('')}</tbody></table></div>
      <div class="panel premios3"><b class="t">Distinciones del año ${ver.temporada}</b>${premios(ver)}<small>Copa: ${t(ver.copa?.campeon || 'sin resolver')}</small></div>`
    : `<div class="panel vacia3 vitrina11"><div>${[1, 2, 3, 4, 5].map((k) => `<span>${ico('liga', 7)}<small class="t">Año ${k}</small></span>`).join('')}</div><b class="t">Tu vitrina está vacía</b></div>`}`, {
    quieta, clase: 'temporada', acciones: { objetivo: (id) => { if (!elegirObjetivo(e, id)) return; guardar(e); sfx('ok'); re(); }, anio: (n) => { scene.anio = +n; enSuSitio('.tabla1', re); } },
  });
}

export function mostrarLideres(scene, { quieta = false } = {}) {
  const e = scene.e, k = scene.categoria || 'kos', lista = ranking(e, k, scene.propios), max = lista[0]?.[k], re = () => mostrarLideres(scene, { quieta: true });
  if (!quieta) fondo(scene, 'liga');
  const mods = (r) => (r.gremio === 0 ? modDe(e, r.id) : e.gremios[r.gremio - 1].mods?.[r.id]), nota = (r) => { const c = DATA.personajes[r.id]; return c.nombre + (c.origen !== 'obra' && c.variante ? ` · ${c.variante}` : ''); };
  const filas = lista.slice(0, 60).map((r) => `<tr class="${r.gremio === 0 ? 'yo' : ''}" data-a="ficha:${r.gremio}/${r.id}" data-ficha="${r.id}"><td class="t ${r[k] === max ? 'pri' : ''}">${lista.findIndex((x) => x[k] === r[k]) + 1}</td><td><span>${retrato(scene, r.id, 4, r.gremio ? '#ef9aa0' : '#7fc4f5')}<b class="t">${t(nota(r))}</b></span></td><td><span>${blason(scene, r.gremio, 2.3)}${t(scene.nombreGremio(r.gremio))}</span></td><td>${r.pj}</td><td><b>${r[k].toLocaleString('es-ES')}</b></td><td>${(r[k] / r.pj).toFixed(1).replace('.', ',')}</td></tr>`).join('');
  const uno = lista[0], podio = [1, 0, 2].filter((i) => lista[i]).map((i) => { const r = lista[i]; return `<div class="cajon11 p${i}">${muneco(r.id, 50, { alto: i ? 15 : 19, pie: 100, a: `ficha:${r.gremio}/${r.id}` })}<span class="t">${blason(scene, r.gremio, 4)}<b>${r[k].toLocaleString('es-ES')}</b><small>${t(nota(r))}</small></span></div>`; }).join('');
  pintarSeccion(scene, 'Líderes', [`Temporada ${e.temporada}`], `<div class="filtros0">${CATEGORIAS.map(([id, n]) => `<button class="btn chico ${id === k ? 'oro' : ''}" data-a="cat:${id}">${n}</button>`).join('')}<span class="fila3" style="margin-left:auto"><button class="btn chico ${scene.propios ? '' : 'azu'}" data-a="de:">Toda la liga</button><button class="btn chico ${scene.propios ? 'azu' : ''}" data-a="de:1">Mi gremio</button></span></div>
    ${uno ? `${estampa('bt_coliseo', podio, { cl: 'podio11', y: 60 })}<div class="panel tabla1"><table><thead><tr><th></th><th>Personaje</th><th>Gremio</th><th>PJ</th><th>Total</th><th>Media</th></tr></thead><tbody>${filas}</tbody></table></div>`
    : `<div class="panel vacia3">${ico('liga', 9)}<b class="t">Aún no hay resultados</b><p>Juega alguna jornada de liga y aparecerán los mejores de cada categoría.</p></div>`}`, {
    quieta, clase: 'lideres', acciones: { cat: (id) => { scene.categoria = id; re(); }, de: (v) => { scene.propios = !!v; re(); }, ficha: (x) => { const [g, id] = x.split('/'); abrirFicha(scene, id, { mods: mods({ gremio: +g, id }) }); } },
  });
}
