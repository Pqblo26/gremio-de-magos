// Lo que se ve encima de la batalla campal del Examen: marcador, tu grupo, hechizos, planes y duelos.
// El campo lo dibuja Phaser (scenes/BattleScene.js); aquí solo se lee el modelo Battle y se mandan órdenes.
import { asegurar, ico, icoHechizo, retratoChibi, t } from './capa.js';
import { DATA } from '../core/data.js';
import { ROL } from '../core/tarjeta.js';
import { TECNICAS, TEC } from '../battle/rules.js';
import { TIEMPO_DUELO } from '../battle/Battle.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { sfx } from '../core/sonido.js';

export const PLANES = [
  { id: null, tecla: 'Q', nombre: 'A su aire', icono: 'entreno', ayuda: 'El grupo decide solo: avanza, se repliega si va perdiendo y va al sello cuando puede.' },
  { id: 'avanzar', tecla: 'W', nombre: 'Avanzar', icono: 'espadas', ayuda: 'Todos en formación hacia el rival, con la vanguardia delante.' },
  { id: 'aguantar', tecla: 'E', nombre: 'Aguantar', icono: 'murallas', ayuda: 'Se quedan cerca de vuestro sello a esperar. Bueno para que vuelvan los caídos.' },
  { id: 'sello', tecla: 'T', nombre: 'Al sello', icono: 'cristal', ayuda: 'A por el sello rival. Aguanta mucho si no tiene al menos a dos fuera de combate.' },
];

/** Medalla redonda de una técnica de duelo. */
export function medalla(scene, id, w) {
  const T = TEC[id], k = escudo(scene, '', T.color, { propio: true, forma: 'redondo', dibujo: 'liso', metal: 'plata', simbolo: T.simbolo });
  return `<span class="px bla0" style="width:${w}rem;height:${w * 9 / 8}rem;background-image:url(${scene.textures.getBase64(k)})"></span>`;
}

