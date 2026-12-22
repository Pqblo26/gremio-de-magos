// Torre sin fin: elegir grupo, elegir puerta, recoger reliquia y volver a empezar.
import { ico, t, cromo, viva, conVentana } from './capa.js';
import { pintarModo } from './marco.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { configurarTorre, esJefe, grupoDe, grupoGremio, recoger, torreNueva } from '../core/torre.js';
import { abrirFicha } from '../core/ficha.js';
import { sfx } from '../core/sonido.js';

const T = DATA.torre;
const media = (id, m = {}) => mediaCon(id, m.nivel || 0, m.extra || {});
const fila = (scene, ids, mods, w, de) => `<div class="caras3">${ids.map((q) => cromo(scene, q, media(q, mods[q]), w, `data-a="ficha:${de}/${q}"`)).join('')}</div>`;

export function mostrarTorre(scene, { quieta = false } = {}) {
  const p = scene.partida, e = p.actual, record = `Récord: ${p.record || 0} ${p.record === 1 ? 'planta' : 'plantas'}`, mods = {};
  const re = () => { scene.guardar(); mostrarTorre(scene, { quieta: true }); };
  const ficha = (k) => { const [de, id] = k.split('/'); conVentana(() => abrirFicha(scene, id, { mods: mods[de]?.[id] })); };
  if (!e || e.fase === 'fin') {
    let mio = null;
    try { mio = grupoGremio(JSON.parse(localStorage.getItem('gremio_historia'))); } catch { /* sin partida */ }
    const grupos = [...(mio ? [mio] : []), ...T.grupos];
    grupos.forEach((g, i) => { mods[i] = g.mods || Object.fromEntries(g.cartas.map((q) => [q, { nivel: g.nivel, extra: g.extra }])); });
    return pintarModo(scene, 'Torre sin fin', [record, e && `Último ascenso: ${e.piso - 1} plantas en ${e.rondas} rondas`], `<div class="grupos3">${grupos.map((g, i) => `<div class="panel ${g === mio ? 'mio' : ''}"><span><b class="t">${t(g.nombre)}</b><small>${g.formacion} · ${t(g.estilo)}</small></span>${fila(scene, g.cartas, mods[i], 9, i)}<button class="btn chico ver" data-a="subir:${i}">Subir con ${t(g.nombre)}</button></div>`).join('')}</div>
      <div class="panel nota3">Cada cinco plantas hay un guardián. Tienes ${T.vidas} intentos y perder o empatar gasta uno. Las reliquias de la subida duran hasta que termines.</div>`, {
      quieta, clase: 'torre', acciones: { ficha, subir: (i) => { const g = grupos[i]; p.actual = torreNueva(g === mio ? mio : T.grupos.indexOf(g)); sfx('ok'); scene.guardar(); mostrarTorre(scene); } },
    });
  }
  const chips = [`Planta ${e.piso}${esJefe(e.piso) ? ': guardián' : ''}`, `${ico('corazon', 2.6)}${e.intentos} de ${T.vidas}`, record];
  if (e.fase === 'botin') return pintarModo(scene, 'Planta superada', chips, `${e.ganancia?.length ? `<p class="panel nota3 gana3">Para tu gremio: ${e.ganancia.map(t).join(' · ')}</p>` : ''}<div class="botin3">${e.botin.map((id) => { const r = T.reliquias.find((x) => x.id === id), n = e.reliquias[id]; return `<div class="panel ${r.jefe ? 'jefe' : ''}">${ico(r.icono, 14)}<b class="t">${t(r.nombre)}</b><p>${t(r.texto)}</p>${n ? `<small>Ya llevas ${n}</small>` : ''}<button class="btn ver" data-a="recoger:${id}">Recoger</button></div>`; }).join('')}</div>
    <p class="panel nota3">Elige una. Las copias se acumulan, pero la tinta y la llave solo hasta cuatro.</p>`, { quieta, clase: 'torre premio', acciones: { recoger: (id) => { if (!recoger(e, id)) return; sfx('firma'); scene.guardar(); mostrarTorre(scene); } } });

  const cfg = configurarTorre(e), rel = T.reliquias.filter((r) => e.reliquias[r.id]);
  mods.yo = cfg.mods; e.rivales.forEach((r, i) => { mods[i] = r.mods; });
  const jugar = (simular) => { if (e.fase !== 'puertas') return; e.fase = 'combate'; scene.guardar(); scene.scene.start('TurnBattle', configurarTorre(e, simular)); };
  const puerta = (r, i) => `<div class="panel puerta3 ${e.puerta === i ? 'si' : ''} ${e.rivales.length === 1 ? 'sola' : ''}"><div class="guarda3">${viva(r.titulares[0], 34, 'left:50%;translate:-50% 0;top:0')}</div><div class="que3"><b class="t">${t(r.nombre)}</b><small>${r.formacion} · Nivel ${r.nivel}</small><p>${t(r.texto)}</p>${e.rivales.length > 1 ? `<button class="btn chico ${e.puerta === i ? 'oro' : ''}" data-a="puerta:${i}">${e.puerta === i ? 'Ruta elegida' : 'Elegir ruta'}</button>` : ''}</div>${fila(scene, r.titulares, r.mods, 8.4, i)}</div>`;
  pintarModo(scene, 'Torre sin fin', chips, `<div class="puertas3">${e.rivales.map(puerta).join('')}</div>
    <div class="panel subida3"><span><b class="t">${t(grupoDe(e).nombre)}</b>${fila(scene, cfg.titulares, cfg.mods, 7.4, 'yo')}</span>
      <span class="rel3"><b class="t">Reliquias de la subida</b><div>${rel.map((r) => `<em title="${t(r.texto)}">${ico(r.icono, 3)}${t(r.nombre)}${e.reliquias[r.id] > 1 ? ` ×${e.reliquias[r.id]}` : ''}</em>`).join('') || '<p>Vence y elige la primera.</p>'}</div></span>
      <span class="bots3">${scene.retirada ? '<small>Perderás las reliquias de la subida. El récord se queda.</small><button class="btn chico oro" data-a="fin">Terminar ascenso</button><button class="btn chico" data-a="sigue">Continuar</button>' : '<button class="btn ver" data-a="jugar">Subir planta</button><span class="fila3"><button class="btn chico" data-a="simular">Ver simulación</button><button class="btn chico" data-a="retirar">Retirarse</button></span>'}</span></div>`, {
    quieta, clase: 'torre',
    acciones: { ficha, puerta: (i) => { e.puerta = +i; re(); }, jugar: () => jugar(false), simular: () => jugar(true), retirar: () => { scene.retirada = true; re(); }, sigue: () => { scene.retirada = false; re(); }, fin: () => { scene.retirada = false; e.fase = 'fin'; re(); } },
  });
}
