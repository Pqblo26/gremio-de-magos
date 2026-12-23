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

/** Un cruce: escudo y nombre de cada lado y el marcador en medio. */
const cruce = (s, [a, b], centro, gana, hecho) => { const l = (i, der) => `<span class="${der ? 'der' : ''} ${hecho && gana === i ? 'gana' : hecho && gana !== null ? 'cae' : ''}">${blason(s, i, 3.4)}<b class="t">${t(s.nombreGremio(i))}</b></span>`; return `<div class="cruce0 ${a === 0 || b === 0 ? 'yo' : ''}">${l(a)}<i class="t ${hecho && gana === null ? 'emp' : ''}">${centro}</i>${l(b, true)}</div>`; };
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
    : `<div class="derecha0"><div class="panel prox0"><b class="t">${res.campeon ? 'Campeón de Copa' : 'Ronda terminada'}</b><p>${res.campeon ? t(res.campeon) : 'La copa ha terminado.'}</p></div></div>`}`, {
    quieta, clase: 'copa',
    acciones: { jugar: () => jugar(false), simular: () => jugar(true), ficha: (q) => abrirFicha(scene, q, { mods: r?.mods?.[q] }) },
  });
}

export function mostrarCalendario(scene, { quieta = false } = {}) {
  const e = scene.e, j = scene.fecha ?? e.jornada, fecha = e.calendario[j], ir = (n) => { scene.fecha = n; scene.aviso = null; mostrarCalendario(scene, { quieta: true }); };
  if (!quieta) fondo(scene, 'liga');
  const mio = fecha.find((p) => p.includes(0)), idx = mio.find((i) => i !== 0), rival = e.gremios[idx - 1], acta = e.actas?.[j]?.[mio[0]], cfg = amistoso(e, j, idx);
  const antes = caraACara(e, idx).map(({ jornada, partido, local }) => { const r = partido ? (partido.ganador === null ? 'Empate' : partido.ganador === 0 ? 'Victoria' : 'Derrota') : jornada < e.jornada ? 'Sin acta' : 'Pendiente'; return `<div><b class="t">J${jornada + 1}</b><span>${local ? 'En casa' : 'Fuera'}</span><em class="${r}">${r}</em></div>`; }).join('');
  pintarSeccion(scene, 'Calendario', [`Jornada ${j + 1}`], `<div class="dias0">${e.calendario.map((_, k) => `<button class="t ${k === j ? 'si' : ''} ${k === e.jornada ? 'hoy' : k < e.jornada ? 'fue' : ''}" data-a="dia:${k}">${k + 1}</button>`).join('')}</div>
    <div class="panel cuadro0">${fecha.map((p) => { const r = e.actas?.[j]?.[p[0]]; return cruce(scene, p, r ? r.ko.join(' – ') : j < e.jornada ? 'Sin acta' : 'VS', r?.ganador, !!r); }).join('')}<p class="sub">El marcador son los KO. En verde, quien ganó: se puede ganar rompiendo el sello con menos KO.</p></div>
    <div class="derecha0"><div class="rival0">${viva(rival.titulares[0], 40, 'left:50%;translate:-50% 0;top:0')}</div><div class="panel prox0"><small>Tu rival, en ${rival.formacion}</small><b class="t">${t(rival.nombre)}</b><div class="cara1">${antes}</div>${acta?.stats ? '<button class="btn chico oro" data-a="stats">Ver estadísticas</button>' : ''}<button class="btn chico azu" data-a="amistoso" ${cfg ? '' : 'disabled'}>Jugar amistoso</button><p class="sub">${cfg ? 'Sin premios y sin gastar la jornada.' : 'Necesitas cinco titulares.'}</p></div></div>`, {
    quieta, clase: 'copa calendario',
    acciones: { dia: (k) => ir(+k), amistoso: () => scene.scene.start('TurnBattle', cfg), stats: () => pintarSeccion(scene, 'Calendario', [`Jornada ${j + 1}`], `<div class="informes3">${tablaCombate(scene, { L: e.nombre, R: rival.nombre }, acta.stats)}<button class="btn chico" data-a="volver">Volver a la jornada</button></div>`, { quieta: true, clase: 'informe', acciones: { volver: () => ir(j) } }) },
  });
}
