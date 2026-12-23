// Tus equipos guardados, el álbum de vínculos y la búsqueda de un viajero concreto.
import { ico, t, nombre, cromo, retrato, viva } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { modDe, rangoLazo } from '../core/progreso.js';
import { disponible } from '../core/descubrimiento.js';
import { estadoEquipo, guardarEquipo, usarEquipo } from '../core/equipos.js';
import { estadoVinculo, proponer } from '../core/vinculos.js';
import { candidatos, condiciones, buscar, fichar } from '../core/busqueda.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

const med = (e, q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
const verFicha = (scene) => (q) => abrirFicha(scene, q, { mods: modDe(scene.e, q), tiene: scene.e.plantel.includes(q) });
const jornadas = (n) => (n === 1 ? '1 jornada' : `${n} jornadas`);
const vinculosDe = (ids) => { const b = ids.map((q) => DATA.personajes[q]?.base); return DATA.vinculos.filter((v) => b.includes(v.a) && b.includes(v.b)).length; };

export function mostrarEquipos(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, puedeGuardar = estadoEquipo(e, e).listo, re = () => mostrarEquipos(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'patio');
  const datos = (g) => { const ids = g.titulares.filter((q) => DATA.personajes[q]), n = vinculosDe(ids); return `<b class="t">${g.formacion}</b><small>Media ${Math.round(ids.reduce((s, q) => s + med(e, q), 0) / Math.max(1, ids.length))}</small><small>${n} ${n === 1 ? 'vínculo' : 'vínculos'}</small>`; };
  const caras = (g) => g.titulares.filter((q) => DATA.personajes[q]).map((q) => cromo(scene, q, med(e, q), 8.4, `data-a="ficha:${q}"`)).join('');
  const hueco = (i) => {
    const g = e.equipos?.[i], est = estadoEquipo(e, g), igual = g && g.formacion === e.formacion && g.titulares.join() === e.titulares.join(), conf = scene.sobrescribir === i;
    return `<div class="panel equipo3 ${igual ? 'uso' : ''}"><div class="num3"><strong class="t">Equipo ${i + 1}</strong>${g ? datos(g) : ''}</div><div class="caras3">${g ? caras(g) : '<p>Hueco libre. Guarda aquí a tus titulares de ahora.</p>'}</div>
      <div class="bots3">${g ? `<button class="btn chico ver" data-a="usar:${i}" ${!igual && est.listo ? '' : 'disabled'}>${igual ? 'En uso' : 'Usar equipo'}</button>` : ''}<button class="btn chico ${conf ? 'oro' : ''}" data-a="guardar:${i}" ${!igual && puedeGuardar ? '' : 'disabled'}>${g ? (conf ? 'Confirmar reemplazo' : 'Reemplazar') : 'Guardar aquí'}</button>${est.motivo && g ? `<small class="mal">${t(est.motivo)}</small>` : ''}</div></div>`;
  };
  pintarSeccion(scene, 'Mis equipos', [], `<div class="panel equipo3 ahora"><div class="num3"><strong class="t">Ahora</strong>${datos(e)}</div><div class="caras3">${caras(e) || '<p>Todavía no has elegido titulares.</p>'}</div><div class="bots3"><button class="btn chico azu" data-a="ir:alineacion">Volver</button></div></div>${[0, 1, 2].map(hueco).join('')}`, {
    quieta, clase: 'equipos',
    acciones: {
      ficha: verFicha(scene),
      guardar: (k) => { const i = +k; if (e.equipos?.[i] && scene.sobrescribir !== i) { scene.sobrescribir = i; return re(); } if (!guardarEquipo(e, i)) return; scene.sobrescribir = null; guardar(e); sfx('ok'); re(); },
      usar: (i) => { if (!usarEquipo(e, +i)) return; scene.filtroRol = 'todos'; guardar(e); sfx('ok'); scene.navegar('alineacion'); },
    },
  });
}

const FILTROS = [['todos', 'Todos'], ['completo', 'Reunidos'], ['activo', 'Activos'], ['faltan', 'Por reunir']];
export function mostrarVinculos(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, grupos = DATA.vinculos.map((v, i) => ({ v, i, ...estadoVinculo(e, v) })), chips = [`${grupos.filter((g) => g.completo).length} de ${grupos.length} reunidos`, `${grupos.filter((g) => g.activo).length} activos`];
  const ficha = verFicha(scene), re = () => mostrarVinculos(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'biblioteca');
  if (scene.pareja) {
    const v = scene.pareja, eq = proponer(e, v, (q) => scene.mediaDe(q));
    return pintarSeccion(scene, 'Vínculos', chips, `<div class="viajan0">${eq.titulares.slice(0, 2).map((q) => `<div>${viva(q, 42, 'left:50%;translate:-50% 0;bottom:0')}</div>`).join('')}</div>
      <div class="panel propuesta3"><span><b class="t">${t(v.nombre)}</b><small>Formación ${eq.formacion}. ${eq.desajustes ? `Fuera de su puesto: ${eq.desajustes}.` : 'Todos en su puesto.'}</small></span><div class="caras3">${eq.titulares.map((q) => cromo(scene, q, med(e, q), 8.4, `data-a="ficha:${q}"`)).join('')}</div>
      <div class="bots3"><button class="btn chico ver" data-a="aplicar">Aplicar alineación</button><button class="btn chico" data-a="album">Volver al álbum</button></div></div>`, {
      quieta, clase: 'vinculos',
      acciones: { ficha, album: () => { scene.pareja = null; re(); }, aplicar: () => { e.titulares = eq.titulares; e.formacion = eq.formacion; scene.filtroRol = 'todos'; guardar(e); sfx('ok'); scene.navegar('alineacion'); } },
    });
  }
  const f = scene.filtroVinculo || 'todos', lista = grupos.filter((g) => f === 'todos' || (f === 'faltan' ? !g.completo : g[f])).sort((a, b) => b.activo - a.activo || b.completo - a.completo), conBusqueda = disponible(e, 'busqueda');
  const fila = ({ v, i, activo, disponible: libre, cartas, victorias, completo }) => {
    const ids = [v.a, v.b].map((b, j) => cartas[j][0] || b), r = rangoLazo(victorias);
    let b = '';
    if (completo) b = activo ? '<em class="t">En el equipo</em>' : libre ? `<button class="btn chico ver" data-a="proponer:${i}">Proponer equipo</button>` : '<small>Alguien está fuera</small>';
    else if (conBusqueda) { const falta = cartas[0].length ? v.b : v.a, c = condiciones(e, falta), puede = !e.busqueda && !e.oferta?.includes(falta) && e.aldea.edificios.posada >= c.posada; b = `<button class="btn chico" data-a="${puede ? `busca:${falta}` : 'ir:busqueda'}">${puede ? `Buscar · ${c.precio} oro` : e.busqueda ? 'Ver búsqueda' : 'Ver posada'}</button>`; }
    return `<div class="${activo ? 'si' : ''}"><span class="par3">${ids.map((q, j) => `<button data-a="ficha:${q}" data-ficha="${q}" class="${cartas[j].length ? '' : 'falta'}">${retrato(scene, q, 6, cartas[j].length ? '#7fc4f5' : '#b9b3c6')}</button>`).join('')}</span><span><b class="t">${t(v.nombre)}</b><small>${ids.map((q) => t(nombre(q))).join(' y ')}</small></span><i>${r.nombre} · +${Math.round(r.bono * 100)} %<br>${r.sig ? `${victorias} de ${r.sig.victorias}` : victorias} victorias</i>${b}</div>`;
  };
  pintarSeccion(scene, 'Vínculos', chips, `<div class="filtros0">${FILTROS.map(([k, x]) => `<button class="btn chico ${k === f ? 'oro' : ''}" data-a="filtro:${k}">${x}</button>`).join('')}</div>
    <div class="panel lista3">${lista.map(fila).join('') || '<p>No hay vínculos en este grupo.</p>'}</div>
    <div class="panel nota3">Dos personajes que se conocen ganan un 6 % de vida, poder y defensa si combaten juntos. Con 10 victorias sube al 8 % y con 30, al 10 %. Cuentan las victorias de todos los modos.</div>`, {
    quieta, clase: 'vinculos',
    acciones: { ficha, filtro: (k) => { scene.filtroVinculo = k; re(); }, proponer: (i) => { if (!proponer(e, DATA.vinculos[i], (q) => scene.mediaDe(q))) return; scene.pareja = DATA.vinculos[i]; re(); }, busca: (q) => { if (buscar(e, q)) guardar(e); scene.navegar('busqueda'); } },
  });
}

const RANGO = { leyenda: 0, oro: 1, plata: 2, bronce: 3 }, RAR = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' };
export function mostrarBusqueda(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, b = e.busqueda, chips = [`Posada de nivel ${e.aldea.edificios.posada}`], ficha = verFicha(scene), re = () => mostrarBusqueda(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'posada');
  const volver = '<button class="btn chico azu" data-a="ir:carruaje">Volver al carruaje</button>';
  if (b) {
    const c = DATA.personajes[b.id], oferta = e.oferta?.includes(b.id), hechas = b.jornadas - b.restantes;
    return pintarSeccion(scene, 'Buscar viajeros', chips, `<div class="viajan0"><div>${viva(b.id, 46, 'left:50%;translate:-50% 0;bottom:0')}</div></div>
      <div class="panel camino0"><b class="t">${t(c.nombre)} ${oferta ? 'ya está en el carruaje' : b.restantes ? 'viene de camino' : 'ha llegado a la posada'}</b><p>${b.restantes ? `Llega en ${jornadas(b.restantes)}.` : 'Te esperará el tiempo que haga falta.'}${b.contacto ? ` ${t(nombre(b.contacto))} le conoce, así que tarda una jornada menos.` : ''} Solo pagas al fichar.</p><div class="tramos0">${Array.from({ length: b.jornadas }, (_, i) => `<i class="${i < hechas ? 'si' : ''}"></i>`).join('')}</div>
      <div class="fila3">${oferta ? '<button class="btn ver" data-a="ir:carruaje">Aceptar gratis en el carruaje</button>' : `<button class="btn ver" data-a="fichar" ${!b.restantes && e.oro >= b.precio ? '' : 'disabled'}>Fichar por ${b.precio} oro</button>`}<button class="btn chico ${scene.cancelarBusqueda ? 'oro' : ''}" data-a="cancelar">${scene.cancelarBusqueda ? 'Confirmar cancelación' : 'Cancelar búsqueda'}</button><button class="btn chico" data-a="ficha:${b.id}">Ver ficha</button></div></div>`, {
      quieta, clase: 'busqueda',
      acciones: {
        ficha, cancelar: () => { if (scene.cancelarBusqueda) { delete e.busqueda; guardar(e); } scene.cancelarBusqueda = !scene.cancelarBusqueda; re(); },
        fichar: () => { if (!fichar(e)) return; scene.aviso = `${c.nombre} se une al gremio.`; guardar(e); sfx('firma'); re(); },
      },
    });
  }
  const rol = scene.rolBusqueda || 'todos', nivel = e.aldea.edificios.posada;
  const lista = candidatos(e).filter((q) => rol === 'todos' || DATA.personajes[q].rol === rol).map((q) => ({ q, c: condiciones(e, q) })).sort((x, y) => (nivel >= y.c.posada) - (nivel >= x.c.posada) || RANGO[DATA.personajes[x.q].rareza] - RANGO[DATA.personajes[y.q].rareza] || y.c.precio - x.c.precio);
  const fila = ({ q, c }) => { const P = DATA.personajes[q], oferta = e.oferta?.includes(q), ok = nivel >= c.posada; return `<div>${cromo(scene, q, mediaCon(q, 0, {}), 6.6, `data-a="ficha:${q}"`)}<span><b class="t">${t(P.nombre)}</b><small>${RAR[P.rareza]} · ${ROL[P.rol]}</small></span><i>${c.contacto ? `Le conoce<br>${t(nombre(c.contacto))}` : 'Sin contactos'}</i><strong class="paga0">${ico('oro', 2.4)}${c.precio}<small>${jornadas(c.jornadas)}</small></strong>${oferta ? '<small>En el carruaje</small>' : ok ? `<button class="btn chico ver" data-a="buscar:${q}">Iniciar búsqueda</button>` : `<small>Requiere posada ${c.posada}</small>`}</div>`; };
  pintarSeccion(scene, 'Buscar viajeros', chips, `<div class="filtros0">${[['todos', 'Todos'], ...Object.entries(ROL)].map(([k, x]) => `<button class="btn chico ${k === rol ? 'oro' : ''}" data-a="rol:${k}">${x}</button>`).join('')}<span style="margin-left:auto">${volver}</span></div>
    <div class="panel lista3">${lista.map(fila).join('') || `<div class="vacio3">${ico('posada', 8)}<b class="t">Aquí no queda nadie por buscar</b><p>Ya tienes en el gremio a todos los de este rol.</p></div>`}</div>
    <div class="panel nota3">Elige a quién quieres y vendrá en unas jornadas. Solo se busca a uno a la vez y se paga al fichar. Si alguien del gremio le conoce, tarda una jornada menos.</div>`, {
    quieta, clase: 'busqueda', acciones: { ficha, rol: (k) => { scene.rolBusqueda = k; re(); }, buscar: (q) => { if (!buscar(e, q)) return; scene.cancelarBusqueda = false; guardar(e); sfx('ok'); mostrarBusqueda(scene, guardar); } },
  });
}
