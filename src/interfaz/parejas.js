// Tus equipos guardados, el álbum de vínculos y la búsqueda de un viajero concreto.
import { ico, t, nombre, cromo, viva, letra, enSuSitio, busto } from './capa.js';
import { pintarSeccion } from './marco.js';
import { auraDe, LUZ } from './magia.js';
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
import { estampa, muneco } from './estampa.js';

const SITIO = ['pradera', 'bosque', 'nieve', 'posada', 'biblioteca', 'villa', 'puerta', 'sur', 'aula', 'liga', 'santuario'];

const med = (e, q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
const verFicha = (scene) => (q) => abrirFicha(scene, q, { mods: modDe(scene.e, q), tiene: scene.e.plantel.includes(q) });
const jornadas = (n) => (n === 1 ? '1 jornada' : `${n} jornadas`);
const vinculosDe = (ids) => { const b = ids.map((q) => DATA.personajes[q]?.base); return DATA.vinculos.filter((v) => b.includes(v.a) && b.includes(v.b)).length; };

export function mostrarEquipos(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, puedeGuardar = estadoEquipo(e, e).listo, re = () => mostrarEquipos(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'patio');
  const datos = (g) => { const ids = g.titulares.filter((q) => DATA.personajes[q]), n = vinculosDe(ids); return `<b class="t">${g.formacion}</b><small>Media ${Math.round(ids.reduce((s, q) => s + med(e, q), 0) / Math.max(1, ids.length))}</small><small>${n} ${n === 1 ? 'vínculo' : 'vínculos'}</small>`; };
  const caras = (g) => g.titulares.filter((q) => DATA.personajes[q]).map((q, k, l) => muneco(q, (k + .5) / l.length * 90 + 5, { alto: 13, pie: 0, pecho: true, a: `ficha:${q}` })).join('');
  const hueco = (i) => {
    const g = e.equipos?.[i], est = estadoEquipo(e, g), igual = g && g.formacion === e.formacion && g.titulares.join() === e.titulares.join(), conf = scene.sobrescribir === i;
    return `<div class="panel equipo3 ${igual ? 'uso' : ''}"><div class="num3"><strong class="t">Equipo ${i + 1}</strong>${g ? datos(g) : ''}</div>${g ? estampa(['pradera', 'bosque', 'nieve'][i], caras(g), { cl: 'llena8', y: 85 }) : '<div class="libre8 t">Hueco libre</div>'}
      <div class="bots3">${g ? `<button class="btn chico ver" data-a="usar:${i}" ${!igual && est.listo ? '' : 'disabled'}>${igual ? 'En uso' : 'Usar equipo'}</button>` : ''}<button class="btn chico ${conf ? 'oro' : ''}" data-a="guardar:${i}" ${!igual && puedeGuardar ? '' : 'disabled'}>${g ? (conf ? 'Confirmar reemplazo' : 'Reemplazar') : 'Guardar aquí'}</button>${est.motivo && g ? `<small class="mal">${t(est.motivo)}</small>` : ''}</div></div>`;
  };
  pintarSeccion(scene, 'Mis equipos', [], `<div class="panel equipo3 ahora"><div class="num3"><strong class="t">Ahora</strong>${datos(e)}</div>${estampa('patio', caras(e), { cl: 'llena8', y: 92 })}<div class="bots3"><button class="btn chico azu" data-a="ir:alineacion">Volver</button></div></div>${[0, 1, 2].map(hueco).join('')}`, {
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
  const e = scene.e, grupos = DATA.vinculos.map((v, i) => ({ v, i, ...estadoVinculo(e, v) })), chips = [`${grupos.filter((g) => g.completo).length} de ${grupos.length} reunidos`, ((n) => `${n} ${n === 1 ? 'activo' : 'activos'}`)(grupos.filter((g) => g.activo).length)];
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
    else if (conBusqueda) { const falta = cartas[0].length ? v.b : v.a, c = condiciones(e, falta), puede = !e.busqueda && !e.oferta?.includes(falta) && e.aldea.edificios.posada >= c.posada; b = `<button class="btn chico" data-a="${puede ? `busca:${falta}` : 'ir:busqueda'}">${puede ? `Buscar ${ico('oro', 2.2)}${c.precio}` : e.busqueda ? 'Ver búsqueda' : 'Ver posada'}</button>`; }
    const sig = r.sig?.victorias;
    return `<div class="postal8 ${activo ? 'aqui8' : ''}">${estampa(SITIO[i % SITIO.length], ids.map((q, j) => muneco(q, j ? 72 : 28, { alto: 12.5, pie: 5, gira: !!j, a: `ficha:${q}`, cl: cartas[j].length ? '' : 'sombra8' })).join('') + `<i class="union8 ${completo ? '' : 'no8'}">${ico('corazon', 4)}</i>`, { cl: 'llena8', y: 88 })}<span class="sello8 t">+${Math.round(r.bono * 100)} %</span><div class="panel"><b class="t">${t(v.nombre)}</b><small>${ids.map((q) => t(nombre(q))).join(' y ')}</small><div class="marcha8" title="${r.nombre}: ${victorias} victorias juntos"><div class="barrah"><i style="width:${sig ? Math.min(100, victorias / sig * 100) : 100}%"></i></div><small>${sig ? `${victorias}/${sig}` : 'Máximo'}</small></div>${b}</div></div>`;
  };
  pintarSeccion(scene, 'Vínculos', chips, `<div class="filtros0">${FILTROS.map(([k, x]) => `<button class="btn chico ${k === f ? 'oro' : ''}" data-a="filtro:${k}">${x}</button>`).join('')}</div>
    <div class="lazos8">${lista.map(fila).join('') || '<p>No hay vínculos en este grupo.</p>'}</div>
    <div class="panel nota3">Si combaten juntos suben su vida, poder y defensa: <b>+6 %</b> al conocerse, <b>+8 %</b> con 10 victorias y <b>+10 %</b> con 30.</div>`, {
    quieta, clase: 'vinculos',
    acciones: { ficha, filtro: (k) => { scene.filtroVinculo = k; re(); }, proponer: (i) => { if (!proponer(e, DATA.vinculos[i], (q) => scene.mediaDe(q))) return; scene.pareja = DATA.vinculos[i]; re(); }, busca: (q) => { if (buscar(e, q)) guardar(e); scene.navegar('busqueda'); } },
  });
}

const RANGO = { leyenda: 0, oro: 1, plata: 2, bronce: 3 }, RAR = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', leyenda: 'Leyenda' };
export function mostrarBusqueda(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, b = e.busqueda, chips = [`Posada de nivel ${e.aldea.edificios.posada}`], ficha = verFicha(scene), re = () => mostrarBusqueda(scene, guardar, { quieta: true });
  if (!quieta) fondo(scene, 'posada');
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
  const sel = lista.find((x) => x.q === scene.verBusca) || lista[0], P = sel && DATA.personajes[sel.q], ok = (x) => nivel >= x.c.posada;
  pintarSeccion(scene, 'Buscar viajeros', chips, `<div class="abs filtro12 arriba12 luz12">${[['todos', 'Todos'], ...Object.entries(ROL)].map(([k, x]) => `<button class="${k === rol ? 'si' : ''}" data-a="rol:${k}">${x}</button>`).join('')}<button class="btn chico azu" data-a="ir:carruaje">Volver al carruaje</button></div>
    <div class="abs baldas12 calle12">${lista.map((x) => `<button class="${ok(x) ? '' : 'lejos12'} ${x === sel ? 'si' : ''}" data-a="ver:${x.q}" data-ficha="${x.q}" style="--c:${auraDe(x.q)}" aria-label="${t(nombre(x.q))}"><i class="px" style="${busto(x.q, 11.6)}"></i><b>${mediaCon(x.q, 0, {})}</b>${ok(x) ? '' : `<em>${ico('posada', 2.4)}${x.c.posada}</em>`}</button>`).join('')}</div>
    ${sel ? `<div class="abs vitrina12" style="--c:${auraDe(sel.q)}">${viva(sel.q, 46, '')}<div><b class="nomb12" style="font-size:${letra(sel.q, 4.6, 14)}rem">${t(P.nombre)}</b><span class="luz12"><b style="color:var(--c)">${RAR[P.rareza]}</b> · <b style="color:${LUZ[P.rol]}">${ROL[P.rol]}</b></span><span class="paga12 luz12">${ico('oro', 2.8)}${sel.c.precio}<em title="Jornadas que tarda">${ico('temporada', 2.8)}${jornadas(sel.c.jornadas)}</em></span>${sel.c.contacto ? `<span class="luz12">${t(nombre(sel.c.contacto))} le conoce: tarda menos</span>` : ''}
      ${e.oferta?.includes(sel.q) ? '<span class="luz12">Ya está en el carruaje</span>' : ok(sel) ? `<button class="btn ver" data-a="buscar:${sel.q}" title="Solo se busca a uno a la vez y se paga al fichar">Iniciar búsqueda</button>` : `<span class="luz12">Hace falta la posada de nivel ${sel.c.posada}</span>`}<button class="btn chico" data-a="ficha:${sel.q}">Ver ficha</button></div></div>`
    : '<div class="abs llega12"><b class="nomb12">Aquí no queda nadie por buscar</b><p class="luz12">Ya tienes en el gremio a todos los de este rol.</p></div>'}`, {
    quieta, clase: 'coleccion12 posada12', libre: true, vela: 'der12', bolsas: '', acciones: { ficha, ver: (q) => { scene.verBusca = q; enSuSitio('.baldas12', re); }, rol: (k) => { scene.rolBusqueda = k; re(); }, buscar: (q) => { if (!buscar(e, q)) return; scene.cancelarBusqueda = false; guardar(e); sfx('ok'); mostrarBusqueda(scene, guardar); } },
  });
}
