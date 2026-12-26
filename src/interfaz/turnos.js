// Lo que se ve encima del combate por turnos: marcador, orden de turno, tu grupo, las cartas de acción y quién
// hace qué. El campo y las animaciones son de Phaser (scenes/TurnBattleScene.js); aquí solo se lee el modelo.
import { asegurar, ico, icoHechizo, retratoChibi, t, letra } from './capa.js';
import { DATA } from '../core/data.js';
import { ROL } from '../core/tarjeta.js';
import { MAX_RONDAS } from '../battle/TurnBattle.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { sfx } from '../core/sonido.js';

const FONDO = { L: '#a9d4f5', R: '#ffb9b2' };
const ESTILO = { heal: 'corazon', barrier: 'murallas', buff: 'estofado', taunt: 'murallas', golpe: 'espadas', strike: 'espadas', dash: 'espadas', proyectil: 'baston' };
/** Icono de una acción elegida. */
export const icoAccion = (u, a) => (a.tipo === 'basico' ? (u.carta.basico === 'melee' ? 'espadas' : 'baston') : a.tipo === 'ocultar' ? 'farolillo' : a.tipo === 'defender' ? 'murallas' : a.tipo === 'firma' ? 'corona' : icoHechizo(u.carta.habilidades[a.i]));

