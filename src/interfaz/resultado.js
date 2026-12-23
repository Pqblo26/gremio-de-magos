// Resultado de un combate: quién ganó, el mejor de los tuyos y las cifras de los dos lados.
import { pintar, ico, t, nombre, viva, urlSprite, retrato } from './capa.js';
import { DATA } from '../core/data.js';
import { circulo } from './magia.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';

const COLUMNAS = [['Daño', 'dano'], ['Sello', 'sello'], ['Curación', 'cura'], ['Protección', 'escudo'], ['Recibido', 'recibido'], ['KO', 'kos']];
const num = (n) => Math.round(n).toLocaleString('es-ES');

/** Tabla con lo que hizo cada personaje. La usan el resultado y el calendario. */
export function tablaCombate(scene, nombres, stats) {
  const todos = [...stats.L.detalle, ...stats.R.detalle], max = Object.fromEntries(COLUMNAS.map(([, k]) => [k, Math.max(...todos.map((f) => f[k]))]));
  const lado = (l) => `<div class="panel tabla1 informe3 ${l}"><table><thead><tr><th class="t">${t(nombres[l])}</th>${COLUMNAS.map(([n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${stats[l].detalle.map((f) => `<tr><td><span>${DATA.personajes[f.id] ? retrato(scene, f.id, 3.8, l === 'L' ? '#7fc4f5' : '#ef9aa0') : ''}<b class="t">${t(DATA.personajes[f.id]?.nombre || f.id)}</b></span></td>${COLUMNAS.map(([, k]) => `<td class="${f[k] > 0 && f[k] === max[k] ? 'top3' : ''}">${num(f[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `${lado('L')}${lado('R')}<p class="sub">En naranja, el valor más alto. El daño y la curación cuentan solo la vida que de verdad se pierde o se recupera.</p>`;
}

const MOTIVO = { sello: 'Sello roto', ko: 'Todo el grupo fuera de combate', tiempo: 'Fin del tiempo' };

/** botones: [texto, acción, clase]. nota: línea extra (el Reto semanal cuenta ahí su premio). */
export function mostrarResultado(scene, d, botones, nota = '') {
  const gana = d.fin.ganador, G = d.cfg, rival = G.rival, dos = G.modo === 'duelo' && G.local, propio = ['historia', 'copa', 'amistoso'].includes(G.modo);
  const titulo = gana === 'empate' ? 'Empate' : dos ? `Gana ${d.nombres[gana]}` : gana === 'L' ? '¡Victoria!' : 'Derrota';
  const de = dos && gana === 'R' ? 'R' : 'L', detalle = d.stats[de].detalle?.filter((f) => DATA.personajes[f.id]), valor = (f) => f.dano + f.sello + f.cura + f.escudo;
  const mejor = detalle?.length ? detalle.reduce((a, b) => (valor(b) > valor(a) ? b : a)) : null, ids = (de === 'L' ? G.titulares : rival?.titulares) || [], cara = mejor?.id || ids[0];
  const hizo = mejor ? [[mejor.dano, 'de daño'], [mejor.sello, 'al sello'], [mejor.cura, 'curado'], [mejor.escudo, 'protegido']].filter(([v]) => v > 0).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([v, n]) => `${num(v)} ${n}`).join(' y ') : '';
  const img = (l) => `<span class="px bla0" style="width:8rem;height:9rem;background-image:url(${scene.textures.getBase64(l === 'L' ? escudo(scene, d.nombres.L, propio ? G.blason?.color || COLOR_PROPIO : '#3f5fc0', { propio, ...(propio && G.blason) }) : escudo(scene, d.nombres.R, rival?.color || '#8a8f9c'))})"></span>`;
  const fila = (n, a, b, barra) => `<div class="cifra13" style="--a:${(a + b ? a / (a + b) * 100 : 50).toFixed(0)}%"><b class="t ${a > b ? 'top3' : ''}">${barra ? `${a} %` : num(a)}</b><span>${n}</span><b class="t ${b > a ? 'top3' : ''}">${barra ? `${b} %` : num(b)}</b></div>`;
  const s = Math.round(d.tiempo || 0), dura = d.rondas !== undefined ? `${d.rondas} ${d.rondas === 1 ? 'ronda' : 'rondas'}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const motivo = d.rondas !== undefined && d.fin.motivo === 'tiempo' ? 'Fin de las rondas' : MOTIVO[d.fin.motivo] || d.fin.motivo;
  const equipo = (lista, l) => (lista || []).slice(0, 5).map((q, i) => `<span class="px ${gana === l ? 'salta' : gana === 'empate' ? '' : 'cae'}" style="background-image:url(${urlSprite(q)});animation-delay:${i * .13}s"></span>`).join('');
  const acciones = Object.fromEntries(botones.map(([, fn], i) => [`b${i}`, fn]));
  const tabla = d.stats.L.detalle && d.stats.R.detalle;
  const ver = (abierta, quieta) => pintar(scene, abierta ? `<div class="abs vela12 poca12"></div><div class="chips"><b class="tit" style="font-size:4.4rem">Informe del combate</b><span class="barraeq"><button class="btn chico" data-a="cerrar">Cerrar informe</button></span></div><div class="abs dentro3 informes3">${tablaCombate(scene, d.nombres, d.stats)}</div>`
    : `<div class="abs rayos3 ${gana === 'empate' ? 'E' : dos ? 'L' : gana}"></div><div class="abs vela12 velares13"></div>
    <div class="abs mejor3 ${gana === 'R' && !dos ? 'triste' : ''}">${circulo(44, { n: 7, c: gana === 'R' && !dos ? '#8f86c8' : '#ffd45c', suelo: true })}${cara && DATA.personajes[cara] ? viva(cara, 56, 'left:50%;translate:-50% 0;bottom:0') : ''}</div>
    ${mejor ? `<div class="abs mvp13 luz12"><small>El mejor del combate</small><b class="nomb12">${t(nombre(cara))}</b>${hizo ? `<p>${hizo}</p>` : ''}</div>` : ''}
    <div class="abs res13"><b class="tit ${gana === 'R' && !dos ? 'R' : ''}" style="font-size:${Math.min(12, 170 / titulo.length).toFixed(1)}rem">${t(titulo)}</b><em class="luz12">${motivo} · ${dura}</em>
      <div class="caras13"><span>${img('L')}<b class="nomb12">${t(d.nombres.L)}</b><i>${equipo(G.titulares, 'L')}</i></span><span class="der">${img('R')}<b class="nomb12">${t(d.nombres.R)}</b><i>${equipo(rival?.titulares, 'R')}</i></span></div>
      <div class="cifras13">${fila('Rivales fuera', d.stats.L.kos, d.stats.R.kos)}${d.rondas === undefined ? fila('Duelos ganados', d.stats.L.duelos, d.stats.R.duelos) : ''}${fila('Daño al sello', d.stats.L.danoSello, d.stats.R.danoSello)}${fila('Sello en pie', Math.round(d.sellos.L * 100), Math.round(d.sellos.R * 100), true)}</div>
      ${nota ? `<p class="notar3 luz12">${ico('cristal', 2.8)}${t(nota)}</p>` : ''}
      <div class="fila3">${botones.map(([n, , c = ''], i) => `<button class="btn ${c}" data-a="b${i}">${n}</button>`).join('')}${tabla ? '<button class="btn chico" data-a="tabla">Ver estadísticas</button>' : ''}</div></div>`, { quieta, clase: 'resultado', acciones: { ...acciones, tabla: () => ver(true, true), cerrar: () => ver(false, true) } });
  ver(false, false);
}
