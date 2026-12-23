// Torre sin fin: elegir grupo, elegir puerta, recoger reliquia y volver a empezar.
import { ico, t, cromo } from './capa.js';
import { pintarModo } from './marco.js';
import { estampa, muneco, efectos8, miniFormacion } from './estampa.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { configurarTorre, esJefe, grupoDe, grupoGremio, recoger, torreNueva } from '../core/torre.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

const T = DATA.torre;
const media = (id, m = {}) => mediaCon(id, m.nivel || 0, m.extra || {});
const fila = (scene, ids, mods, w, de) => `<div class="caras3">${ids.map((q) => cromo(scene, q, media(q, mods[q]), w, `data-a="ficha:${de}/${q}"`)).join('')}</div>`;

const SITIO = { 'Puerta de cobre': 'bt_torre', 'Galería del viento': 'bt_paramo', 'Archivo sumergido': 'biblioteca', 'Patio del hielo': 'bt_nieve', 'Escalera roja': 'bt_coliseo', 'Huerto de cristal': 'bt_bosque' };
// Cinco en dos filas, para que se vea a todos
const HUECO = [[50, 6], [22, 9], [78, 9], [35, 27], [65, 27]];
const grupo = (ids, de, op = {}) => ids.map((q, i) => muneco(q, HUECO[i][0], { pie: HUECO[i][1], alto: i > 2 ? 12.5 : 14, a: `ficha:${de}/${q}`, ...op })).join('');
/** La torre por dentro: las cinco plantas de este tramo, con su guardián arriba. */
const alzado = (piso) => { const base = Math.floor((piso - 1) / T.intervalo) * T.intervalo; return `<div class="alzado11">${Array.from({ length: T.intervalo }, (_, k) => base + T.intervalo - k).map((n) => `<span class="${n === piso ? 'aqui' : n < piso ? 'hecha' : ''} ${esJefe(n) ? 'jefe' : ''}">${esJefe(n) ? ico('calavera', 4.4) : ''}<b class="t">${n}</b></span>`).join('')}</div>`; };

