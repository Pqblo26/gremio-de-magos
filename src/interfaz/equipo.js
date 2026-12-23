// Equipo: los cinco en el campo, cada uno en su puesto y sobre su círculo; un hilo de luz une a los que se
// conocen. Al elegir a uno se le ve de cerca a la derecha; la reserva espera delante y sale andando al entrar.
import { t, nombre, viva, letra } from './capa.js';
import { pintarSeccion } from './marco.js';
import { persona, fila, pentagono, runas, constela, pasear, LUZ, auraDe } from './magia.js';
import { fondo } from '../core/fondos.js';
import { DATA, esDeLaObra } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { ausente } from '../core/encargos.js';
import { modDe, bonoLazos } from '../core/progreso.js';
import { abrirFicha } from './ventana.js';

const ROLES = { vanguardia: 'Vanguardia', media: 'Línea media', retaguardia: 'Retaguardia' };

/** Reparte los titulares como en la batalla: cada hueco toma al primero de su rol o, si no hay, al siguiente. */
export function repartir(titulares, formacion) {
  const libres = [...titulares], justo = titulares.length === 5;
  const huecos = DATA.formaciones[formacion].map((s) => { const k = libres.findIndex((id) => DATA.personajes[id].rol === s.rol); return k < 0 ? (justo ? libres.shift() : null) : libres.splice(k, 1)[0]; });
  return huecos.map((id) => id || libres.shift() || null);
}

