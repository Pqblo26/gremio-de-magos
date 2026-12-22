// Copa de la Asociación (eliminatorias) y calendario de la liga con las actas de cada jornada.
import { t, retrato, conVentana, viva } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { apertura } from '../core/descubrimiento.js';
import { sortear, jugarCopa, resumenCopa } from '../core/copa.js';
import { amistoso, caraACara } from '../core/actas.js';
import { tablaCombate } from './resultado.js';
import { abrirFicha } from '../core/ficha.js';

/** Un cruce: escudo y nombre de cada lado y el marcador en medio. */
const cruce = (s, [a, b], centro, gana, hecho) => { const l = (i, der) => `<span class="${der ? 'der' : ''} ${hecho && gana === i ? 'gana' : hecho && gana !== null ? 'cae' : ''}">${blason(s, i, 2.8)}<b class="t">${t(s.nombreGremio(i))}</b></span>`; return `<div class="cruce0 ${a === 0 || b === 0 ? 'yo' : ''}">${l(a)}<i class="t ${hecho && gana === null ? 'emp' : ''}">${centro}</i>${l(b, true)}</div>`; };
const equipo = (s, r) => `<div class="caras0">${r.titulares.map((q) => `<button data-ficha="${q}" data-a="ficha:${q}">${retrato(s, q, 4.6, '#ef9aa0')}</button>`).join('')}</div>`;

export function mostrarCopa(scene, guardar, { quieta = false } = {}) {
  const e = scene.e;
  if (sortear(e)) guardar(e);
  const c = e.copa, actual = c.rondas.length, ver = Math.min(scene.rondaCopa ?? actual, actual, DATA.copa.length - 1), fase = DATA.copa[ver], ini = apertura(e, 'copa'), res = resumenCopa(e);
  if (!quieta) fondo(scene, 'liga');
  const cruces = c.rondas[ver] || c.cuadro.flatMap((a, k) => (k % 2 ? [] : [{ a, b: c.cuadro[k + 1] }]));
  const viva0 = ver === actual, r = viva0 && e.gremios[c.cuadro[1] - 1], abierto = e.jornada + 1 >= fase.jornada, listo = abierto && e.titulares.length === 5;
  const jugar = (simular) => { const cfg = jugarCopa(e, simular); if (!cfg) return; guardar(e); scene.scene.start('TurnBattle', cfg); };
  pintarSeccion(scene, 'Copa', [`Premios cobrados: ${c.oro} de oro`], `<div class="filtros0">${DATA.copa.map((f, i) => `<button class="btn chico ${i === ver ? 'oro' : ''}" data-a="ronda:${i}" ${i <= actual ? '' : 'disabled'}>${f.nombre} · J${Math.max(ini, f.jornada)}</button>`).join('')}</div>
    <div class="panel cuadro0">${cruces.map(({ a, b, pasa }) => cruce(scene, [a, b], 'VS', pasa, pasa != null)).join('')}<p class="sub">Eliminación directa en campo neutral. Si empatas, se repite. No gasta jornadas, pero hay que jugarla antes de cerrar la jornada 30.</p></div>
    ${viva0 ? `<div class="derecha0"><div class="rival0">${viva(r.titulares[0], 40, 'left:50%;translate:-50% 0;top:0')}</div><div class="panel prox0"><small>Rival en ${r.formacion}</small><b class="t">${t(r.nombre)}</b>${equipo(scene, r)}<p>${!abierto ? `Se juega desde la jornada ${fase.jornada}.` : listo ? `Ganar da ${fase.premio} de oro.` : 'Elige cinco titulares en Equipo.'}</p><button class="btn ver" data-a="jugar" ${listo ? '' : 'disabled'}>Jugar Copa</button><button class="btn chico" data-a="simular" ${listo ? '' : 'disabled'}>Simular Copa</button></div></div>`
    : `<div class="derecha0"><div class="panel prox0"><b class="t">${res.campeon ? 'Campeón de Copa' : 'Ronda terminada'}</b><p>${res.campeon ? t(res.campeon) : 'En verde, los gremios que pasan. Elige otra ronda para ver sus cruces.'}</p></div></div>`}`, {
    quieta, clase: 'copa',
    acciones: { ronda: (i) => { scene.rondaCopa = +i; mostrarCopa(scene, guardar, { quieta: true }); }, jugar: () => jugar(false), simular: () => jugar(true), ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: r?.mods?.[q] })) },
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
