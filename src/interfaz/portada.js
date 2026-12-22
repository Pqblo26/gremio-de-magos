// Portada: solo «Historia: Tu gremio». Los demás modos están dentro de la aldea.
import { pintar, viva, retrato, t, conVentana } from './capa.js';
import { pajaros, mariposas } from './escenario.js';
import { fondo } from '../core/fondos.js';
import { sfx } from '../core/sonido.js';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { abrirOpcionesSonido } from '../core/opcionesSonido.js';

const leer = () => { try { const e = JSON.parse(localStorage.getItem('gremio_historia')); return e?.nombre ? e : null; } catch { return null; } };

export function mostrarPortada(scene, { espera = false } = {}) {
  const e = leer();
  fondo(scene, 'pradera', { clima: 'petalos', ancla: 1, capas: [pajaros(640, 60), mariposas(5)] });
  const caras = e && !usaCartasRetiradas(e) ? e.titulares.filter((id) => DATA.personajes[id]).map((id) => `<span style="box-shadow:0 0 0 .25rem var(--ink);line-height:0">${retrato(scene, id, 4.8, '#7fc4f5')}</span>`).join('') : '';
  const historia = e
    ? `<span class="lomo1"><small>Historia: Tu gremio</small><b class="t" style="font-size:3.3rem;display:block;margin:.3rem 0 1.1rem">${t(e.nombre)}</b><span style="display:flex;gap:1.1rem;min-height:4.8rem">${caras}</span></span><span class="lomo2 t"><b>Continuar</b><i>Temporada ${e.temporada}<br>Jornada ${Math.min(e.jornada + 1, 30)}</i></span>`
    : '<span class="lomo1"><small>Historia: Tu gremio</small><b class="t" style="font-size:3.3rem;display:block;margin:.3rem 0 .8rem">Funda tu gremio</b><span>Reconstruye la aldea, reúne aventureros y gana la liga.</span></span><span class="lomo2 t"><b>Empezar</b></span>';
  const ui = pintar(scene, `<div class="grupo">${viva('frieren', 74, 'left:9rem;bottom:-7rem;--d:-1s', 'atras')}${viva('stark', 57, 'right:-7rem;bottom:-13rem;--d:-2s')}${viva('fern', 63, 'left:-10rem;bottom:-19rem;--d:-3s')}</div>
    <div class="flores abs" style="background-image:url(assets/fondos/flores.png)"></div>
    <div class="abs tit logo" style="left:5rem;top:4.4rem">Gremio<br><span>de magos</span></div>
    <div class="abs tit pulsa" style="font-size:4rem">Pulsa para empezar</div>
    <button class="abs lomo" style="left:5.4rem;top:33.6rem;width:48rem" data-a="historia">${historia}</button>
    <div class="abs" style="left:5.4rem;top:53rem;display:flex;gap:1.8rem">${e ? '<button class="btn chico" data-a="nuevo">Nuevo gremio</button>' : ''}<button class="btn chico" data-a="ajustes">Ajustes</button></div>
    <small class="abs pie" style="color:#fff">Juego de fans sin ánimo de lucro · 0.8</small>`, {
    acciones: {
      historia: () => scene.scene.start('Historia'),
      ajustes: () => conVentana(() => abrirOpcionesSonido(scene)),
      nuevo: () => ui.insertAdjacentHTML('beforeend', `<div class="nuevo"><div class="panel"><b class="t" style="font-size:3.2rem">¿Empezar otro gremio?</b><p>Solo hay sitio para uno: al fundar el nuevo se borrará ${t(e.nombre)}. Hasta ese momento puedes volver atrás.</p><div class="fila"><button class="btn chico" data-a="cancelar">Cancelar</button><button class="btn chico oro" data-a="fundar">Seguir adelante</button></div></div></div>`),
      cancelar: () => ui.querySelector('.nuevo')?.remove(),
      fundar: () => scene.scene.start('Historia', { nuevo: true }),
    },
  });
  if (!espera) return;
  // Los navegadores no dejan sonar la música hasta que se pulsa algo: el primer clic abre el menú
  ui.classList.add('espera');
  const seguir = () => { removeEventListener('pointerup', seguir); removeEventListener('keydown', seguir); if (ui.classList.contains('espera')) { sfx('ok'); ui.classList.remove('espera'); } };
  addEventListener('pointerup', seguir); addEventListener('keydown', seguir);
  scene.events.once('shutdown', () => { removeEventListener('pointerup', seguir); removeEventListener('keydown', seguir); });
}