export function mostrarEquipo(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, fo = DATA.formaciones[e.formacion], hu = repartir(e.titulares, e.formacion);
  const S = (scene.eq ??= { h: 0 }), h = Math.min(S.h, 4), id = hu[h], m = modDe(e, id), med = (q) => { const x = modDe(e, q); return mediaCon(q, x.nivel, x.extra); }, lazos = bonoLazos(e);
  if (!quieta) fondo(scene, 'campo_sur', { clima: 'petalos', ancla: 1 });
  const re = (v = {}) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; pasear(() => mostrarEquipo(scene, guardar, { quieta: true })); const c = document.querySelector('.cinta0'); if (c && v.rol === undefined) c.scrollLeft = x || 0; };
  const bases = hu.map((q) => q && DATA.personajes[q].base), vinc = DATA.vinculos.filter((v) => bases.includes(v.a) && bases.includes(v.b));
  const fuera = hu.filter((q, i) => q && DATA.personajes[q].rol !== fo[i].rol).length;
  const res = e.plantel.filter((q) => !e.titulares.includes(q) && !ausente(e, q)).filter((q) => !S.rol || (S.rol === 'especial' ? !esDeLaObra(DATA.personajes[q]) : DATA.personajes[q].rol === S.rol)).sort((a, b) => med(b) - med(a));
  const media = Math.round(e.titulares.reduce((a, q) => a + med(q), 0) / Math.max(1, e.titulares.length));
  // El campo en perspectiva: x según la línea, y según el hueco
  const xs = fo.map((p) => p.x), x0 = Math.min(...xs), x1 = Math.max(...xs), XY = (p) => [11 + (p.x - x0) / (x1 - x0) * 74 + (p.y - .5) * -22, 34 + p.y * 62];
  const sitio = (q, i) => { const p = fo[i], [x, y] = XY(p), c = LUZ[p.rol], mal = q && DATA.personajes[q].rol !== p.rol; return q
    ? persona(q, { x, y, s: 15 + p.y * 8, a: `hueco:${i}`, cl: i === h ? 'si' : '', c, sub: `<b>${med(q)}</b>${t(nombre(q))}${mal ? '<em class="mal12" title="Fuera de su puesto">−10 %</em>' : ''}` })
    : `<button class="gente12 libre12 ${i === h ? 'si' : ''}" data-a="hueco:${i}" style="left:${x}%;top:${y}%;--h:17rem;--c:${c}"><b class="t luz12">+</b></button>`; };
  const lineas = vinc.map((v) => { const a = XY(fo[bases.indexOf(v.a)]), b = XY(fo[bases.indexOf(v.b)]); return { v, a, b, n: Math.round((.06 + (lazos[`${v.a}/${v.b}`] || 0)) * 100) }; });
  pintarSeccion(scene, 'Equipo', [`Media <b class="t" style="font-size:2.8rem;color:var(--oro)">${media}</b>`, fuera && `<span class="mal">${fuera} fuera de su puesto</span>`, e.titulares.length < 5 && `<span class="mal">Faltan ${5 - e.titulares.length}</span>`], `
    <div class="abs campo12"><svg class="lazos12">${lineas.map(({ a, b }) => `<line x1="${a[0]}%" y1="${a[1] - 2}%" x2="${b[0]}%" y2="${b[1] - 2}%"/>`).join('')}</svg>
      ${lineas.map(({ v, a, b, n }) => `<span class="lazo12 luz12" title="${t(v.nombre)}" style="left:${(a[0] + b[0]) / 2}%;top:${(a[1] + b[1]) / 2 - 2}%">+${n} %</span>`).join('')}
      ${hu.map(sitio).join('')}</div>
    <div class="abs formas12">${Object.keys(DATA.formaciones).map((n) => `<button data-a="forma:${n}" class="${n === e.formacion ? 'si' : ''}">${constela(n)}${n}</button>`).join('')}</div>
    <div class="abs eleg12">${id ? `${viva(id, 52, 'right:-4rem;top:9rem')}
      <b class="abs nomb12" style="left:0;top:11rem;font-size:${letra(id, 5, 15)}rem">${t(nombre(id))}</b><span class="abs luz12" style="left:.2rem;top:17rem;font:400 2rem/1 var(--dato)"><b style="color:${LUZ[DATA.personajes[id].rol]}">${ROLES[DATA.personajes[id].rol]}</b>${m.nivel ? ` · nivel ${m.nivel}` : ''}${m.despertar ? ` · despertar ${m.despertar}` : ''}</span>
      <div class="abs" style="left:2rem;top:25rem">${pentagono(id, m, 19, auraDe(id))}</div>
      <div class="abs" style="left:0;top:51rem;width:45rem">${runas(id, m)}</div>
      <div class="abs" style="right:2.4rem;top:1.6rem;display:flex;gap:1.6rem"><button class="btn chico oro" data-a="mejorar:${id}">Mejorar</button><button class="btn chico" data-a="ficha:${id}">Ficha</button></div>` : '<b class="abs nomb12" style="left:0;top:11rem">Hueco libre</b><p class="abs luz12" style="left:0;top:18rem;width:32rem">Elige a alguien de la fila para este puesto.</p>'}</div>
    <div class="abs filtro12 luz12">${[['', 'Todos'], ...Object.entries(ROLES), ['especial', 'Promos']].map(([k, n]) => `<button data-a="rol:${k}" class="${(S.rol || '') === k ? 'si' : ''}">${n}</button>`).join('')}<button class="btn chico azu" data-a="mejor">El mejor cinco</button></div>
    ${fila(res, 'entra', med, { vacio: 'Aún no tienes a nadie en esta categoría.' })}`, {
    quieta, clase: 'equipo12', libre: true, vela: 'der12', bolsas: '',
    acciones: {
      mejorar: (q) => { scene.pr = { id: q }; scene.navegar('progreso'); }, runa: () => {}, ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true }),
      hueco: (i) => re({ h: +i }), rol: (k) => re({ rol: k }), forma: (f) => { e.formacion = f; guardar(e); re(); },
      mejor: () => { scene.alinearAuto(); guardar(e); re(); },
      entra: (q) => {
        const i = e.titulares.indexOf(id);
        if (i >= 0) e.titulares[i] = q; else if (e.titulares.length < 5) e.titulares.push(q); else return;
        guardar(e);
        re({ h: Math.max(0, repartir(e.titulares, e.formacion).indexOf(q)) });
      },
    },
  });
}
