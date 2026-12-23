// Equipo: los cinco titulares en su formación con su ilustración, la ficha del elegido, los vínculos
// activos y la reserva abajo. Se elige un hueco del campo y luego quién entra desde la reserva.
import { pintar, retrato, t, nombre, atributos, hechizos, verHechizo, conVentana, encuadre, cromo, letra } from './capa.js';
import { fondo } from '../core/fondos.js';
import { DATA, esDeLaObra } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { ausente } from '../core/encargos.js';
import { disponible } from '../core/descubrimiento.js';
import { modDe, bonoLazos, pendientes } from '../core/progreso.js';
import { abrirFicha } from '../core/ficha.js';

const ROLES = { vanguardia: 'Vanguardia', media: 'Línea media', retaguardia: 'Retaguardia' };
const COLOR = { vanguardia: '#ef5a66', media: '#ffb52e', retaguardia: '#3fa35a' }, SUAVE = { vanguardia: '#ff9f8a', media: '#ffd673', retaguardia: '#8fd6a0' };

/** Reparte los titulares como en la batalla: cada hueco toma al primero de su rol o, si no hay, al siguiente. */
export function repartir(titulares, formacion) {
  const libres = [...titulares], justo = titulares.length === 5;
  const huecos = DATA.formaciones[formacion].map((s) => { const k = libres.findIndex((id) => DATA.personajes[id].rol === s.rol); return k < 0 ? (justo ? libres.shift() : null) : libres.splice(k, 1)[0]; });
  return huecos.map((id) => id || libres.shift() || null);
}

