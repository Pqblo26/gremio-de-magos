// Tablón de encargos: tres paisajes, uno por recado. Se colocan dos suplentes dentro del elegido y salen de viaje.
import { ico, t, nombre, viva } from './capa.js';
import { fila, lamina, persona, pasear } from './magia.js';
import { pintarSeccion } from './marco.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { mediaCon, ROL } from '../core/tarjeta.js';
import { modDe } from '../core/progreso.js';
import { ofertas, premio, enviar } from '../core/encargos.js';
import { abrirFicha } from './ventana.js';
import { sfx } from '../core/sonido.js';

const SITIO = { murallas: 'puerta', plaza: 'villa', posada: 'posada', biblioteca: 'biblioteca', entreno: 'patio', iglesia: 'santuario' };

const pago = (p) => [p.oro && `${ico('oro', 2.4)}${p.oro}`, p.habitantes && `${ico('habitantes', 2.4)}${p.habitantes}`].filter(Boolean).join('');
const tiempo = (n) => (n === 1 ? '1 jornada' : `${n} jornadas`);

export function mostrarEncargos(scene, guardar, { quieta = false } = {}) {
  const e = scene.e, activo = e.encargos?.activo, med = (q) => { const m = modDe(e, q); return mediaCon(q, m.nivel, m.extra); };
  if (!quieta) fondo(scene, 'posada');
  const re = () => mostrarEncargos(scene, guardar, { quieta: true }), chips = [`${e.encargos?.completados || 0} completados`], ficha = (q) => abrirFicha(scene, q, { mods: modDe(e, q), tiene: true });
  if (activo) {
    const hechas = activo.duracion - activo.restantes;
    return pintarSeccion(scene, 'Encargos', chips, `<div class="viajan0">${activo.grupo.map((q) => `<div>${viva(q, 42, 'left:50%;translate:-50% 0;bottom:0')}</div>`).join('')}</div>
      <div class="panel camino0"><b class="t">${t(activo.nombre)}</b><p>${activo.grupo.map((q) => t(nombre(q))).join(' y ')} vuelven en ${tiempo(activo.restantes)}. Hasta entonces no pueden combatir.</p><div class="tramos0">${Array.from({ length: activo.duracion }, (_, i) => `<i class="${i < hechas ? 'si' : ''}"></i>`).join('')}</div><p class="paga0">Traerán ${pago(activo)}</p></div>`, { quieta, clase: 'encargos', acciones: { ficha } });
  }
  const lista = ofertas(e), m = lista.find((x) => x.id === scene.contrato) || lista[0], grupo = (scene.expedicion ??= []), p = premio(e, m, grupo), edificio = DATA.aldea.edificios.find((b) => b.id === m.edificio).nombre;
  const libres = e.plantel.filter((q) => q !== e.mentor && !e.titulares.includes(q)).sort((a, b) => (DATA.personajes[b].rol === m.rol) - (DATA.personajes[a].rol === m.rol) || med(b) - med(a));
  const extra = (si, i, n, v) => `<span class="${si ? 'si' : ''}">${ico(i, 2.8)}${t(n)} <b>+${v} %</b></span>`;
  const abierta = (o) => `<div class="pareja12">${[0, 1].map((i) => (grupo[i] ? persona(grupo[i], { x: 28 + i * 44, y: 96, s: 21, a: `quien:${grupo[i]}`, gira: !!i, sub: t(nombre(grupo[i])) }) : `<span class="hueco12b" style="left:${28 + i * 44}%"></span>`)).join('')}</div><div class="bonos12">${extra(p.rol, { vanguardia: 'espadas', media: 'baston', retaguardia: 'corazon' }[o.rol], ROL[o.rol], 20)}${extra(p.vinculo, 'grimorio', p.vinculo || 'Que se conozcan', 15)}${extra(p.edificio, o.edificio, edificio, p.edificio)}</div>`;
  pintarSeccion(scene, 'Encargos', chips, `<div class="abs laminas12">${lista.map((o) => { const si = o === m; return lamina(SITIO[o.edificio], `${si ? abierta(o) : ''}<b class="t">${t(o.nombre)}</b><small>${t(o.descripcion)}</small><span class="paga12">${pago(si ? p : o)}<em>${ico('temporada', 2.4)}${tiempo(o.duracion)}</em></span>${si ? `<button class="btn ver" data-a="enviar" ${grupo.length === 2 ? '' : 'disabled'}>Enviar suplentes</button>` : ''}`, { a: `elegir:${o.id}`, si }); }).join('')}</div>
    ${fila(libres, 'quien', med, { si: grupo, vacio: 'No hay suplentes libres.' })}`, {
    quieta, clase: 'encargos12', libre: true, vela: 'poca12',
    acciones: {
      ficha, elegir: (k) => { scene.contrato = k; re(); },
      quien: (q) => {
        scene.aviso = null;
        if (grupo.includes(q)) grupo.splice(grupo.indexOf(q), 1);
        else if (grupo.some((x) => DATA.personajes[x].base === DATA.personajes[q].base)) scene.aviso = 'Las variantes cuentan como la misma persona.';
        else if (grupo.length < 2) grupo.push(q); else grupo[1] = q;
        const x = document.querySelector('.cinta0')?.scrollLeft; pasear(re); const c = document.querySelector('.cinta0'); if (c) c.scrollLeft = x || 0;
      },
      enviar: () => { if (!enviar(e, m.id, grupo)) return; scene.expedicion = []; scene.aviso = null; guardar(e); sfx('construir'); mostrarEncargos(scene, guardar, { quieta: true }); },
    },
  });
}
