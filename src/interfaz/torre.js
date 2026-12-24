// Torre sin fin: elegir grupo, elegir puerta, recoger reliquia y volver a empezar.
import { ico, t } from './capa.js';
import { pintarModo } from './marco.js';
import { muneco, efectos8 } from './estampa.js';
import { lamina, constela, fila } from './magia.js';
import { ofrendas } from './careo.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { configurarTorre, esJefe, grupoGremio, recoger, torreNueva } from '../core/torre.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

const T = DATA.torre;
const media = (id, m = {}) => mediaCon(id, m.nivel || 0, m.extra || {});

const SITIO = { 'Puerta de cobre': 'bt_torre', 'Galería del viento': 'bt_paramo', 'Archivo sumergido': 'biblioteca', 'Patio del hielo': 'bt_nieve', 'Escalera roja': 'bt_coliseo', 'Huerto de cristal': 'bt_bosque' };
// Cinco en dos filas, para que se vea a todos
const HUECO = [[50, 42], [22, 45], [78, 45], [35, 62], [65, 62]];
const grupo = (ids, de, op = {}) => ids.map((q, i) => muneco(q, HUECO[i][0], { pie: HUECO[i][1], alto: i > 2 ? 13 : 16, a: `ficha:${de}/${q}`, ...op })).join('');
/** La torre por dentro: las cinco plantas de este tramo, con su guardián arriba. */
const alzado = (piso) => { const base = Math.floor((piso - 1) / T.intervalo) * T.intervalo; return `<div class="abs torre13">${Array.from({ length: T.intervalo }, (_, k) => base + T.intervalo - k).map((n) => `<span class="${n === piso ? 'aqui' : n < piso ? 'hecha' : ''} ${esJefe(n) ? 'jefe' : ''}"><i>${esJefe(n) ? ico('calavera', 4.4) : ''}</i><b class="t">${n}</b></span>`).join('')}</div>`; };

