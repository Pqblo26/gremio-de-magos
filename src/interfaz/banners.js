// Banners: escaparate del banner abierto con su gente en grande, y el resultado de las tiradas.
import { pintar, viva, ico, t, nombre, letra, cromo } from './capa.js';
import { fila, pentagono, runas, pasear, circulo, LUZ } from './magia.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { GACHA, bannersActivos, faltanGarantia, textoProbabilidades } from '../core/gacha.js';
import { cristales, CRISTALES } from '../core/cristales.js';
import { modDe } from '../core/progreso.js';
import { pintarSeccion } from './marco.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

// Paisaje de cada banner: [fondo, ambiente, color, color oscuro, color claro].
const AIRE = {
  navidad: ['nieve', { clima: 'nieve' }, '#c8404a', '#8c2437', '#ffe08a'],
  ano_nuevo: ['pradera', { clima: 'chispas' }, '#d08a2c', '#96551c', '#fff0b0'],
  san_valentin: ['valle', { clima: 'petalos' }, '#d95c8c', '#9c3564', '#ffd9ea'],
};
const aire = (b) => AIRE[b.id] || ['santuario', { clima: 'mana' }, '#5a63c8', '#373c8c', '#ffe08a'];
const ALTO = { eisen: 56, himmel: 56, heiter: 66 };
const med = (e, id) => { const m = modDe(e, id); return mediaCon(id, m.nivel || 0, m.extra); };

export function mostrarBanners(scene, { quieta = false } = {}) {
  const e = scene.e, activos = bannersActivos();
  if (scene.premiosGacha) return mostrarPremios(scene);
  const b = activos.find((k) => k.id === scene.bannerSel) || activos[0], S = (scene.banSel ??= {});
  const cr = cristales();
  if (!b) {
    fondo(scene, 'santuario');
    return pintarSeccion(scene, 'Banners', [], '<div class="abs llega12" style="left:0;right:0;margin:auto;top:26rem"><b class="nomb12">Ahora no hay ningún banner</b><p class="luz12">Tus cristales se guardan para el siguiente.</p></div>', { clase: 'posada12', libre: true, bolsas: 'cristal' });
  }
  scene.bannerSel = b.id;
  const id = b.personajes.includes(S.id) ? S.id : b.personajes[0], carta = DATA.personajes[id], m = modDe(e, id), tiene = (q) => e.plantel.includes(q), desp = (q) => e.mods[q]?.despertar || 0;
  const [f, op, , , l] = aire(b), faltan = faltanGarantia(e, b);
  if (!quieta) fondo(scene, f, { ...op, ancla: 1 });
  const re = (v) => { Object.assign(S, v); pasear(() => mostrarBanners(scene, { quieta: true })); };
  const titulo = b.nombre.replace('Collab: ', '');
  pintarSeccion(scene, 'Banners', [t(b.lema)], `
    <b class="abs tit banner12" style="font-size:${Math.min(8.5, 8.5 * 11 / titulo.length).toFixed(2)}rem">${t(titulo)}</b>
    <div class="abs estrella12">${circulo(48, { n: 8, c: l, v: 80, cl: 'detras12' })}${circulo(42, { n: 6, c: l, suelo: true })}${viva(id, Math.min(54, ALTO[carta.base] || 54), '')}</div>
    <div class="abs quien12c"><b class="nomb12" style="font-size:${letra(id, 4.6, 13)}rem">${t(carta.nombre)}</b><span class="luz12"><b style="color:var(--oro)">${med(e, id)}</b> · <b style="color:${LUZ[carta.rol]}">${ROL[carta.rol]}</b>${tiene(id) ? ` · despertar ${desp(id)} de ${GACHA.despertarMax}` : ''}</span>
      <div class="pen12">${pentagono(id, m, 17, l)}</div>${runas(id, m)}</div>
    ${activos.length > 1 ? `<div class="abs filtro12 otros12b luz12">${activos.map((k) => `<button class="${k.id === b.id ? 'si' : ''}" data-a="banner:${k.id}">${t(k.nombre.replace('Collab: ', ''))}</button>`).join('')}</div>` : ''}
    ${fila(b.personajes, 'ver', (q) => med(e, q), { si: id, nota: (q) => (tiene(q) ? '<em class="t nv12">✓</em>' : '') })}
    <div class="abs tira12"><div class="luz12" title="${t(textoProbabilidades())}. Las variantes repetidas despiertan y mejoran sus atributos.${cr < GACHA.coste ? ` Ganas cristales en todos los modos: ${CRISTALES.jornada.L} por victoria de liga.` : ''}"><span>Garantizado en ${faltan} ${faltan === 1 ? 'tirada' : 'tiradas'} <i>?</i></span><div class="ex12"><i style="width:${(GACHA.garantia - faltan) / GACHA.garantia * 100}%"></i></div></div>
      <button class="btn azu" data-a="tirar:1" ${cr >= GACHA.coste ? '' : 'disabled'}>Tirar ×1 <small>${ico('cristal', 2.4)}${GACHA.coste}</small></button><button class="btn oro" data-a="tirar:10" ${cr >= GACHA.coste10 ? '' : 'disabled'}>Tirar ×10 <small>${ico('cristal', 2.4)}${GACHA.coste10}</small></button></div>`, {
    quieta, clase: 'banner12b', libre: true, vela: 'der12', bolsas: 'cristal',
    acciones: {
      ir: (k) => { scene.banSel = null; scene.navegar(k); }, ver: (q) => { sfx('menu'); re({ id: q }); }, runa: () => {}, banner: (k) => { scene.bannerSel = k; scene.banSel = null; mostrarBanners(scene); },
      ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: tiene(q) }),
      tirar: (n) => scene.tirarBanner(b, +n),
    },
  });
}

