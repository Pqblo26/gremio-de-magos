// Preparar la jornada: agenda de cosas pendientes, plan contra el rival y órdenes automáticas.
import { ico, t, nombre, retrato, conVentana } from './capa.js';
import { pintarSeccion, blason } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { agenda } from '../core/agenda.js';
import { planActual, prepararPartido, vigilar } from '../core/planes.js';
import { estilo } from '../core/ordenes.js';
import { abrirFicha } from '../core/ficha.js';

const ICONO = { copa: 'corona', busqueda: 'posada', obras: 'murallas', estrategia: 'espadas', escuela: 'grimorio', vinculos: 'corazon' };
export function mostrarAgenda(scene) {
  const e = scene.e, l = agenda(e), n = l.filter((v) => v.urgente).length;
  fondo(scene, 'sede');
  pintarSeccion(scene, 'Agenda', [`Jornada ${e.jornada + 1}`, n ? `${n} por hacer` : 'Todo al día'], `<div class="agenda0">${[...l].sort((a, b) => !!b.urgente - !!a.urgente).map((v) => `<button class="panel ${v.urgente ? 'urge' : ''}" data-a="ir:${v.tab}">${ico(ICONO[v.tab] || v.tab, 4)}<span><b class="t">${t(v.titulo)}</b><small>${t(v.detalle)}</small></span></button>`).join('')}</div>`, { clase: 'agenda' });
}

export function mostrarEstrategia(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, { g, local, idx } = scene.rivalDeJornada(), actual = planActual(e), { bonus } = prepararPartido(e, local);
  if (!quieta) fondo(scene, 'biblioteca');
  const cara = (l, c) => l.map((q) => `<span title="${t(nombre(q))}">${retrato(scene, q, 3.6, c)}</span>`).join('') || '<small>nadie</small>';
  const bases = g.titulares.map((q) => DATA.personajes[q].base), vin = DATA.vinculos.filter((v) => bases.includes(v.a) && bases.includes(v.b)).map((v) => v.nombre).join(', ');
  pintarSeccion(scene, 'Estrategia', [`Jornada ${e.jornada + 1} · ${local ? 'en casa' : 'fuera'}`], `<div class="panel espia0"><div class="cab2">${blason(scene, idx, 4)}<span><b class="t">${t(g.nombre)}</b><small>Formación ${g.formacion}${vin ? ` · vínculos: ${t(vin)}` : ''}</small></span></div>
      ${g.titulares.map((q) => { const v = vigilar(q, e.titulares), c = DATA.personajes[q], m = g.mods[q] || {}; return `<div class="riv1"><button data-a="ficha:${q}" data-ficha="${q}">${retrato(scene, q, 6, '#ef9aa0')}</button><span><b class="t">${t(c.nombre)}</b><small>${ROL[c.rol]} · ${DATA.escuelas.escuelas[c.escuela].nombre}</small></span><u class="t">${mediaCon(q, m.nivel, m.extra)}</u><div class="ven1"><small>Le ganan</small>${cara(v.ventaja, '#a9e6a0')}</div><div class="ven1"><small>Sufren</small>${cara(v.riesgo, '#ffb0a8')}</div></div>`; }).join('')}</div>
    <div class="panel planes0"><b class="t">Plan de combate</b>${DATA.planes.map((p) => `<button data-a="plan:${p.id}" class="${p === actual ? 'si' : ''}"><b class="t">${p.nombre}</b><small>${t(p.descripcion)}</small></button>`).join('')}<p class="sub">Sello al ${Math.round(bonus.sello * 100)} % y maná al ${Math.round(bonus.coste * 100)} % de coste, contando tu aldea. El plan dura una jornada.</p><div class="dos0"><button class="btn chico" data-a="ir:ordenes">Órdenes</button><button class="btn chico oro" data-a="ir:sede">Volver a sede</button></div></div>`, {
    quieta, clase: 'estrategia',
    acciones: { plan: (k) => { e.plan = k; guardar(e); mostrarEstrategia(scene, guardar, { quieta: true }); }, ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: g.mods[q] })) },
  });
}

export function mostrarOrdenes(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, o = e.ordenes || {}, a = estilo(o), pct = (v) => `${Math.round(v * 100)} %`, IC = { vanguardia: 'murallas', media: 'espadas', retaguardia: 'baston' };
  if (!quieta) fondo(scene, 'biblioteca');
  const re = () => { guardar(e); mostrarOrdenes(scene, guardar, { quieta: true }); };
  const fila = (k, i, n, l, act, ayuda) => `<div class="panel orden0">${ico(i, 4.4)}<span><b class="t">${n}</b><small>${t(ayuda)}</small></span><div>${l.map((v) => `<button class="btn chico ${v === act ? 'oro' : ''}" data-a="orden:${k}:${v.id}">${v.nombre}</button>`).join('')}</div></div>`;
  pintarSeccion(scene, 'Órdenes', ['Para lo que juega la IA por ti'], `<div class="ordenes0">${Object.entries(ROL).map(([r, n]) => { const act = DATA.ordenes.objetivos.find((x) => x.id === o[r]) || DATA.ordenes.objetivos[0]; return fila(r, IC[r], n, DATA.ordenes.objetivos, act, act.ayuda); }).join('')}
      ${fila('estilo', 'rayo', 'Ritmo', DATA.ordenes.estilos, a, `Cura por debajo del ${pct(a.curar)} de vida, protege por debajo del ${pct(a.barrera)} e intenta una técnica el ${pct(a.tecnica)} de las veces.`)}
      <div class="panel pie2"><p>Valen para la liga, los amistosos y la Copa, y no caducan. En los turnos que juegues tú, decides tú.</p><button class="btn chico" data-a="borrar">Restablecer</button><button class="btn chico azu" data-a="ir:estrategia">Volver al plan</button></div></div>`, {
    quieta, clase: 'ordenes',
    acciones: { orden: (x) => { const [k, v] = x.split(':'); e.ordenes = { ...o, [k]: v }; re(); }, borrar: () => { delete e.ordenes; re(); } },
  });
}
