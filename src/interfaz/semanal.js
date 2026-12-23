// Reto semanal: nueve préstamos, una regla y cinco rivales iguales para todo el mundo.
import { ico, t } from './capa.js';
import { efectos8 } from './estampa.js';
import { fila, pasear } from './magia.js';
import { hueste, careo, bando, formas } from './careo.js';
import { fondo } from '../core/fondos.js';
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
  const media = (ids, x) => Math.round(ids.reduce((n, id) => n + mediaCon(id, 0, x), 0) / Math.max(1, ids.length));
  const premio = (n, v, hecho) => `<span class="${hecho ? 'si' : ''}">${ico('cristal', 4.4)}<b class="t">${v}</b><small>${hecho ? '¡Conseguido!' : t(n)}</small></span>`;
  if (!quieta) fondo(scene, 'campo_semanal', { ancla: 1 });
  const aviso = scene.aviso0 || (malas ? `Hay ${malas} fuera de su puesto` : '');
  pintarModo(scene, 'Reto semanal', [`Hasta el ${fecha}`, m.rondas && `Mejor victoria: ${m.rondas} rondas`, m.intentos && `Intentos: ${m.intentos}`], `${careo(hueste(scene.equipo, scene.formacion, { a: 'quien:' }), hueste(d.titulares, d.formacion, { der: true, a: 'eco:' }), { cl: 'corto13' })}
    ${bando('Tu grupo', aviso ? `<em class="mal13">${aviso}</em>` : `${scene.equipo.length} de 5 elegidos`, media(scene.equipo, R.extra || {}))}${bando('Los ecos', `Formación ${d.formacion}`, media(d.titulares, ecos), { der: true })}
    <div class="abs regla13"><b class="t">${t(R.nombre)}</b><span class="efs8">${efectos8(R.extra, R.bonus)}</span><small>para los dos</small></div>
    ${formas(scene.formacion, '<button class="btn chico azu" data-a="ajustar">Ajustar por rol</button>')}
    ${fila(d.oferta, 'quien', (id) => mediaCon(id, 0, R.extra || {}), { si: scene.equipo })}
    <div class="abs premios13">${premio('Primera victoria', S.primera, m.ganado)}${premio(R.reto, S.extra, m.reto)}</div>
    <button class="abs btn ver jugar13" data-a="jugar" ${scene.equipo.length === 5 ? '' : 'disabled'}>Jugar desafío</button>`, {
    quieta, clase: 'semanal13', libre: true,
    acciones: {
      quien: (id) => { const e = scene.equipo, i = e.indexOf(id); scene.aviso0 = ''; if (i >= 0) e.splice(i, 1); else if (e.length < 5) e.push(id); else scene.aviso0 = 'Quita a alguien antes de añadir a otro.'; pasear(re); },
      ficha: (id) => abrirFicha(scene, id, { mods: { extra: R.extra } }), eco: (id) => abrirFicha(scene, id, { mods: { extra: ecos } }),
      forma: (f) => { scene.formacion = f; pasear(re); }, ajustar: () => { scene.equipo = equipoPorRol(d.oferta, scene.formacion); scene.aviso0 = ''; pasear(re); },
      jugar: () => {
        if (semanaActual() !== d.semana) return scene.scene.restart();
        const cfg = !scene.jugando && configurar(d, scene.equipo, scene.formacion);
        if (!cfg) return;
        scene.jugando = true; scene.scene.start('TurnBattle', iniciarSemanal(cfg));
      },
    },
  });
}
