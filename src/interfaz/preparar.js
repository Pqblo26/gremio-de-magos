// Preparar la jornada: agenda de cosas pendientes, plan contra el rival y órdenes automáticas.
import { ico, t, nombre } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { lamina } from './magia.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { analizarEquipo } from '../core/tacticaExamen.js';
import { tablero, efectos8 } from './estampa.js';
import { agenda } from '../core/agenda.js';
import { planActual, prepararPartido, vigilar } from '../core/planes.js';
import { estilo } from '../core/ordenes.js';
import { modsDe } from '../core/progreso.js';
import { columnasAuto, accionesAuto } from './auto.js';
import { abrirFicha } from './ventana.js';

const ICONO = { copa: 'corona', busqueda: 'posada', obras: 'murallas', estrategia: 'espadas', escuela: 'grimorio', vinculos: 'corazon' };
const SITIO = { copa: 'liga', carruaje: 'posada', alineacion: 'patio', busqueda: 'puerta', sede: 'patio', temporada: 'pradera', encargos: 'bosque', obras: 'villa', aldea: 'villa', estrategia: 'biblioteca' }, PLAN = { normal: 'alineacion', asalto: 'espadas', celeridad: 'rayo', bastion: 'murallas', reserva: 'pocion' };
export function mostrarAgenda(scene) {
  const e = scene.e, l = agenda(e), n = l.filter((v) => v.urgente).length;
  fondo(scene, 'sede');
  pintarSeccion(scene, 'Agenda', [`Jornada ${e.jornada + 1}`, n ? `${n} por hacer` : 'Todo al día'], `<div class="abs laminas12 alta12 agenda0">${[...l].sort((a, b) => !!b.urgente - !!a.urgente).map((v) => lamina(SITIO[v.tab] || 'sede', `<div class="obra12">${ico(ICONO[v.tab] || v.tab, 10)}</div><b class="t">${t(v.titulo)}</b><small>${t(v.detalle)}</small>`, { cl: v.urgente ? 'urge12' : '' }).replace('<div class="lamina12', `<button data-a="ir:${v.tab}" class="lamina12`).replace(/<\/div>$/, '</button>')).join('')}</div>`, { clase: 'agenda12', libre: true, vela: 'poca12' });
}

export function mostrarEstrategia(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, { g, local, idx } = scene.rivalDeJornada(), actual = planActual(e), { bonus } = prepararPartido(e, local);
  if (!quieta) fondo(scene, 'biblioteca');
  const mios = analizarEquipo(e.titulares, e.formacion, []).filas, suyos = analizarEquipo(g.titulares, g.formacion, []).filas, mods = modsDe(e), m = (id, x) => mediaCon(id, x?.nivel, x?.extra);
  const vig = scene.vigia && g.titulares.includes(scene.vigia) ? scene.vigia : null, v = vig && vigilar(vig, e.titulares), lineas = [], k = suyos.findIndex((q) => q.id === vig);
  if (v) mios.forEach((q, i) => { if (v.ventaja.includes(q.id)) lineas.push([i, 5 + k, 'golpe8']); if (v.riesgo.includes(q.id)) lineas.push([i, 5 + k, 'peligro8']); });
  const consejo = !v ? 'Pulsa a un rival para ver quién le gana.' : v.ventaja.length || v.riesgo.length ? `<b class="bien4">Verde</b>: le pega más fuerte. <b class="mal4">Rojo</b>: sufre contra ${t(nombre(vig))}.` : `Nadie tiene ventaja contra ${t(nombre(vig))}.`;
  pintarSeccion(scene, 'Estrategia', [`Jornada ${e.jornada + 1} · ${local ? 'en casa' : 'fuera'}`], `<div class="mapa8">${tablero('cen_plaza', mios.map((q) => ({ ...q, media: m(q.id, mods[q.id]), a: `mia:${q.id}`, cl: v?.ventaja.includes(q.id) ? 'gana8' : v?.riesgo.includes(q.id) ? 'pierde8' : v ? 'lejos8' : '' })), suyos.map((q) => ({ ...q, media: m(q.id, g.mods[q.id]), a: `vigia:${q.id}`, cl: q.id === vig ? 'si' : '' })), e.formacion, g.formacion, lineas)}
      <div class="contra8"><b class="t">${t(e.nombre)}</b>${blason(scene, 0, 4)}<strong class="t">VS</strong>${blason(scene, idx, 4)}<b class="t">${t(g.nombre)}</b></div><p class="cartel8">${consejo}${vig ? ` <button class="btn chico" data-a="ficha:${vig}">Ver ficha</button>` : ''}</p></div>
    <div class="panel planes0"><b class="t">Plan de combate</b>${DATA.planes.map((p) => `<button data-a="plan:${p.id}" class="${p === actual ? 'si' : ''}">${ico(PLAN[p.id], 4.4)}<span><b class="t">${p.nombre}</b><span class="efs8">${efectos8(p.extra, { sello: p.sello || 1, coste: p.coste || 1 }) || '<small>Sin cambios</small>'}</span></span></button>`).join('')}<p class="sub">Con tu aldea: sello al ${Math.round(bonus.sello * 100)} % y maná al ${Math.round(bonus.coste * 100)} %. Dura una jornada.</p><div class="dos0"><button class="btn chico" data-a="ir:ordenes">Órdenes</button><button class="btn chico oro" data-a="ir:sede">Volver a sede</button></div></div>`, {
    quieta, clase: 'estrategia',
    acciones: { plan: (k) => { e.plan = k; guardar(e); mostrarEstrategia(scene, guardar, { quieta: true }); }, vigia: (q) => { scene.vigia = vig === q ? null : q; mostrarEstrategia(scene, guardar, { quieta: true }); }, mia: (q) => abrirFicha(scene, q, { mods: mods[q], tiene: true }), ficha: (q) => abrirFicha(scene, q, { mods: g.mods[q] }) },
  });
}

export function mostrarOrdenes(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, o = e.ordenes || {}, a = estilo(o), pct = (v) => `${Math.round(v * 100)} %`;
  if (!quieta) fondo(scene, 'biblioteca');
  const re = () => { guardar(e); mostrarOrdenes(scene, guardar, { quieta: true }); };
  const fila = (k, i, n, l, act, ayuda) => `<div class="panel orden0">${ico(i, 4.4)}<span><b class="t">${n}</b><small>${t(ayuda)}</small></span><div>${l.map((v) => `<button class="btn chico ${v === act ? 'oro' : ''}" data-a="orden:${k}:${v.id}">${v.nombre}</button>`).join('')}</div></div>`;
  pintarSeccion(scene, 'Órdenes', ['Qué hace cada uno en Auto'], `<div class="ordenes0">${columnasAuto(e.titulares, { mods: modsDe(e), ordenes: o })}
      ${fila('estilo', 'rayo', 'Ritmo', DATA.ordenes.estilos, a, `Cura por debajo del ${pct(a.curar)} de vida, protege por debajo del ${pct(a.barrera)} e intenta una técnica el ${pct(a.tecnica)} de las veces.`)}
      <div class="panel pie2"><p>Valen en todos los combates por turnos cuando el Auto juega por ti.</p><button class="btn chico" data-a="borrar">Restablecer</button><button class="btn chico azu" data-a="ir:estrategia">Volver al plan</button></div></div>`, {
    quieta, clase: 'ordenes',
    acciones: { orden: (x) => { const [k, v] = x.split(':'); e.ordenes = { ...o, [k]: v }; re(); }, ...accionesAuto(e.titulares, re), borrar: () => { delete e.ordenes; accionesAuto(e.titulares, re).borrar(); } },
  });
}