export function mostrarTorre(scene, { quieta = false } = {}) {
  const p = scene.partida, e = p.actual, record = `Récord: ${p.record || 0} ${p.record === 1 ? 'planta' : 'plantas'}`, mods = {};
  const re = () => { scene.guardar(); mostrarTorre(scene, { quieta: true }); };
  const ficha = (k) => { const [de, id] = k.split('/'); abrirFicha(scene, id, { mods: mods[de]?.[id] }); };
  if (!e || e.fase === 'fin') {
    let mio = null;
    try { mio = grupoGremio(JSON.parse(localStorage.getItem('gremio_historia'))); } catch { /* sin partida */ }
    const grupos = [...(mio ? [mio] : []), ...T.grupos];
    grupos.forEach((g, i) => { mods[i] = g.mods || Object.fromEntries(g.cartas.map((q) => [q, { nivel: g.nivel, extra: g.extra }])); });
    return pintarModo(scene, 'Torre sin fin', [record, e && `Último ascenso: ${e.piso - 1} plantas en ${e.rondas} rondas`], `<div class="salas11">${grupos.map((g, i) => `<div class="panel ${g === mio ? 'mio' : ''}" title="${t(g.estilo)}"><div class="cab11"><b class="t">${t(g === mio ? 'Tu gremio' : g.nombre)}</b>${miniFormacion(g.formacion)}</div>${estampa(['posada', 'bt_patio', 'biblioteca', 'bt_bosque'][mio ? i : i + 1] || 'bt_patio', grupo(g.cartas, i), { cl: 'llena8', y: 100 })}<span class="efs8">${g === mio ? `<small>Con sus niveles, hechizos y reliquias</small>` : efectos8(g.extra) || '<small>Muchos hechizos de daño</small>'}</span><button class="btn ver" data-a="subir:${i}">Subir</button></div>`).join('')}</div>
      <div class="panel reglas11"><span>${ico('corazon', 4)}<b>${T.vidas} intentos</b></span><span>${ico('calavera', 4)}<b>Un guardián cada ${T.intervalo} plantas</b></span><span>${ico('pocion', 4)}<b>Una reliquia por victoria</b></span></div>`, {
      quieta, clase: 'torre', acciones: { ficha, subir: (i) => { const g = grupos[i]; p.actual = torreNueva(g === mio ? mio : T.grupos.indexOf(g)); sfx('ok'); scene.guardar(); mostrarTorre(scene); } },
    });
  }
  const chips = [`Planta ${e.piso}${esJefe(e.piso) ? ': guardián' : ''}`, `${ico('corazon', 2.6)}${e.intentos} de ${T.vidas}`, record];
  if (e.fase === 'botin') return pintarModo(scene, 'Planta superada', chips, `${e.ganancia?.length ? `<p class="panel nota3 gana3">Para tu gremio: ${e.ganancia.map(t).join(' · ')}</p>` : ''}<div class="botin3">${e.botin.map((id) => { const r = T.reliquias.find((x) => x.id === id), n = e.reliquias[id]; return `<div class="panel ${r.jefe ? 'jefe' : ''}">${ico(r.icono, 14)}<b class="t">${t(r.nombre)}</b><p>${t(r.texto)}</p>${n ? `<small>Ya llevas ${n}</small>` : ''}<button class="btn ver" data-a="recoger:${id}">Recoger</button></div>`; }).join('')}</div>
    <p class="panel nota3">Elige una. Las copias se acumulan, pero la tinta y la llave solo hasta cuatro.</p>`, { quieta, clase: 'torre premio', acciones: { recoger: (id) => { if (!recoger(e, id)) return; sfx('firma'); scene.guardar(); mostrarTorre(scene); } } });

  const cfg = configurarTorre(e), rel = T.reliquias.filter((r) => e.reliquias[r.id]);
  mods.yo = cfg.mods; e.rivales.forEach((r, i) => { mods[i] = r.mods; });
  const jugar = (simular) => { if (e.fase !== 'puertas') return; e.fase = 'combate'; scene.guardar(); scene.scene.start('TurnBattle', configurarTorre(e, simular)); };
  const puerta = (r, i) => {
    const S = [...T.salas, ...T.jefes].find((x) => x.nombre === r.nombre) || {}, sola = e.rivales.length === 1;
    const gente = sola ? r.titulares.map((q, k) => muneco(q, [50, 28, 72, 11, 89][k], { pie: k ? 8 : 6, alto: k ? 15 : 22, gira: true, a: `ficha:${i}/${q}` })).join('') : grupo(r.titulares, i, { gira: true });
    return `<div class="panel puerta11 ${e.puerta === i ? 'si' : ''} ${sola ? 'sola' : ''}" title="${t(r.texto)}"><div class="cab11"><b class="t">${t(r.nombre)}</b><i class="t">Nivel ${r.nivel}</i>${miniFormacion(r.formacion)}</div>${estampa(SITIO[r.nombre] || 'santuario', gente, { cl: 'llena8', y: 100 })}<div class="pie11"><span class="efs8"><small>Rival</small>${efectos8(S.extra, S.bonus)}</span>${sola ? '' : `<button class="btn chico ${e.puerta === i ? 'oro' : ''}" data-a="puerta:${i}">${e.puerta === i ? 'Ruta elegida' : 'Elegir ruta'}</button>`}</div></div>`;
  };
  pintarModo(scene, 'Torre sin fin', chips, `<div class="asalto11">${alzado(e.piso)}${e.rivales.map(puerta).join('')}</div>
    <div class="panel subida3"><span><b class="t">${t(grupoDe(e).nombre)}</b>${fila(scene, cfg.titulares, cfg.mods, 7.4, 'yo')}</span>
      <span class="rel3"><b class="t">Reliquias de la subida</b><div>${rel.map((r) => `<em title="${t(`${r.nombre}: ${r.texto}`)}">${ico(r.icono, 4.6)}${e.reliquias[r.id] > 1 ? `<u class="t">×${e.reliquias[r.id]}</u>` : ''}</em>`).join('') || '<p>Vence y elige la primera.</p>'}</div></span>
      <span class="bots3">${scene.retirada ? '<small>Perderás las reliquias de la subida. El récord se queda.</small><button class="btn chico oro" data-a="fin">Terminar ascenso</button><button class="btn chico" data-a="sigue">Continuar</button>' : '<button class="btn ver" data-a="jugar">Subir planta</button><span class="fila3"><button class="btn chico" data-a="simular">Ver simulación</button><button class="btn chico" data-a="retirar">Retirarse</button></span>'}</span></div>`, {
    quieta, clase: 'torre',
    acciones: { ficha, puerta: (i) => { e.puerta = +i; re(); }, jugar: () => jugar(false), simular: () => jugar(true), retirar: () => { scene.retirada = true; re(); }, sigue: () => { scene.retirada = false; re(); }, fin: () => { scene.retirada = false; e.fase = 'fin'; re(); } },
  });
}
