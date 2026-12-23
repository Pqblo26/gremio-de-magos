// Reto semanal: nueve préstamos, una regla y cinco rivales iguales para todo el mundo.
import { ico, t, cromo } from './capa.js';
import { tablero, enPuestos, efectos8, miniFormacion } from './estampa.js';
import { pintarModo } from './marco.js';
import { DATA } from '../core/data.js';
import { mediaCon } from '../core/tarjeta.js';
import { equipoPorRol, configurar, extraEcos, iniciarSemanal, semanaActual } from '../core/semanal.js';
import { abrirFicha } from './ventana.js';

export function mostrarSemanal(scene, { quieta = false } = {}) {
  const d = scene.d, m = scene.marca, R = d.regla, S = DATA.semanal, ecos = extraEcos(d), re = () => mostrarSemanal(scene, { quieta: true });
  const fecha = new Date(d.cambio).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const roles = DATA.formaciones[scene.formacion].map((s) => s.rol);
  let malas = 0;
  for (const id of scene.equipo) { const p = roles.indexOf(DATA.personajes[id].rol); if (p < 0) malas++; else roles.splice(p, 1); }
  const premio = (n, v, hecho) => `<div class="panel cofre11 ${hecho ? 'si' : ''}">${ico('cristal', 6)}<b class="t">${v}</b><small>${hecho ? '¡Conseguido!' : t(n)}</small></div>`;
  const mios = enPuestos(scene.equipo, scene.formacion, (id) => ({ media: mediaCon(id, 0, R.extra || {}), a: `ficha:${id}` })), suyos = enPuestos(d.titulares, d.formacion, (id) => ({ media: mediaCon(id, 0, ecos), a: `eco:${id}` }));
  pintarModo(scene, 'Reto semanal', [`Hasta el ${fecha}`, m.rondas && `Mejor victoria: ${m.rondas} rondas`, m.intentos && `Intentos: ${m.intentos}`], `
    <div class="mapa8 plaza11">${tablero('bt_semanal', mios, suyos, scene.formacion, d.formacion, [], true)}<b class="tit vs11">VS</b>
      <div class="regla11"><b class="t">${t(R.nombre)}</b><span class="efs8">${efectos8(R.extra, R.bonus)}<small>para los dos</small></span></div>${scene.aviso0 || malas ? `<p class="cartel8 mal">${scene.aviso0 || `Hay ${malas} fuera de su puesto`}</p>` : ''}</div>
    <div class="premios11">${premio('La primera victoria', S.primera, m.ganado)}${premio(R.reto, S.extra, m.reto)}<button class="btn ver" data-a="jugar" ${scene.equipo.length === 5 ? '' : 'disabled'}>Jugar desafío</button></div>
    <div class="panel presta11"><span><b class="t">Elige cinco</b><strong class="t">${scene.equipo.length}/5</strong></span>
      <div class="nueve11">${d.oferta.map((id) => `<span class="${scene.equipo.includes(id) ? 'elegido' : ''}">${cromo(scene, id, mediaCon(id, 0, R.extra || {}), 8.2, `data-a="quien:${id}"`)}</span>`).join('')}</div>
      <div class="formas11">${Object.keys(DATA.formaciones).map((f) => `<button class="${f === scene.formacion ? 'si' : ''}" data-a="forma:${f}" title="Formación ${f}">${miniFormacion(f)}</button>`).join('')}<button class="btn chico azu" data-a="ajustar">Ajustar por rol</button></div></div>`, {
    quieta, clase: 'semanal11',
    acciones: {
      quien: (id) => { const e = scene.equipo, i = e.indexOf(id); scene.aviso0 = ''; if (i >= 0) e.splice(i, 1); else if (e.length < 5) e.push(id); else scene.aviso0 = 'Quita a alguien antes de añadir a otro.'; re(); },
      ficha: (id) => abrirFicha(scene, id, { mods: { extra: R.extra } }), eco: (id) => abrirFicha(scene, id, { mods: { extra: ecos } }),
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
