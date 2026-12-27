// Copa de la Asociación (eliminatorias) y calendario de la liga con las actas de cada jornada.
import { ico, t, retrato, viva } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { apertura } from '../core/descubrimiento.js';
import { sortear, jugarCopa, resumenCopa } from '../core/copa.js';
import { amistoso, caraACara } from '../core/actas.js';
import { tablaCombate } from './resultado.js';
import { abrirFicha } from './ventana.js';

const equipo = (s, r) => `<div class="caras0">${r.titulares.map((q) => `<button data-ficha="${q}" data-a="ficha:${q}">${retrato(s, q, 4.6, '#ef9aa0')}</button>`).join('')}</div>`;

/** El cuadro entero: ocho gremios por cada lado, que se van juntando hasta la copa del centro. */
function llave(s, c) {
  const total = DATA.copa.length, actual = c.rondas.length;
  // Los que están en cada ronda, por orden de cruce. Las que aún no se conocen quedan vacías
  const gente = Array.from({ length: total }, (_, n) => (c.rondas[n] ? c.rondas[n].flatMap((x) => [x.a, x.b]) : n === actual ? c.cuadro : Array(16 >> n).fill(null)));
  const pasan = (n) => c.rondas[n]?.map((x) => x.pasa) || [];
  const casa = (g, n, k) => { const fuera = c.rondas[n] && !pasan(n).includes(g); return `<span class="${g === null || g === undefined ? 'nadie' : g === 0 ? 'yo' : ''} ${fuera ? 'cae' : c.rondas[n] ? 'pasa' : ''}" ${g == null ? '' : `title="${t(s.nombreGremio(g))}"`}>${g == null ? '' : `${blason(s, g, n ? 5 : 3.6)}${n ? '' : `<b class="t">${t(s.nombreGremio(g))}</b>`}`}</span>`; };
  const columna = (n, lado) => { const g = gente[n], m = g.length / 2, l = lado ? g.slice(m) : g.slice(0, m); return `<div class="ronda11 r${n} ${n === actual ? 'ahora' : ''}"><small>${DATA.copa[n].nombre.replace("Semifinal", "Semis")}<br>J${DATA.copa[n].jornada}</small><div>${Array.from({ length: Math.max(1, l.length / 2) }, (_, i) => `<div class="par11">${l.slice(i * 2, i * 2 + 2).map((x) => casa(x, n)).join('')}</div>`).join('')}</div></div>`; };
  const lados = [0, 1].map((l) => { const cs = Array.from({ length: total }, (_, n) => columna(n, l)); return (l ? cs.reverse() : cs).join(''); }), campeon = pasan(total - 1)[0];
  return `<div class="ala11">${lados[0]}</div><div class="trofeo11">${campeon == null ? '' : `${blason(s, campeon, 9)}<b class="t">${t(s.nombreGremio(campeon))}</b>`}${ico('liga', 13)}<b class="t">${DATA.copa[total - 1].premio}${ico('oro', 3)}</b></div><div class="ala11 der">${lados[1]}</div>`;
}

export function mostrarCopa(scene, guardar, { quieta = false } = {}) {
  const e = scene.e;
  if (sortear(e)) guardar(e);
  const c = e.copa, actual = c.rondas.length, fase = DATA.copa[Math.min(actual, DATA.copa.length - 1)], ini = apertura(e, 'copa'), res = resumenCopa(e);
  if (!quieta) fondo(scene, 'liga');
  const viva0 = actual < DATA.copa.length, r = viva0 && e.gremios[c.cuadro[1] - 1], abierto = e.jornada + 1 >= fase.jornada, listo = abierto && e.titulares.length === 5;
  const jugar = (simular) => { const cfg = jugarCopa(e, simular); if (!cfg) return; guardar(e); scene.scene.start('TurnBattle', cfg); };
  pintarSeccion(scene, 'Copa', [`Premios cobrados: ${c.oro} de oro`], `<div class="panel llave11">${llave(scene, c)}</div>
    ${viva0 ? `<div class="derecha0"><div class="rival0">${viva(r.titulares[0], 40, 'left:50%;translate:-50% 0;top:0')}</div><div class="panel prox0"><small>Rival en ${r.formacion}</small><b class="t">${t(r.nombre)}</b>${equipo(scene, r)}<p>${!abierto ? `Se juega desde la jornada ${fase.jornada}.` : listo ? `Ganar da ${fase.premio} de oro.` : 'Elige cinco titulares en Equipo.'}</p><button class="btn ver" data-a="jugar" ${listo ? '' : 'disabled'}>Jugar Copa</button><button class="btn chico" data-a="simular" ${listo ? '' : 'disabled'}>Simular Copa</button></div></div>`
    : `<div class="derecha0"><div class="rival0">${res.campeon ? viva(c.cuadro[0] ? e.gremios[c.cuadro[0] - 1].titulares[0] : e.titulares.includes(e.inicial) ? e.inicial : e.titulares[0] || e.inicial, 40, 'left:50%;translate:-50% 0;top:0') : ''}</div><div class="panel prox0"><b class="t">${res.campeon ? 'Campeón de Copa' : 'Ronda terminada'}</b><p>${res.campeon ? t(res.campeon) : 'La copa ha terminado.'}</p></div></div>`}`, {
    quieta, clase: 'copa',
    acciones: { jugar: () => jugar(false), simular: () => jugar(true), ficha: (q) => abrirFicha(scene, q, { mods: r?.mods?.[q] }) },
  });
}

