// Lo propio del gremio: el escudo, quién enseña en la escuela y las obras públicas.
import { ico, t, nombre, cromo, viva, enSuSitio } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { modDe } from '../core/progreso.js';
import { escudo, COLOR_PROPIO, FORMAS, DIBUJOS, METALES } from '../core/escudos.js';
import { insignias, personalizar } from '../core/insignias.js';
import { asignar, trayectoria, puedeEnsenar } from '../core/trayectorias.js';
import { puedeConstruir, construir } from '../core/obras.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

const PIEZAS = [['forma', 'Forma', FORMAS], ['dibujo', 'Dibujo', Object.keys(DIBUJOS)], ['metal', 'Borde', METALES]];
import { estampa } from './estampa.js';

export function mostrarBlason(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, C = DATA.blason.colores, libres = insignias(e), re = () => mostrarBlason(scene, guardar, { quieta: true });
  const m = (scene.muestra ??= { simbolo: 'estrella', color: COLOR_PROPIO, color2: '#f2e8d0', forma: 'clasico', dibujo: 'liso', metal: 'oro', ...e.blason });
  if (!quieta) fondo(scene, 'sede');
  const img = (o, w) => `<span class="px bla0" style="width:${w}rem;height:${w * 9 / 8}rem;background-image:url(${scene.textures.getBase64(escudo(scene, e.nombre, o.color || m.color, { propio: true, ...m, ...o }))})"></span>`;
  const al = (l) => l[Math.floor(Math.random() * l.length)];
  const tintes = (k, n) => `<div class="pieza8"><b class="t">${n}</b><div class="tintes3">${C.map((c) => `<button data-a="pon:${k}/${c}" class="${c === m[k] ? 'si' : ''}" style="background:${c}" aria-label="${n} ${c}"></button>`).join('')}</div></div>`;
  pintarSeccion(scene, 'Escudo', [`${libres.length} de ${DATA.blason.simbolos.length} símbolos`], `
    <div class="muestra8"><div class="gira8">${img({}, 27)}</div><b class="t">${t(e.nombre)}</b>
      <div><button class="btn ver" data-a="guardar">Guardar escudo</button><button class="btn chico azu" data-a="azar">Al azar</button></div></div>
    <div class="panel taller8">
      <div class="pieza8 sim8"><b class="t">Símbolo</b><div>${DATA.blason.simbolos.map((s) => { const si = libres.includes(s); return `<button class="${s.id === m.simbolo ? 'si' : ''}" data-a="pon:simbolo/${s.id}" title="${s.nombre}${si ? '' : `. Se consigue: ${s.requisito}`}" ${si ? '' : 'disabled'}>${img({ simbolo: s.id }, 5.4)}<i>${si ? s.nombre : s.requisito}</i></button>`; }).join('')}</div></div>
      ${PIEZAS.map(([k, n, l]) => `<div class="pieza8 p-${k}"><b class="t">${n}</b><div>${l.map((v) => `<button data-a="pon:${k}/${v}" class="${v === m[k] ? 'si' : ''}" aria-label="${n} ${v}">${img({ [k]: v }, 4.8)}</button>`).join('')}</div></div>`).join('')}
      ${tintes('color', 'Color')}${tintes('color2', 'Segundo color')}
    </div>`, {
    quieta, clase: 'blason',
    acciones: {
      pon: (x) => { const [k, v] = x.split('/'); m[k] = v; if (k === 'color2' && m.dibujo === 'liso') m.dibujo = 'partido'; sfx('ok'); re(); },
      azar: () => { Object.assign(m, { simbolo: al(libres).id, color: al(C), color2: al(C), forma: al(FORMAS), dibujo: al(Object.keys(DIBUJOS)), metal: al(METALES) }); sfx('ok'); re(); },
      guardar: () => { if (!personalizar(e, m.simbolo, m.color, m)) return; guardar(e); scene.muestra = null; sfx('construir'); scene.navegar('sede'); },
    },
  });
}