export function mostrarTorre(scene, { quieta = false } = {}) {
  const p = scene.partida, e = p.actual, record = `Récord: ${p.record || 0} ${p.record === 1 ? 'planta' : 'plantas'}`, mods = {};
  const re = () => { scene.guardar(); mostrarTorre(scene, { quieta: true }); };
  const ficha = (k) => { const [de, id] = k.split('/'); abrirFicha(scene, id, { mods: mods[de]?.[id] }); };
  if (!e || e.fase === 'fin') {
    let mio = null;
    try { mio = grupoGremio(JSON.parse(localStorage.getItem('gremio_historia'))); } catch { /* sin partida */ }
    const grupos = [...(mio ? [mio] : []), ...T.grupos];
    grupos.forEach((g, i) => { mods[i] = g.mods || Object.fromEntries(g.cartas.map((q) => [q, { nivel: g.nivel, extra: g.extra }])); });
    return pintarModo(scene, 'Torre sin fin', [record, `${ico('corazon', 2.4)}${T.vidas} intentos`, `${ico('calavera', 2.4)}Guardián cada ${T.intervalo} plantas`, `${ico('pocion', 2.4)}Una reliquia por victoria`], `<div class="abs laminas12 alta12">${grupos.map((g, i) => lamina(['posada', 'bt_patio', 'biblioteca', 'bt_bosque'][mio ? i : i + 1] || 'bt_patio', `<b class="t">${t(g === mio ? 'Tu gremio' : g.nombre)}</b><small>${t(g.estilo)}</small><div class="linea13">${constela(g.formacion)}<span class="efs8">${g === mio ? '' : efectos8(g.extra)}</span></div><button class="btn ver" data-a="subir:${i}">Subir</button>`, { a: `subir:${i}`, cl: g === mio ? 'urge12' : '', y: 100, detras: `<div class="tropa13">${grupo(g.cartas, i)}</div>` })).join('')}</div>`, {
      quieta, clase: 'torre', libre: true, acciones: { ficha, subir: (i) => { const g = grupos[i]; p.actual = torreNueva(g === mio ? mio : T.grupos.indexOf(g)); sfx('ok'); scene.guardar(); mostrarTorre(scene); } },
    });
  }
  const chips = [`Planta ${e.piso}${esJefe(e.piso) ? ': guardián' : ''}`, `${ico('corazon', 2.6)}${e.intentos} de ${T.vidas}`, record];
  if (e.fase === 'botin') return pintarModo(scene, 'Elige una reliquia', [...chips, e.ganancia?.length && `Para tu gremio: ${e.ganancia.map(t).join(' · ')}`], ofrendas(e.botin.map((id) => { const r = T.reliquias.find((x) => x.id === id), n = e.reliquias[id]; return { icono: r.icono, nombre: r.nombre, texto: `<strong>${t(r.texto)}</strong>${n ? `<small>Ya llevas ${n}</small>` : ''}`, c: r.jefe ? '#ff9d95' : '#9fd8ff', pie: `<button class="btn ver" data-a="recoger:${id}">Recoger</button>` }; })), { quieta, clase: 'torre premio', libre: true, acciones: { recoger: (id) => { if (!recoger(e, id)) return; sfx('firma'); scene.guardar(); mostrarTorre(scene); } } });

  const cfg = configurarTorre(e), rel = T.reliquias.filter((r) => e.reliquias[r.id]);
  mods.yo = cfg.mods; e.rivales.forEach((r, i) => { mods[i] = r.mods; });
  const jugar = (simular) => { if (e.fase !== 'puertas') return; e.fase = 'combate'; scene.guardar(); scene.scene.start('TurnBattle', configurarTorre(e, simular)); };
  const puerta = (r, i) => {
    const S = [...T.salas, ...T.jefes].find((x) => x.nombre === r.nombre) || {}, sola = e.rivales.length === 1, si = e.puerta === i;
    const gente = sola ? r.titulares.map((q, k) => muneco(q, [50, 28, 72, 11, 89][k], { pie: 40, alto: k ? 17 : 25, gira: true, a: `ficha:${i}/${q}` })).join('') : grupo(r.titulares, i, { gira: true });
    return lamina(SITIO[r.nombre] || 'santuario', `<div class="linea13"><b class="t">${t(r.nombre)}</b>${constela(r.formacion)}</div><small>Nivel ${r.nivel} · ${t(r.texto)}</small><span class="efs8">${efectos8(S.extra, S.bonus)}</span>${sola ? '' : `<button class="btn chico ${si ? 'oro' : ''}" data-a="puerta:${i}">${si ? 'Ruta elegida' : 'Elegir ruta'}</button>`}`, { a: sola ? '' : `puerta:${i}`, si: si && !sola, cl: sola ? 'jefe13' : '', y: 100, detras: `<div class="tropa13">${gente}</div>` });
  };
  pintarModo(scene, 'Torre sin fin', chips, `${alzado(e.piso)}<div class="abs laminas12 puertas13">${e.rivales.map(puerta).join('')}</div>
    ${fila(cfg.titulares, 'mia', (q) => media(q, cfg.mods[q]))}
    <div class="abs reliquias13">${rel.map((r) => `<em class="hexa12" title="${t(`${r.nombre}: ${r.texto}`)}">${ico(r.icono, 3.4)}${e.reliquias[r.id] > 1 ? `<u class="t">×${e.reliquias[r.id]}</u>` : ''}</em>`).join('') || '<span class="luz12">Vence y elige tu primera reliquia</span>'}</div>
    <div class="abs manda13">${scene.retirada ? '<small class="luz12">Pierdes las reliquias; el récord se queda.</small><span><button class="btn chico oro" data-a="fin">Terminar ascenso</button><button class="btn chico" data-a="sigue">Continuar</button></span>' : '<button class="btn ver" data-a="jugar">Subir planta</button><span><button class="btn chico" data-a="simular">Ver simulación</button><button class="btn chico" data-a="retirar">Retirarse</button></span>'}</div>`, {
    quieta, clase: 'torre', libre: true,
    acciones: { ficha, mia: (q) => ficha(`yo/${q}`), puerta: (i) => { e.puerta = +i; re(); }, jugar: () => jugar(false), simular: () => jugar(true), retirar: () => { scene.retirada = true; re(); }, sigue: () => { scene.retirada = false; re(); }, fin: () => { scene.retirada = false; e.fase = 'fin'; re(); } },
  });
}
