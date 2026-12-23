// Tablón de encargos: tres recados por jornada. Se manda a dos suplentes y vuelven con la recompensa.
import { ico, t, nombre, cromo, viva } from './capa.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { modDe } from '../core/progreso.js';
import { ofertas, premio, enviar } from '../core/encargos.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';
import { estampa, muneco } from './estampa.js';

const SITIO = { murallas: 'puerta', plaza: 'villa', posada: 'posada', biblioteca: 'biblioteca', entreno: 'patio', iglesia: 'santuario' };

const pago = (p) => [p.oro && `${ico('oro', 2.4)}${p.oro}`, p.habitantes && `${ico('habitantes', 2.4)}${p.habitantes}`].filter(Boolean).join('');
const tiempo = (n) => (n === 1 ? '1 jornada' : `${n} jornadas`);

export function mostrarEncargos(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, activo = e.encargos?.activo, ultimo = e.encargos?.ultimo, med = (q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
  if (!quieta) fondo(scene, 'posada');
  const re = () => mostrarEncargos(scene, guardar, { quieta: true }), chips = [`${e.encargos?.completados || 0} completados`], ficha = (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true });
  if (activo) {
    const hechas = activo.duracion - activo.restantes;
    return pintarSeccion(scene, 'Encargos', chips, `<div class="viajan0">${activo.grupo.map((q) => `<div>${viva(q, 42, 'left:50%;translate:-50% 0;bottom:0')}</div>`).join('')}</div>
      <div class="panel camino0"><b class="t">${t(activo.nombre)}</b><p>${activo.grupo.map((q) => t(nombre(q))).join(' y ')} vuelven en ${tiempo(activo.restantes)}. Hasta entonces no pueden combatir.</p><div class="tramos0">${Array.from({ length: activo.duracion }, (_, i) => `<i class="${i < hechas ? 'si' : ''}"></i>`).join('')}</div><p class="paga0">Traerán ${pago(activo)}</p></div>`, { quieta, clase: 'encargos', acciones: { ficha } });
  }
  const lista = ofertas(e), m = lista.find((x) => x.id === scene.contrato) || lista[0], grupo = (scene.expedicion ??= []), p = premio(e, m, grupo), edificio = DATA.aldea.edificios.find((b) => b.id === m.edificio).nombre;
  const libres = e.plantel.filter((q) => q !== e.mentor && !e.titulares.includes(q)).sort((a, b) => (DATA.personajes[b].rol === m.rol) - (DATA.personajes[a].rol === m.rol) || med(b) - med(a));
  const extra = (si, n, v) => `<span class="${si ? 'si' : ''}">${t(n)} <b>+${v} %</b></span>`;
  pintarSeccion(scene, 'Encargos', chips, `<div class="recados0">${lista.map((o) => `<button class="panel ${o === m ? 'si' : ''}" data-a="elegir:${o.id}">${estampa(SITIO[o.edificio], '<i></i>', { y: 60 })}<b class="t">${t(o.nombre)}</b><p>${t(o.descripcion)}</p><span class="paga0">${pago(o)}<small>${tiempo(o.duracion)}</small></span></button>`).join('')}</div>
    <div class="panel grupo0">${estampa(SITIO[m.edificio], [0, 1].map((i) => (grupo[i] ? muneco(grupo[i], 30 + i * 40, { alto: 15, pie: 6, gira: !!i, a: `quien:${grupo[i]}` }) : `<span class="falta8 t" style="left:${30 + i * 40}%">?</span>`)).join(''), { y: 85 })}
      <div class="extras0"><b class="t">${t(m.nombre)}</b>${extra(p.rol, `Alguien de ${ROL[m.rol].toLowerCase()}`, 20)}${extra(p.vinculo, p.vinculo || 'Dos que se conozcan', 15)}${extra(p.edificio, edificio, p.edificio)}</div>
      <div class="manda0"><small>Al volver</small><span class="paga0">${pago(p)}</span><button class="btn ver" data-a="enviar" ${grupo.length === 2 ? '' : 'disabled'}>Enviar suplentes</button></div></div>
    <div class="panel gente1"><b class="t">Suplentes</b> <small>Elige a dos personas distintas. ${ultimo ? `Último regreso: ${t(ultimo.nombre)}.` : 'Los encargos cambian cada jornada.'}</small><div class="cinta0">${libres.map((q) => `<span class="${grupo.includes(q) ? 'elegido' : ''}">${cromo(scene, q, med(q), 8.6, `data-a="quien:${q}"`)}</span>`).join('') || '<p>No hay suplentes libres.</p>'}</div></div>`, {
    quieta, clase: 'encargos progreso',
    acciones: {
      ficha, elegir: (k) => { scene.contrato = k; re(); },
      quien: (q) => {
        scene.aviso = null;
        if (grupo.includes(q)) grupo.splice(grupo.indexOf(q), 1);
        else if (grupo.some((x) => DATA.personajes[x].base === DATA.personajes[q].base)) scene.aviso = 'Las variantes cuentan como la misma persona.';
        else if (grupo.length < 2) grupo.push(q); else grupo[1] = q;
        const x = document.querySelector('.cinta0')?.scrollLeft; re(); const c = document.querySelector('.cinta0'); if (c) c.scrollLeft = x || 0;
      },
      enviar: () => { if (!enviar(e, m.id, grupo)) return; scene.expedicion = []; scene.aviso = null; guardar(e); sfx('construir'); mostrarEncargos(scene, guardar, { quieta: true }); },
    },
  });
}