export function mostrarEscuela(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, R = DATA.mentoria, prof = e.mentor, c = prof && trayectoria(e, prof);
  if (!quieta) fondo(scene, 'aula');
  const poner = (id) => { if (!asignar(e, id)) return; guardar(e); sfx('ok'); enSuSitio('.lista3', () => mostrarEscuela(scene, guardar, { quieta: true })); };
  const med = (q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); }, puede = new Map(e.plantel.map((q) => [q, puedeEnsenar(e, q)]));
  const lista = [...e.plantel].sort((a, b) => (b === prof) - (a === prof) || puede.get(b) - puede.get(a) || e.carreras[b].partidos - e.carreras[a].partidos);
  const estado = (q, x) => (e.titulares.includes(q) ? 'Es titular' : e.encargos?.activo?.grupo.includes(q) ? 'De viaje' : x.elegible ? 'Faltan suplentes' : 'En formación');
  const fila = (q) => {
    const x = trayectoria(e, q), boton = q === prof ? '<em class="t">Enseñando</em>' : puede.get(q) ? `<button class="btn chico ver" data-a="ensena:${q}">Enseñar</button>` : `<small>${estado(q, x)}</small>`;
    return `<div class="${q === prof ? 'si' : ''}">${cromo(scene, q, med(q), 6.6, `data-a="ficha:${q}"`)}<span><b class="t">${t(nombre(q))}</b><small>${x.edad} años${x.veterano ? ' · Veterano' : ''}</small><small>${x.partidos} partidos, ${x.victorias} victorias, ${x.encargos} encargos y ${x.clases} clases</small></span><strong class="t">+${x.puntos} ${x.stat}</strong>${boton}</div>`;
  };
  pintarSeccion(scene, 'Trayectorias', [prof ? `Enseña ${t(nombre(prof))}` : 'Nadie enseña'], `
    <div class="panel lista3">${lista.map(fila).join('')}</div>
    <div class="derecha0"><div class="rival0">${prof ? viva(prof, 40, 'left:50%;translate:-50% 0;top:0') : `<div class="hueco3">${ico('biblioteca', 14)}</div>`}</div>
      <div class="panel prox0">${prof ? `<small>${ROL[DATA.personajes[prof].rol]}</small><b class="t">${t(nombre(prof))}</b><p>Da <strong>+${c.puntos} de ${c.stat}</strong> a tus cinco titulares mientras enseña.</p><button class="btn chico" data-a="vuelve">Volver a competir</button>` : '<b class="t">Elige un maestro</b><p>Un suplente puede dar clase y mejorar a los cinco titulares.</p>'}
      <p class="sub">Enseñan los veteranos, quien lleve un año o quien haya jugado ${R.partidos} partidos. El maestro no combate ni sale de encargo.</p>
      <div class="cara1">${R.rangos.map((r) => `<div><b class="t">+${r.puntos}</b><span>${r.partidos ? `Desde ${r.partidos} partidos` : 'Al empezar'}</span></div>`).join('')}</div></div></div>`, {
    quieta, clase: 'escuela', acciones: { ensena: poner, vuelve: () => poner(null), ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true }) },
  });
}

export function mostrarObras(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, a = e.aldea, c = a.construccion, p = scene.propuesta;
  if (!quieta) fondo(scene, 'sur');
  const carta = (o) => {
    const uso = a.obras?.[o.id], va = c?.id === o.id, puede = puedeConstruir(e, o), elegida = uso || (va && c.ruta);
    const nota = uso ? 'Terminada' : va ? `Quedan ${c.restantes} ${c.restantes === 1 ? 'jornada' : 'jornadas'}` : a.fase < o.fase ? `Requiere ${DATA.aldea.fases[o.fase].nombre.toLowerCase()}` : c ? 'Hay otra obra en marcha' : e.oro < o.coste ? 'Falta oro' : 'Lista para empezar';
    return `<div class="panel obra3 ${uso ? 'hecha' : va ? 'va' : ''}"><div class="cab2">${ico(o.icono, 6.4)}<span><b class="t">${t(o.nombre)}</b><small>${nota}</small></span></div>${estampa({ puente: 'posada', huerto: 'sur', faro: 'nieve' }[o.id], '', { y: 65 })}
      ${o.rutas.map((r) => `<button data-a="ruta:${o.id}/${r.id}" class="${r.id === elegida ? 'hecho' : p?.ruta === r ? 'si' : ''}" ${puede ? '' : 'disabled'}><b class="t">${t(r.nombre)}</b><span class="efs8" title="${t(r.texto)}"><span class="efecto8">${ico(r.oro ? 'oro' : 'habitantes', 3.4)}<b>+${r.oro || r.habitantes || r.regreso}</b></span><small>${r.regreso ? 'en cada encargo' : r.local === true ? 'si juegas en casa' : r.local === false ? 'si juegas fuera' : 'cada jornada'}</small></span></button>`).join('')}
      <div class="paga0">${ico('oro', 2.6)}${o.coste}<small>${o.duracion} jornadas</small></div>${va ? `<div class="tramos0">${Array.from({ length: o.duracion }, (_, i) => `<i class="${i < o.duracion - c.restantes ? 'si' : ''}"></i>`).join('')}</div>` : ''}</div>`;
  };
  const lista = p && puedeConstruir(e, p.obra);
  pintarSeccion(scene, 'Obras públicas', [`${Object.keys(a.obras || {}).length} de ${DATA.obras.length} terminadas`], `<div class="obras3">${DATA.obras.map(carta).join('')}</div>
    <div class="panel pie2"><p>${lista ? `<strong>${t(p.obra.nombre)}, ${t(p.ruta.nombre.toLowerCase())}.</strong> Cuesta ${p.obra.coste} de oro y el uso no se puede cambiar.` : c ? 'La construcción avanza al terminar cada jornada de liga. Solo puede haber una obra a la vez.' : 'Elige para qué servirá cada obra. El uso es permanente y empieza a notarse cuando se termina.'}</p><button class="btn ver" data-a="empezar" ${lista ? '' : 'disabled'}>Empezar obra</button></div>`, {
    quieta, clase: 'obras',
    acciones: {
      ruta: (k) => { const [o, r] = k.split('/'), obra = DATA.obras.find((x) => x.id === o); scene.propuesta = { obra, ruta: obra.rutas.find((x) => x.id === r) }; mostrarObras(scene, guardar, { quieta: true }); },
      empezar: () => { if (!construir(e, p.obra.id, p.ruta.id)) return; guardar(e); sfx('construir'); scene.navegar('aldea'); },
    },
  });
}