export function mostrarEquipo(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, fo = DATA.formaciones[e.formacion], hu = repartir(e.titulares, e.formacion);
  const S = (scene.eq ??= { h: 0 }), h = Math.min(S.h, 4), id = hu[h], m = modDe(e, id), med = (q) => { const x = modDe(e, q); return mediaCon(q, x.nivel, x.extra); }, lazos = bonoLazos(e), P = pendientes(e);
  if (!quieta) fondo(scene, 'patio');
  const re = (v = {}) => { Object.assign(S, v); const x = document.querySelector('.cinta0')?.scrollLeft; mostrarEquipo(scene, guardar, { quieta: true }); const c = document.querySelector('.cinta0'); if (c && v.rol === undefined) c.scrollLeft = x || 0; };
  const bases = e.titulares.map((q) => DATA.personajes[q].base), vinc = DATA.vinculos.filter((v) => bases.includes(v.a) && bases.includes(v.b));
  const fuera = hu.filter((q, i) => q && DATA.personajes[q].rol !== fo[i].rol).length;
  const res = e.plantel.filter((q) => !e.titulares.includes(q) && !ausente(e, q)).filter((q) => !S.rol || (S.rol === 'especial' ? !esDeLaObra(DATA.personajes[q]) : DATA.personajes[q].rol === S.rol)).sort((a, b) => med(b) - med(a));
  const de = (b) => e.titulares.find((q) => DATA.personajes[q].base === b);
  const carta = (q, i, c) => (q ? `<button class="carta0 ${i === h ? 'si' : ''}" data-a="hueco:${i}" data-ficha="${q}" style="--f:${SUAVE[c]}"><span class="ven">${encuadre(q)}</span><b class="t me">${med(q)}</b><span class="no t" ${nombre(q).length > 14 ? `style="font-size:${letra(q, 2, 14)}rem"` : ''}>${t(nombre(q))}</span>${DATA.personajes[q].rol !== c ? '<em>−10 %</em>' : ''}</button>`
    : `<button class="carta0 ${i === h ? 'si' : ''}" data-a="hueco:${i}"><span class="vacio t">?</span><span class="no t">Libre</span></button>`);
  const extra = [[P.nivel || P.pergaminos || P.reliquias ? 'Mejorar ●' : 'Mejorar', 'progreso'], ['Mis equipos', 'equipos'], ['Vínculos', 'vinculos'], ['Trayectorias', 'escuela']].filter(([, k]) => disponible(e, k));
  const media = Math.round(e.titulares.reduce((a, q) => a + med(q), 0) / Math.max(1, e.titulares.length));
  pintar(scene, `<div class="abs velo0"></div>
    <div class="chips"><b class="tit" style="font-size:4.6rem">Equipo</b><span class="chip">Media ${media}</span>${fuera ? `<span class="chip" style="background:#ffd0d4">${fuera} fuera de su puesto</span>` : ''}${e.titulares.length < 5 ? `<span class="chip" style="background:#ffd0d4">Faltan ${5 - e.titulares.length}</span>` : ''}
      <span class="barraeq">${extra.map(([n, k]) => `<button class="btn chico" data-a="ir:${k}">${n}</button>`).join('')}<button class="btn chico azu" data-a="mejor">El mejor cinco</button><button class="btn chico" data-a="ir:plaza">Volver a la aldea</button></span></div>
    <div class="abs panel" style="left:2.6rem;top:9.4rem;width:26rem;height:43rem"><b class="t" style="font-size:2.5rem">Formación</b><div class="formas">${Object.entries(DATA.formaciones).map(([n, l]) => `<button data-a="forma:${n}" class="${n === e.formacion ? 'si' : ''}"><span>${l.map((p) => `<i style="left:${(p.x - .08) * 260}%;top:${p.y * 100}%;background:${COLOR[p.rol]}"></i>`).join('')}</span><b class="t">${n}</b></button>`).join('')}</div>
      <b class="t" style="font-size:2.5rem;display:block;margin:1.6rem 0 .8rem">Vínculos <small>${vinc.length || ''}</small></b><div class="vinc">${vinc.slice(0, 3).map((v) => `<div>${retrato(scene, de(v.a), 3.8, '#bfe0f7')}${retrato(scene, de(v.b), 3.8, '#bfe0f7')}<span><b>${t(v.nombre)}</b><small>+${Math.round((.06 + (lazos[`${v.a}/${v.b}`] || 0)) * 100)} % a los dos</small></span></div>`).join('') || '<small>Junta a dos personajes que se conozcan y los dos ganan un 6 %.</small>'}</div></div>
    <div class="abs campo0">${['retaguardia', 'media', 'vanguardia'].map((c) => { const q = fo.map((p, i) => [p, i]).filter(([p]) => p.rol === c); return `<div class="col0 n${q.length}"><b class="t r-${c}">${ROLES[c]}</b>${q.map(([, i]) => carta(hu[i], i, c)).join('')}</div>`; }).join('')}</div>
    <div class="abs panel ficha0" style="right:2.6rem;top:9.4rem;width:33rem;height:43rem">${id ? `<b class="abs t med">${med(id)}</b><b class="t" style="font-size:${letra(id, 3.6, 14)}rem!important;display:block;max-width:27rem;white-space:nowrap">${t(nombre(id))}</b><small>${t(DATA.personajes[id].variante)}${m.nivel ? ` · nivel ${m.nivel}` : ''}${m.despertar ? ` · despertar ${m.despertar}` : ''}</small><div style="height:.7rem"></div>${atributos(id, m)}<div style="height:.9rem"></div>${hechizos(id, m)}<p id="hzd" class="sub">Pulsa un hechizo para ver qué hace.</p>
      <div class="abs" style="left:1.8rem;right:1.8rem;bottom:1.8rem;display:flex;gap:1.6rem"><button class="btn chico oro" data-a="mejorar:${id}">Mejorar</button><button class="btn chico" data-a="ficha:${id}">Ver ficha</button></div>` : '<b class="t" style="font-size:3rem">Hueco libre</b><p>Elige a alguien de la reserva para que ocupe este puesto.</p>'}</div>
    <div class="abs reserva0"><div class="rol0"><b class="t" style="font-size:2.2rem">Reserva</b>${[['', 'Todos'], ...Object.entries(ROLES), ['especial', 'Promos']].map(([k, n]) => `<button data-a="rol:${k}" class="${(S.rol || '') === k ? 'si' : ''}">${n}</button>`).join('')}</div><div class="cinta0">${res.map((q) => cromo(scene, q, med(q), 9, `data-a="entra:${q}"`)).join('') || '<p style="padding:3rem 0">Aún no tienes a nadie en esta categoría.</p>'}</div></div>`, {
    quieta, clase: 'equipo',
    acciones: {
      ir: (k) => scene.navegar(k), mejorar: (q) => { scene.pr = { id: q }; scene.navegar('progreso'); }, hechizo: verHechizo, ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true })),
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