/** Monta los mandos. m: { auto(), velocidad(), ordenes(), ayuda(), sonido(), carta(i), unidad(uid), volver() }. */
export function montarTurnos(scene, m) {
  const b = scene.b, cfg = scene.cfg, raiz = document.createElement('div');
  raiz.id = 'campal'; raiz.className = 'turnos';
  const propio = ['historia', 'copa', 'amistoso'].includes(cfg.modo);
  const esc = { L: escudo(scene, b.equipos.L.nombre, cfg.blason?.color || COLOR_PROPIO, { propio, ...(propio && cfg.blason) }), R: escudo(scene, b.equipos.R.nombre, cfg.rival?.color || '#8a8f9c') };
  const lado = (l) => `<div class="lado9 ${l}"><span class="px bla0" style="width:7.6rem;height:8.55rem;background-image:url(${scene.textures.getBase64(esc[l])})"></span><div><b class="t">${t(b.equipos[l].nombre)}</b><div class="sello9" title="Vida del sello"><i></i><em></em></div><div class="res9" title="Resonancia: llena permite usar una Ulti"><i></i><em class="t">¡Ulti!</em></div></div></div>`;
  raiz.innerHTML = `<div class="alto9">${lado('L')}<div class="ronda10 t"><small>Ronda</small><b></b></div>${lado('R')}</div>
    <div class="orden10"></div><div class="aviso10 t"></div><div class="cinta10 t"></div>
    <div class="pie10"><div class="tropa9"></div><div class="mano10"></div><div class="jugada10"></div>
      <div class="util10"><div><button data-c="ordenes" title="Qué hace cada uno en Auto">Órdenes</button><button data-c="ayuda">Ayuda</button><button data-c="sonido">Sonido</button><button data-c="rendirse">Rendirse</button></div><button data-c="auto" class="t auto10">Auto</button><button data-c="velocidad" class="t vel10"></button></div></div>
    <div class="ficha10"></div><div class="relevo10" hidden></div>`;
  document.body.append(raiz);
  const $ = (s) => raiz.querySelector(s), $$ = (s) => [...raiz.querySelectorAll(s)];
  const sellos = $$('.sello9'), res = $$('.res9'), tropa = $('.tropa9'), mano = $('.mano10'), jugada = $('.jugada10'), orden = $('.orden10'), ficha = $('.ficha10'), aviso = $('.aviso10'), cinta = $('.cinta10'), relevo = $('.relevo10');
  const caras = new Map(), cara = (u, s) => { const k = `${u.uid}/${s}`; if (!caras.has(k)) caras.set(k, retratoChibi(scene, u.id, s, FONDO[u.equipo], u.equipo === 'R' ? 'transform:scaleX(-1)' : '')); return caras.get(k); };
  raiz.addEventListener('click', (ev) => {
    const q = ev.target.closest('[data-c]');
    if (!q || q.disabled) return;
    const [a, x] = q.dataset.c.split(':');
    if (a === 'rendirse') { asegurar(q, () => { q.disabled = true; m.rendirse(); }); return; }
    q.blur(); m[a]?.(x === undefined ? undefined : +x);
  });
  mano.addEventListener('pointerover', (ev) => { const q = ev.target.closest('[data-c^=carta]'); if (q) m.mirar(+q.dataset.c.split(':')[1]); });
  let grupo = null, cartas = [];
  function montarTropa(l) {
    grupo = l; cartas = b.unidades.filter((u) => u.equipo === l);
    tropa.innerHTML = cartas.map((u) => `<button data-c="unidad:${u.uid}">${cara(u, 8.4)}<i class="vida9"></i><i class="mana9"></i><b class="t" style="font-size:${Math.max(1.15, Math.min(1.5, +letra(u.id, 1.5, 9)))}rem">${t(u.carta.nombre)}</b><span class="hace10"></span></button>`).join('');
  }
  let huella = '';
  function pintar() {
    const vis = (u) => Math.max(0, scene.vis.get(u) ?? u.vida);
    if (grupo !== scene.lado) montarTropa(scene.lado);
    $('.ronda10 b').textContent = Math.min(scene.rondaActual || b.ronda, MAX_RONDAS);
    ['L', 'R'].forEach((l, i) => {
      const s = b.sellos[l], abierto = b.selloExpuesto(l), r = b.resonancia[l];
      sellos[i].style.setProperty('--v', vis(s) / s.max); sellos[i].classList.toggle('abierto', abierto);
      sellos[i].lastChild.textContent = abierto ? '¡Sello sin protección!' : `Sello ${Math.round(vis(s))}`;
      res[i].style.setProperty('--v', Math.min(1, r / 100)); res[i].classList.toggle('llena10', r >= 100);
    });
    cartas.forEach((u, i) => {
      const c = tropa.children[i], a = scene.acciones.get(u.uid), v = vis(u) / u.vidaMax, cae = v <= 0;
      c.classList.toggle('si', scene.actual === u); c.classList.toggle('ko', cae);
      const [vida, mana] = c.querySelectorAll('i'); vida.style.setProperty('--v', v); vida.classList.toggle('mal', v < .35); mana.style.setProperty('--v', u.mana / u.manaMax);
      c.lastChild.innerHTML = a && !cae ? `${ico(icoAccion(u, a), 2.8)}${a.objetivo && a.objetivo !== u ? (a.objetivo.sello ? ico('cristal', 2.8) : cara(a.objetivo, 2.8)) : ''}` : '';
    });
    const vel = (u) => u.velocidad * (u.velBuff > 0 ? 1.3 : 1) * (u.lento > 0 ? .7 : 1), vivos = b.unidades.filter((u) => vis(u) > 0).sort((x, y) => vel(y) - vel(x));
    const h = vivos.map((u) => `${u.uid}${scene.turnoDe === u ? '!' : scene.hechos?.has(u) ? '-' : ''}${scene.actual === u ? '*' : ''}`).join();
    if (h !== huella) { huella = h; orden.innerHTML = vivos.map((u) => `<span class="${u.equipo} ${scene.turnoDe === u ? 'ya' : scene.hechos?.has(u) ? 'pasado' : ''} ${scene.actual === u ? 'mio' : ''}">${cara(u, 3.9)}</span>`).join(''); }
    const au = $('.auto10'); au.classList.toggle('si', scene.auto); au.textContent = scene.auto ? 'Auto: sí' : 'Auto';
    $('.vel10').textContent = `×${scene.vel}`;
  }
  return {
    pintar, cara,
    /** Cartas de acción: [{ icono, nombre, sub, ok, tecla, cl, desc, extra }]. */
    mano(l) {
      raiz.classList.toggle('eligiendo', !!l); jugada.classList.remove('si');
      if (!l) { mano.innerHTML = ''; ficha.classList.remove('si'); return; }
      const una = (c, i) => `<button data-c="carta:${i}" class="${c.cl || ''}" ${c.ok === false ? 'aria-disabled="true"' : ''}>${c.icono ? ico(c.icono, c.chica ? 3 : 4.8) : ''}<b>${t(c.nombre)}</b>${c.sub ? `<em>${c.sub}</em>` : ''}${c.lleno === undefined ? '' : `<i class="carga10" style="--v:${c.lleno}"></i>`}<kbd>${i + 1}</kbd></button>`, todas = l.map(una);
      mano.innerHTML = todas.filter((_, i) => !l[i].chica).join('') + `<div>${todas.filter((_, i) => l[i].chica).join('')}</div>`;
    },
    elegida(i) { mano.querySelectorAll('button').forEach((q, k) => q.classList.toggle('si', k === i)); },
    /** Recuadro que explica la carta o el personaje que se mira. html ya preparado. */
    explicar(html) { ficha.innerHTML = html || ''; ficha.classList.toggle('si', !!html); },
    persona(o, vida) {
      if (o.sello) return `<b class="t">Sello de ${t(b.equipos[o.equipo].nombre)}</b><p>${b.selloExpuesto(o.equipo) ? 'Sin protección: se puede atacar.' : 'Lo protege la vanguardia.'} Vida ${Math.round(vida)} de ${o.max}.</p>`;
      const e = DATA.escuelas.escuelas[o.carta.escuela];
      return `<div class="quien10">${cara(o, 6)}<span><b class="t">${t(o.carta.nombre)}</b><small>${ROL[o.rol]} · ${t(e?.nombre || '')}${o.nivel ? ` · nivel ${o.nivel}` : ''}</small><span class="efs8"><span class="efecto8">${ico('corazon', 2.4)}<b>${Math.max(0, Math.round(vida))}/${o.vidaMax}</b></span><span class="efecto8">${ico('pocion', 2.4)}<b>${Math.round(o.mana)}</b></span><span class="efecto8">${ico('rayo', 2.4)}<b>${o.velocidad}</b></span></span></span></div>`;
    },
    /** Quién hace qué y a quién, mientras se resuelve la ronda. */
    jugada(u, nombre, icono, a = [], ulti = false) {
      jugada.innerHTML = `${cara(u, 7.6)}<span class="${u.equipo}"><small>${t(u.carta.nombre)}</small><b class="t">${t(nombre)}</b></span>${ico(ESTILO[icono] || icono || 'baston', 5)}${a.length ? `<div>${a.slice(0, 5).map((o) => (o.sello ? ico('cristal', 5) : cara(o, a.length > 2 ? 5 : 7.6))).join('')}</div>` : ''}`;
      jugada.className = `jugada10 ${u.equipo} ${ulti ? 'ulti10' : ''}`; void jugada.offsetWidth; jugada.classList.add('si');
    },
    aviso(s, cl = '') { aviso.textContent = s || ''; aviso.className = `aviso10 t ${cl} ${s ? 'si' : ''}`; },
    cinta(s, sub = '', cl = '') { cinta.innerHTML = s ? `<b>${t(s)}</b>${sub ? `<small>${t(sub)}</small>` : ''}` : ''; cinta.className = `cinta10 t ${cl}`; if (s) { void cinta.offsetWidth; cinta.classList.add('si'); } },
    esconder(si) { raiz.classList.toggle('fuera10', si); },
    relevo(l, listo) {
      relevo.hidden = !l;
      if (!l) return;
      relevo.innerHTML = `<div class="panel9 ${l}"><b class="lazo9 t">Ronda ${b.ronda}</b><span class="px bla0" style="width:10.8rem;height:12.15rem;background-image:url(${scene.textures.getBase64(esc[l])})"></span><b class="t">Turno de ${t(b.equipos[l].nombre)}</b><p>Pasa los controles. Cuando el otro no mire, sigue.</p><button class="t" data-c="pasar">Elegir órdenes</button></div>`;
      m.pasar = () => { relevo.hidden = true; sfx('ok'); listo(); };
    },
    apagar(que) { $(`[data-c="${que}"]`).disabled = true; },
    quitar() { raiz.remove(); },
  };
}