/** Las cartas salen boca abajo y se giran una a una; pulsar una (o «Ver todo») la adelanta. */
function mostrarPremios(scene) {
  const e = scene.e, premios = scene.premiosGacha, b = GACHA.banners.find((k) => k.id === scene.bannerSel) || GACHA.banners[0], [f, op, c, d] = aire(b), W = premios.length > 1 ? 15 : 24;
  const vistos = scene.premiosVistos, nuevas = premios.filter((p) => p.tipo === 'variante').length;
  fondo(scene, f, op);
  const cara = (p) => (p.id ? cromo(scene, p.id, med(e, p.id), W, `data-a="ficha:${p.id}"`) : `<div class="cromo r-bronce" style="--w:${W}rem"><span class="cara" style="display:grid;place-items:center">${ico('oro', W * .5)}</span><u>Bolsa de oro</u></div>`);
  pintar(scene, `<div class="abs velo0" style="background:linear-gradient(#1c1638aa,#1c163877)"></div>
    <div class="abs premios0 ${premios.length > 1 ? '' : 'una'}">${premios.map((p, i) => `<div class="tira t-${p.tipo} ${p.id ? `k-${DATA.personajes[p.id].rareza}` : ''} ${vistos ? 'vista' : ''}" data-i="${i}"><div class="giro"><button class="dorso" style="--w:${W}rem;--c:${c};--d:${d}" data-a="girar:${i}" aria-label="Descubrir carta">${ico('cristal', W * .4)}</button><div class="frente">${cara(p)}</div></div><small class="t-${p.estado}">${t(p.texto)}</small></div>`).join('')}</div>
    <div class="abs pie1"><button class="btn ver" id="seguir" data-a="seguir">${vistos ? 'Continuar' : 'Ver todo'}</button></div>`, {
    clase: 'premios', acciones: {
      girar: (i) => girar(+i), seguir: () => { if (quedan().length) return quedan().forEach((x) => girar(+x.dataset.i, true)); parar(); scene.premiosGacha = null; mostrarBanners(scene); },
      ficha: (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: e.plantel.includes(q) }),
    },
  });
  const caja = document.querySelector('.premios0'), quedan = () => [...caja.querySelectorAll('.tira:not(.vista)')];
  let reloj = 0;
  const parar = () => clearInterval(reloj);
  function girar(i, junto = false) {
    const x = caja.querySelector(`[data-i="${i}"]`), p = premios[i];
    if (!x || x.classList.contains('vista')) return;
    x.classList.add('vista');
    const rar = p.id && DATA.personajes[p.id].rareza;
    if (!junto || p.tipo === 'variante') sfx(p.tipo === 'variante' ? 'firma' : rar === 'oro' || rar === 'leyenda' ? 'magia' : 'moneda');
    if (p.tipo === 'variante') { const l = document.createElement('div'); l.className = 'abs destello0'; caja.parentNode.append(l); setTimeout(() => l.remove(), 700); }
    if (!quedan().length) { parar(); scene.premiosVistos = true; const s = document.getElementById('seguir'); if (s) s.textContent = 'Continuar'; }
  }
  if (vistos) return;
  // Antes de la primera variante hay una pausa un poco más larga.
  let espera = nuevas ? 2 : 1;
  reloj = setInterval(() => {
    if (!caja.isConnected) return parar();
    const x = quedan()[0];
    if (!x) return parar();
    if (premios[+x.dataset.i].tipo === 'variante' && espera-- > 0) { x.classList.add('tiembla'); return undefined; }
    espera = 2;
    return girar(+x.dataset.i);
  }, 320);
}
