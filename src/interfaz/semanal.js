// Reto semanal: nueve préstamos, una regla y cinco rivales iguales para todo el mundo.
import { ico, t, cromo, urlSprite, conVentana } from './capa.js';
import { pintarModo } from './marco.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { equipoPorRol, configurar, extraEcos, iniciarSemanal, semanaActual } from '../core/semanal.js';
import { abrirFicha } from '../core/ficha.js';

export function mostrarSemanal(scene, { quieta = false } = {}) {
  const d = scene.d, m = scene.marca, R = d.regla, S = DATA.semanal, ecos = extraEcos(d), re = () => mostrarSemanal(scene, { quieta: true });
  const fecha = new Date(d.cambio).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const roles = DATA.formaciones[scene.formacion].map((s) => s.rol);
  let malas = 0;
  for (const id of scene.equipo) { const p = roles.indexOf(DATA.personajes[id].rol); if (p < 0) malas++; else roles.splice(p, 1); }
  const premio = (n, v, hecho) => `<div class="${hecho ? 'si' : ''}">${ico('cristal', 3)}<span><b class="t">${v}</b><small>${t(n)}</small></span><em>${hecho ? 'Hecho' : 'Sin cobrar'}</em></div>`;
  pintarModo(scene, 'Reto semanal', [`Hasta el ${fecha}`, m.rondas && `Mejor victoria: ${m.rondas} rondas`], `
    <div class="panel regla3"><small>Regla de esta semana</small><b class="t">${t(R.nombre)}</b><p>${t(R.descripcion)} Vale para los dos equipos.</p>
      ${premio('La primera victoria', `${S.primera} cristales`, m.ganado)}${premio(R.reto, `${S.extra} cristales`, m.reto)}
      <p class="sub">Puedes intentarlo las veces que quieras. Llevas ${m.intentos || 0}.</p></div>
    <div class="panel presta3"><div class="cabp3"><b class="t">Préstamos</b><small>Elige cinco de los nueve</small><strong class="t">${scene.equipo.length}/5</strong></div>
      <div class="nueve3">${d.oferta.map((id) => `<span class="${scene.equipo.includes(id) ? 'elegido' : ''}">${cromo(scene, id, mediaCon(id, 0, R.extra || {}), 9.2, `data-a="quien:${id}"`)}<button class="lupa3 t" data-a="ficha:${id}" aria-label="Ver ficha">?</button></span>`).join('')}</div>
      <div class="formas3">${Object.keys(DATA.formaciones).map((f) => `<button class="btn chico ${f === scene.formacion ? 'oro' : ''}" data-a="forma:${f}">${f}</button>`).join('')}<button class="btn chico azu" data-a="ajustar">Ajustar por rol</button></div></div>
    <div class="derecha0"><div class="guarda3 eco3 px" style="background-image:url(${urlSprite(d.titulares[0])})"></div><div class="panel prox0"><small>Tus rivales, en ${d.formacion}</small><b class="t">Los ecos</b><div class="caras3 ecos3">${d.titulares.map((id) => cromo(scene, id, mediaCon(id, 0, ecos), 5.4, `data-a="eco:${id}"`)).join('')}</div>
      <p class="sub">Tienen +${S.refuerzo.poder} de poder y +${S.refuerzo.vida} de vida.</p><small class="${malas || scene.aviso0 ? 'mal' : 'bien'}">${scene.aviso0 || (malas ? `Hay ${malas} fuera de su puesto.` : 'Todos en su puesto.')}</small><button class="btn ver" data-a="jugar" ${scene.equipo.length === 5 ? '' : 'disabled'}>Jugar desafío</button></div></div>`, {
    quieta, clase: 'semanal',
    acciones: {
      quien: (id) => { const e = scene.equipo, i = e.indexOf(id); scene.aviso0 = ''; if (i >= 0) e.splice(i, 1); else if (e.length < 5) e.push(id); else scene.aviso0 = 'Quita a alguien antes de añadir a otro.'; re(); },
      ficha: (id) => conVentana(() => abrirFicha(scene, id, { mods: { extra: R.extra } })), eco: (id) => conVentana(() => abrirFicha(scene, id, { mods: { extra: ecos } })),
      forma: (f) => { scene.formacion = f; re(); }, ajustar: () => { scene.equipo = equipoPorRol(d.oferta, scene.formacion); scene.aviso0 = ''; re(); },
      jugar: () => {
        if (semanaActual() !== d.semana) return scene.scene.restart();
        const cfg = !scene.jugando && configurar(d, scene.equipo, scene.formacion);
        if (!cfg) return;
        scene.jugando = true; scene.scene.start('TurnBattle', iniciarSemanal(cfg));
      },
    },
  });
}
