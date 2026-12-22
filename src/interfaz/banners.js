// Banners: escaparate del banner abierto con su gente en grande, y el resultado de las tiradas.
import { pintar, viva, retrato, ico, t, nombre, atributos, hechizos, verHechizo, conVentana, letra, cromo, barrah } from './capa.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { GACHA, bannersActivos, faltanGarantia, textoProbabilidades } from '../core/gacha.js';
import { cristales, CRISTALES } from '../core/cristales.js';
import { modDe } from '../core/progreso.js';
import { abrirFicha } from '../core/ficha.js';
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
  const prox = GACHA.banners.find((k) => k.abierto === false), luego = prox ? `Después: ${prox.nombre.replace('Collab: ', '')}, ${(prox.fecha || 'por anunciar').toLowerCase()}` : '';
  const cr = cristales(), saldo = `<span class="chip" title="Cristales de maná">${ico('cristal', 2.8)}${cr}</span>`;
  const salir = `<button class="btn chico" data-a="ir:plaza">Volver a la aldea</button>`, ir = (k) => { scene.banSel = null; scene.navegar(k); };
  if (!b) {
    fondo(scene, 'santuario');
    return pintar(scene, `<div class="chips">${saldo}<span class="barraeq">${salir}</span></div><div class="abs panel" style="left:39rem;top:24rem;width:50rem;text-align:center"><b class="t" style="font-size:3.4rem">Ahora no hay ningún banner</b><p class="sub">Tus cristales se guardan para el siguiente.${luego ? ` ${t(luego)}.` : ''}</p></div>`, { acciones: { ir } });
  }
  scene.bannerSel = b.id;
  const id = b.personajes.includes(S.id) ? S.id : b.personajes[0], carta = DATA.personajes[id], m = modDe(e, id), tiene = (q) => e.plantel.includes(q), desp = (q) => e.mods[q]?.despertar || 0;
  const [f, op, c, d, l] = aire(b), faltan = faltanGarantia(e, b), muchos = b.personajes.length > 6;
  if (!quieta) fondo(scene, f, op);
  const re = (v) => { Object.assign(S, v); mostrarBanners(scene, { quieta: true }); };
  const titulo = b.nombre.replace('Collab: ', '');
  pintar(scene, `<div class="abs diag" style="background:var(--c)"></div><div class="abs diag" style="background:var(--d);width:49rem"></div>
    <div class="abs" style="left:4rem;top:2.6rem;width:44rem;color:#fff"><b class="tit" style="font-size:${Math.min(5.5, 5.5 * 13 / titulo.length).toFixed(2)}rem;line-height:1;display:block;white-space:nowrap">${t(titulo)}</b><p style="font-size:1.8rem;margin-top:.6rem;max-width:38rem;line-height:1.25">${t(b.lema)}</p></div>
    <div class="abs gente0 ${muchos ? 'dos' : ''}" style="left:4rem;top:15rem">${b.personajes.map((q, j) => `<button data-a="ver:${q}" data-ficha="${q}" class="${q === id ? 'si' : ''}" style="--w:${muchos ? 18 : 37 - j * 1.6}rem">${retrato(scene, q, muchos ? 4.4 : 5.4, '#bfe0f7')}<span><b class="t">${t(nombre(q))}</b><small>${tiene(q) ? `En tu gremio · despertar ${desp(q)}/${GACHA.despertarMax}` : muchos ? 'Sin conseguir' : 'Aún no está en tu gremio'}</small></span>${muchos ? '' : `<u class="t">${med(e, q)}</u>`}</button>`).join('')}</div>
    <div class="abs garantia0" style="left:4rem;bottom:2.4rem"><b class="t">Garantizado en ${faltan} ${faltan === 1 ? 'tirada' : 'tiradas'}</b>${barrah((GACHA.garantia - faltan) / GACHA.garantia * 100)}<small>${t(luego)}</small></div>
    <div class="abs heroe"><div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:end">${viva(id, ALTO[carta.base] || 64, 'position:relative')}</div></div>
    <div class="abs panel ficha0" style="right:3rem;top:9.6rem;width:33rem"><b class="abs t med">${med(e, id)}</b><b class="t" style="font-size:${letra(id, 4.4, 11)}rem;display:block;max-width:25rem;white-space:nowrap;line-height:1.1">${t(carta.nombre)}</b><small>${t(carta.variante || '')}</small><div class="nvl"><b class="t">${ROL[carta.rol]}</b><button class="btn chico" style="margin-left:auto" data-a="ficha:${id}">Ficha</button></div>${atributos(id, m)}<b class="t" style="font-size:2.1rem;display:block;margin:1.1rem 0 .6rem">Hechizos</b>${hechizos(id, m)}<p id="hzd" class="sub">Pulsa un hechizo para ver qué hace.</p></div>
    ${activos.length > 1 ? `<div class="abs otros0">${activos.map((k) => `<button class="btn chico ${k.id === b.id ? 'oro' : ''}" data-a="banner:${k.id}">${t(k.nombre.replace('Collab: ', ''))}</button>`).join('')}</div>` : ''}
    <div class="abs tirar0"><button class="btn azu" data-a="tirar:1" ${cr >= GACHA.coste ? '' : 'disabled'}><span>Tirar ×1</span><em>${ico('cristal', 2.4)}${GACHA.coste}</em></button><button class="btn oro" data-a="tirar:10" ${cr >= GACHA.coste10 ? '' : 'disabled'}><span>Tirar ×10</span><em>${ico('cristal', 2.4)}${GACHA.coste10}</em></button></div>
    <div class="abs prob0">${cr < GACHA.coste ? `Ganas cristales en todos los modos: ${CRISTALES.jornada.L} por victoria de liga.` : `${t(textoProbabilidades())}. Las variantes repetidas despiertan y mejoran sus atributos.`}</div>
    <div class="abs" style="right:3rem;top:2.4rem;display:flex;gap:1.6rem;align-items:center">${saldo}${salir}</div>`, {
    quieta, clase: 'modo banner', estilo: `--c:${c};--d:${d};--l:${l}`,
    acciones: {
      ir, ver: (q) => { sfx('menu'); re({ id: q }); }, hechizo: verHechizo, banner: (k) => { scene.bannerSel = k; scene.banSel = null; mostrarBanners(scene); },
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: tiene(q) })),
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
      ficha: (q) => conVentana(() => abrirFicha(scene, q, { mods: modDe(e, q), tiene: e.plantel.includes(q) })),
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