// Las treinta jornadas, una constelación de tres vueltas: [x, y] en % del cielo.
const ESTRELLAS = Array.from({ length: 30 }, (_, k) => { const v = Math.floor(k / 10), i = k % 10, x = v % 2 ? 9 - i : i; return [5 + x * 10, 15 + v * 33 + Math.sin(x * 1.25 + v * 2) * 7]; });

export function mostrarCalendario(scene, { quieta = false } = {}) {
  const e = scene.e, j = scene.fecha ?? e.jornada, fecha = e.calendario[j], ir = (n) => { scene.fecha = n; scene.aviso = null; mostrarCalendario(scene, { quieta: true }); };
  if (!quieta) fondo(scene, 'santuario', { ancla: 1 });
  const mio = fecha.find((p) => p.includes(0)), idx = mio.find((i) => i !== 0), rival = e.gremios[idx - 1], acta = e.actas?.[j]?.[mio[0]], cfg = amistoso(e, j, idx);
  const deEn = (k) => { const p = e.calendario[k].find((q) => q.includes(0)), r = e.actas?.[k]?.[p[0]]; return { r: p.find((i) => i !== 0), casa: p[0] === 0, f: r ? (r.ganador === null ? 'E' : r.ganador === 0 ? 'V' : 'D') : k < e.jornada ? 'E' : '' }; };
  const cielo = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${ESTRELLAS.slice(1).map(([x, y], k) => { const [a, b] = ESTRELLAS[k]; return `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" class="${k + 1 <= e.jornada ? 'si' : ''}" vector-effect="non-scaling-stroke"/>`; }).join('')}</svg>${ESTRELLAS.map(([x, y], k) => { const d = deEn(k); return `<button class="astro12 ${d.f ? `f-${d.f}` : ''} ${k === e.jornada ? 'hoy' : ''} ${k === j ? 'si' : ''}" data-a="dia:${k}" style="left:${x}%;top:${y}%" title="${t(scene.nombreGremio(d.r))}, ${d.casa ? 'en casa' : 'fuera'}"><i></i>${blason(scene, d.r, 4.4)}<b class="t">${k + 1}</b></button>`; }).join('')}`;
  const marca = (p) => { const r = e.actas?.[j]?.[p[0]]; return r ? r.ko.join(' – ') : j < e.jornada ? 'Sin acta' : 'VS'; };
  const otros = fecha.filter((p) => p !== mio).map((p) => { const g = e.actas?.[j]?.[p[0]]?.ganador; return `<span title="${t(scene.nombreGremio(p[0]))} y ${t(scene.nombreGremio(p[1]))}"><i class="${g === p[1] ? 'cae' : ''}">${blason(scene, p[0], 4)}</i><b class="t">${marca(p)}</b><i class="${g === p[0] ? 'cae' : ''}">${blason(scene, p[1], 4)}</i></span>`; }).join('');
  const antes = caraACara(e, idx).map(({ jornada, partido, local }) => { const r = partido ? (partido.ganador === null ? 'Empate' : partido.ganador === 0 ? 'Victoria' : 'Derrota') : jornada < e.jornada ? 'Sin acta' : 'Pendiente'; return `<span><i class="gema12 f-${partido ? r[0] : ''}"></i>Jornada ${jornada + 1}, ${local ? 'en casa' : 'fuera'} · ${r}</span>`; }).join('');
  pintarSeccion(scene, 'Calendario', [`Jornada ${j + 1}`, j === e.jornada ? 'Hoy' : j < e.jornada ? 'Jugada' : 'Por jugar'], `
    <div class="abs cielo12">${cielo}</div>
    <div class="abs parejas12 luz12">${otros}</div>
    <div class="abs rivalazo12">${viva(rival.titulares[0], 48, 'right:0;top:0')}<div>${blason(scene, idx, 8)}<b class="nomb12" style="font-size:${Math.min(3.4, 3.4 * 15 / rival.nombre.length).toFixed(2)}rem">${t(rival.nombre)}</b></div>
      <b class="t marca12">${marca(mio)}</b><div class="cara12 luz12">${antes}</div>
      <div class="pie12">${acta?.stats ? '<button class="btn chico oro" data-a="stats">Ver estadísticas</button>' : ''}<button class="btn chico azu" data-a="amistoso" ${cfg ? 'title="Sin premios y sin gastar la jornada"' : 'disabled title="Necesitas cinco titulares"'}>Jugar amistoso</button></div></div>`, {
    quieta, clase: 'calendario12', libre: true, vela: 'der12', bolsas: '',
    acciones: { dia: (k) => ir(+k), amistoso: () => scene.scene.start('TurnBattle', cfg), stats: () => pintarSeccion(scene, 'Calendario', [`Jornada ${j + 1}`], `<div class="informes3">${tablaCombate(scene, { L: e.nombre, R: rival.nombre }, acta.stats)}<button class="btn chico" data-a="volver">Volver a la jornada</button></div>`, { quieta: true, clase: 'informe', acciones: { volver: () => ir(j) } }) },
  });
}
