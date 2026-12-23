// Tus equipos guardados, el álbum de vínculos y la búsqueda de un viajero concreto.
import { ico, t, nombre, cromo, viva, encuadre, letra, retrato } from './capa.js';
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
  const caras = (g) => g.titulares.filter((q) => DATA.personajes[q]).map((q, k, l) => muneco(q, (k + .5) / l.length * 90 + 5, { alto: 11.5, pie: 4 + (k % 2) * 6, a: `ficha:${q}` })).join('');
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
  const cartel = ({ q, c }) => { const P = DATA.personajes[q], oferta = e.oferta?.includes(q), ok = nivel >= c.posada; return `<div class="busca11 r-${P.rareza} ${ok ? '' : 'lejos'}"><button class="ven" data-a="ficha:${q}" data-ficha="${q}">${encuadre(q)}<b class="t me">${mediaCon(q, 0, {})}</b></button><b class="t" style="font-size:${letra(q, 2.3, 12)}rem">${t(P.nombre)}</b><span class="paga0">${ico('oro', 2.4)}${c.precio}<i title="Jornadas que tarda">${ico('temporada', 2.4)}${c.jornadas}</i>${c.contacto ? `<i title="Le conoce ${t(nombre(c.contacto))}: tarda una jornada menos">${retrato(scene, c.contacto, 3, '#7fc4f5')}</i>` : ''}</span>${oferta ? '<small>En el carruaje</small>' : ok ? `<button class="btn chico ver" data-a="buscar:${q}">Iniciar búsqueda</button>` : `<small>${ico('posada', 2.6)}Posada de nivel ${c.posada}</small>`}</div>`; };
  pintarSeccion(scene, 'Buscar viajeros', chips, `<div class="filtros0">${[['todos', 'Todos'], ...Object.entries(ROL)].map(([k, x]) => `<button class="btn chico ${k === rol ? 'oro' : ''}" data-a="rol:${k}">${x}</button>`).join('')}<span style="margin-left:auto">${volver}</span></div>
    <div class="buscan11">${lista.map(cartel).join('') || `<div class="vacio3">${ico('posada', 8)}<b class="t">Aquí no queda nadie por buscar</b><p>Ya tienes en el gremio a todos los de este rol.</p></div>`}</div>
    <div class="panel nota3">Solo se busca a uno a la vez y se paga al fichar.</div>`, {
    quieta, clase: 'busqueda', acciones: { ficha, rol: (k) => { scene.rolBusqueda = k; re(); }, buscar: (q) => { if (!buscar(e, q)) return; scene.cancelarBusqueda = false; guardar(e); sfx('ok'); mostrarBusqueda(scene, guardar); } },
  });
}
