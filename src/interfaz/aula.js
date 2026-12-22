// Aula de combate: seis ejercicios de un solo turno para aprender las reglas.
import { ico, t, viva, urlSprite, barrah } from './capa.js';
import { pintarModo } from './marco.js';
import { DATA } from '../core/data.js';
import { ROL } from '../core/tarjeta.js';
import { texturaSello } from '../core/sprites.js';

export function mostrarAula(scene, { quieta = false } = {}) {
  const { l, actor, opciones, aliados, resuelto } = scene.practica, L = DATA.aula.lecciones, n = L.filter((x) => scene.hechas[x.id]).length, E = DATA.escuelas.escuelas, res = scene.res;
  const blanco = (o, i) => {
    const max = o.max || o.vidaMax, estado = o.sello ? 'Cristal' : o.oculto ? 'Oculto' : l.provoca === o.id ? 'Provocador' : ROL[o.rol];
    return `<button class="panel ${o.oculto ? 'oculto' : ''} ${o.vida / max < .3 ? 'malo' : ''}" data-a="apunta:${i}" ${resuelto ? 'disabled' : ''}><small>${estado}</small><span class="px" style="background-image:url(${o.sello ? scene.textures.getBase64(texturaSello(scene, 'R')) : urlSprite(o.id)});${aliados || o.sello ? '' : 'scale:-1 1'}"></span><b class="t">${o.sello ? 'Sello' : t(o.carta.nombre)}</b><i>${o.sello ? 'Sello rival' : E[o.carta.escuela].nombre}</i>${barrah(o.vida / max * 100)}<small>${Math.round(o.vida)} de ${max}</small></button>`;
  };
  pintarModo(scene, 'Aula de combate', [`${n} de ${L.length} superados`], `<div class="filtros0 temas3">${L.map((x, i) => `<button class="btn chico ${i === scene.indice ? 'oro' : ''}" data-a="abrir:${i}">${scene.hechas[x.id] ? ico('corona', 2.4) : ''}${t(x.nombre)}</button>`).join('')}</div>
    <div class="alumno3">${viva(actor.id, 48, 'left:50%;translate:-50% 0;bottom:0')}<div class="panel"><b class="t">${t(actor.carta.nombre)}</b><small>${E[actor.carta.escuela].nombre} · ${aliados ? 'Curación' : 'Ataque básico'}</small></div></div>
    <div class="pizarra3"><div class="panel"><b class="t">${t(l.objetivo)}</b><p>${aliados ? 'Elige a quién curas.' : 'Elige a quién atacas.'}</p></div><div class="blancos3">${opciones.map(blanco).join('')}</div>
      <div class="panel dice3 ${res ? (res.exito ? 'bien' : 'mal3') : ''}"><p>${res ? `<b>${res.exito ? '¡Conseguido!' : 'Todavía no.'}</b> ${t(res.texto)}${/[.!]$/.test(res.texto) ? '' : '.'} ` : ''}${scene.pista ? t(l.pista) : res ? '' : 'Tienes un solo turno. Si dudas, pide una pista.'}</p>
      <button class="btn chico" data-a="pista">Pista</button><button class="btn chico" data-a="repetir">Reintentar</button>${n === L.length ? '<button class="btn chico azu" data-a="duelo">Batalla rápida</button>' : `<button class="btn chico ver" data-a="sigue" ${scene.hechas[l.id] ? '' : 'disabled'}>Siguiente ejercicio</button>`}</div></div>`, {
    quieta, clase: 'aula',
    acciones: {
      abrir: (i) => scene.abrir(+i), apunta: (i) => scene.apuntar(+i), pista: () => { scene.pista = true; mostrarAula(scene, { quieta: true }); }, repetir: () => scene.abrir(scene.indice), duelo: () => scene.scene.start('Menu'),
      sigue: () => scene.abrir(L.map((_, i) => (scene.indice + 1 + i) % L.length).find((i) => !scene.hechas[L[i].id])),
    },
  });
}