/** Monta los mandos. m: { battle, simular, elegir(u), hechizo(i), ulti(), pausa(), velocidad(), ayuda(), sonido() }. Devuelve { pintar, quitar }. */
export function montarCampal(scene, m) {
  const b = m.battle, raiz = document.createElement('div'), cfg = scene.cfg;
  raiz.id = 'campal';
  const esc = (l) => scene.textures.getBase64(l === 'L' ? escudo(scene, b.equipos.L.nombre, cfg.blason?.color || COLOR_PROPIO, { propio: true, ...cfg.blason }) : escudo(scene, b.equipos.R.nombre, cfg.rival?.color || '#a83a3a'));
  const lado = (l) => `<div class="lado9 ${l}"><span class="px bla0" style="width:6.4rem;height:7.2rem;background-image:url(${esc(l)})"></span><div><b class="t">${t(b.equipos[l].nombre)}</b><div class="sello9"><i></i><em></em></div><div class="res9"><i></i></div></div></div>`;
  raiz.innerHTML = `<div class="caja9">
    <div class="alto9">${lado('L')}<div class="centro9"><b class="reloj9 t"></b><span class="t"><u></u><small>bajas</small><u></u></span></div>${lado('R')}</div>
    <div class="aviso9 t"></div><div class="cinta10 t"></div>
    <div class="util9"><button data-c="pausa" title="Pausa (Espacio)">Pausa</button><button data-c="velocidad" title="Velocidad">×1</button>${m.simular ? '' : '<button data-c="auto" title="Si está puesto, lanzan solos sus hechizos">Hechizos solos: sí</button>'}<button data-c="ayuda">Ayuda</button><button data-c="sonido">Sonido</button>${m.simular ? '' : '<button data-c="rendirse">Rendirse</button>'}</div>
    <div class="bajo9"><div class="tropa9"></div>${m.simular ? '<div class="nota9 t">Simulación en curso</div>' : `<div class="hech9"></div><div class="plan9">${PLANES.map((p, i) => `<button data-c="plan:${i}" data-t="${p.ayuda}">${ico(p.icono, 3.2)}<b class="t">${p.nombre}</b><kbd>${p.tecla}</kbd></button>`).join('')}</div>`}</div>
    <p class="ayuda9"></p><div class="duelo9" hidden></div></div>`;
  document.body.append(raiz);
  const $ = (s) => raiz.querySelector(s), $$ = (s) => [...raiz.querySelectorAll(s)];
  const [selL, selR] = $$('.sello9'), [resL, resR] = $$('.res9 i'), bajas = $$('.centro9 u'), tropa = $('.tropa9'), hech = $('.hech9'), duelo = $('.duelo9'), ayuda = $('.ayuda9'), aviso = $('.aviso9'), cinta = $('.cinta10');
  const ya = new Map(), pon = (el, k, v) => { if (!el) return; const c = ya.get(el) || ya.set(el, {}).get(el); if (c[k] === v) return; c[k] = v; if (k === 'text') el.textContent = v; else if (k.startsWith('--')) el.style.setProperty(k, v); else el.classList.toggle(k, v); };

  raiz.addEventListener('click', (ev) => {
    const q = ev.target.closest('[data-c]');
    if (!q || q.disabled) return;
    const [a, x] = q.dataset.c.split(':');
    sfx('ok');
    if (a === 'rendirse') asegurar(q, () => b.fin || b.terminar('R', 'rendicion')); else if (a === 'plan') m.plan(PLANES[x].id); else if (a === 'unidad') m.elegir(b.unidades.find((u) => u.uid === +x)); else if (a === 'hechizo') m.hechizo(+x); else if (a === 'duelo') b.elegirDuelo(x); else m[a]?.();
    q.blur();
  });
  raiz.addEventListener('pointerover', (ev) => { const q = ev.target.closest('[data-t]'); ayuda.textContent = q?.dataset.t || ''; ayuda.classList.toggle('si', !!q); });

  // ===== Tu grupo y los hechizos del elegido =====
  const mios = b.unidades.filter((u) => u.equipo === 'L');
  tropa.innerHTML = mios.map((u) => `<button data-c="unidad:${u.uid}" data-t="${t(`${u.carta.nombre}, ${ROL[u.rol].toLowerCase()} · ${DATA.escuelas.escuelas[u.carta.escuela].nombre}`)}">${retratoChibi(scene, u.id, 7.6, '#bfe0f7')}<i class="vida9"></i><i class="mana9"></i><b class="t">${t(u.carta.nombre)}</b><em class="t"></em><s>${ico('corona', 2.4)}</s></button>`).join('');
  const cartas = [...tropa.children];
  let deQuien = null;
  function hechizosDe(u) {
    if (!hech) return;
    deQuien = u;
    if (!u) { hech.innerHTML = ''; return; }
    const uno = (h, i, firma) => { const H = DATA.habilidades[h]; return `<button data-c="${firma ? 'ulti' : `hechizo:${i}`}" class="${firma ? 'ulti9' : ''}" data-t="${t(H.desc || H.nombre)}"><i class="cd9"></i>${ico(firma ? 'corona' : icoHechizo(h), 4)}<b>${t(H.nombre)}</b><kbd>${firma ? 'R' : i + 1}</kbd><em class="t"></em></button>`; };
    hech.innerHTML = u.carta.habilidades.slice(0, 3).map((h, i) => uno(h, i)).join('') + (u.carta.firma ? uno(u.carta.firma, 3, true) : '');
  }

  // ===== Duelo =====
  let dueloDe = null, revelado = false;
  function pintarDuelo() {
    const d = m.simular ? null : b.duelo;
    if (d !== dueloDe) {
      dueloDe = d; revelado = false; duelo.hidden = !d;
      if (!d) return;
      sfx('magia');
      const cara = (u, l) => `<div class="cara9 ${l}">${retratoChibi(scene, u.id, 15, l === 'L' ? '#bfe0f7' : '#ffcfca')}<b class="t">${t(u.carta.nombre)}</b></div>`;
      duelo.innerHTML = `<div class="panel9"><b class="lazo9 t">¡Duelo de hechizos!</b>${cara(d.L[0], 'L')}
        <div class="lee9"><small>${t(d.R[0].carta.nombre)} suele usar</small><div>${Object.entries(d.habitos.R).map(([id, p]) => `<span style="--p:${p}">${medalla(scene, id, 3.4 + p * 6)}<b class="t">${TEC[id].nombre}</b><i>${Math.round(p * 100)} %</i></span>`).join('')}</div></div>${cara(d.R[0], 'R')}
        <div class="tiempo9"><i></i></div>
        <div class="elige9"><small>¿Con qué respondes?</small><div>${TECNICAS.map((T, i) => `<button data-c="duelo:${T.id}">${medalla(scene, T.id, 6)}<span><b class="t">${T.nombre}</b><em>gana a ${medalla(scene, T.gana, 2.4)} ${TEC[T.gana].nombre}</em></span><kbd>${i + 1}</kbd></button>`).join('')}</div></div></div>`;
    }
    if (!d) return;
    if (!d.resultado) { pon(duelo.querySelector('.tiempo9 i'), '--v', (d.tiempo / TIEMPO_DUELO).toFixed(3)); return; }
    if (revelado) return;
    revelado = true; sfx(d.resultado === 'L' ? 'fuerte' : 'golpe');
    const txt = { L: '¡Duelo ganado!', R: 'Duelo perdido', empate: 'Empate' }[d.resultado];
    const por = d.resultado === 'empate' ? 'Los dos habéis hecho lo mismo.' : d.resultado === 'L' ? `${TEC[d.elegidaL].nombre} gana a ${TEC[d.elegidaR].nombre}.` : `${TEC[d.elegidaR].nombre} gana a ${TEC[d.elegidaL].nombre}.`;
    duelo.querySelector('.lee9').innerHTML = `<div class="choque9 ${d.resultado}">${medalla(scene, d.elegidaL, 9)}<b class="t">contra</b>${medalla(scene, d.elegidaR, 9)}</div>`;
    duelo.querySelector('.elige9').innerHTML = `<b class="fin9 t ${d.resultado}">${txt}</b><p>${por}</p>`;
    duelo.querySelector('.tiempo9').hidden = true;
  }

  // ===== Cada fotograma =====
  let avisado = '', avisoT = 0;
  const avisar = (s) => { if (s === avisado) return; avisado = s; aviso.textContent = s; aviso.classList.remove('si'); void aviso.offsetWidth; if (s) { aviso.classList.add('si'); avisoT = b.t; } };
  const fueraDe = (l) => b.unidades.filter((u) => u.equipo === l && u.ko).length;
  function sello(el, l) {
    const s = b.sellos[l], n = fueraDe(l);
    pon(el.firstChild, '--v', (s.vida / s.max).toFixed(3)); pon(el, 'abierto', n >= 2);
    pon(el.lastChild, 'text', n >= 2 ? '¡Sello abierto!' : `Sello protegido (${n} de 2 fuera)`);
  }
  return {
    avisar,
    cinta(s, cl = '') { cinta.innerHTML = s ? `<b>${t(s)}</b>` : ''; cinta.className = `cinta10 t ${cl}`; if (s) { void cinta.offsetWidth; cinta.classList.add('si'); } },
    pausado(si) { raiz.classList.toggle('pausa9', si); },
    pintar() {
      const s = Math.ceil(b.restante);
      pon($('.reloj9'), 'text', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); pon($('.reloj9'), 'prisa', s <= 20);
      pon(bajas[0], 'text', String(b.stats.L.kos)); pon(bajas[1], 'text', String(b.stats.R.kos));
      sello(selL, 'L'); sello(selR, 'R');
      for (const [el, l] of [[resL, 'L'], [resR, 'R']]) { pon(el, '--v', (b.resonancia[l] / 100).toFixed(2)); pon(el, 'lleno', b.resonancia[l] >= 100); }
      mios.forEach((u, i) => {
        const c = cartas[i];
        pon(c, 'si', u === scene.sel); pon(c, 'ko', u.ko); pon(c, 'lista', !m.simular && b.puedeFirma(u));
        pon(c.querySelector('.vida9'), '--v', (Math.max(0, u.vida) / u.vidaMax).toFixed(2)); pon(c.querySelector('.vida9'), 'mal', u.vida < u.vidaMax * 0.35); pon(c.querySelector('.mana9'), '--v', (u.mana / u.manaMax).toFixed(2));
        pon(c.querySelector('em'), 'text', u.ko ? String(Math.ceil(u.reaparece || 0)) : '');
      });
      if (hech) {
        const u = scene.sel;
        if (u !== deQuien) hechizosDe(u);
        if (u) [...hech.children].forEach((q, i) => {
          if (q.classList.contains('ulti9')) { pon(q.firstChild, '--v', (1 - b.resonancia.L / 100).toFixed(2)); pon(q, 'lista', b.puedeFirma(u)); pon(q, 'elegido', !!scene.apuntando?.firma); pon(q.lastChild, 'text', b.resonancia.L >= 100 ? '' : `${Math.floor(b.resonancia.L)} %`); return; }
          const h = DATA.habilidades[u.carta.habilidades[i]], cd = u.cds[i];
          pon(q.firstChild, '--v', (cd / h.cd).toFixed(2)); pon(q.lastChild, 'text', cd > 0 ? String(Math.ceil(cd)) : ''); pon(q, 'sinmana', cd <= 0 && u.mana < b.coste(u, h)); pon(q, 'elegido', scene.apuntando?.i === i);
        });
        const g = b.grupos.L;
        $$('.plan9 button').forEach((q, i) => { pon(q, 'si', g.orden === PLANES[i].id); pon(q, 'hace', !g.orden && PLANES[i].id === g.plan); });
      }
      if (!m.simular) {
        const mal = fueraDe('L') >= 2, bien = fueraDe('R') >= 2;
        if (bien && !mal) avisar('Su sello está abierto. ¡A por él!'); else if (mal && !bien) avisar('Tu sello está abierto: aguanta'); else if (b.t - avisoT > 4) avisar('');
      }
      pintarDuelo();
    },
    rotulo(que, s) { pon($(`[data-c="${que}"]`), 'text', s); },
    quitar() { raiz.remove(); },
  };
}
