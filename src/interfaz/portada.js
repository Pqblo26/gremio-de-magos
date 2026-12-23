// Portada: solo «Historia: Tu gremio». Los demás modos están dentro de la aldea.
import { pintar, viva, t, urlSprite } from './capa.js';
import { pajaros, mariposas } from './escenario.js';
import { fondo } from '../core/fondos.js';
import { sfx } from '../core/sonido.js';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { abrirSonido } from './ventana.js';

const leer = () => { try { const e = JSON.parse(localStorage.getItem('gremio_historia')); return e?.nombre ? e : null; } catch { return null; } };

export function mostrarPortada(scene, { espera = false } = {}) {
  const e = leer();
  fondo(scene, 'pradera', { clima: 'petalos', ancla: 1, capas: [pajaros(640, 60), mariposas(5)] });
  const caras = e && !usaCartasRetiradas(e) ? e.titulares.filter((id) => DATA.personajes[id]).map((id, i) => `<i class="px" style="background-image:url(${urlSprite(id)});--d:-${i * .37}s"></i>`).join('') : '';
  const historia = `<small>Historia: Tu gremio</small>${e ? `<b class="t">${t(e.nombre)}</b>${caras ? `<span class="cinco13">${caras}</span>` : ''}` : '<b class="t">Funda tu gremio</b>'}<span class="btn ver">${e ? 'Continuar' : 'Empezar'}</span>${e ? `<em>Temporada ${e.temporada} · jornada ${Math.min(e.jornada + 1, 30)}</em>` : ''}`;
  const ui = pintar(scene, `<div class="abs vela12 portada13"></div><div class="grupo">${viva('frieren', 74, 'left:9rem;bottom:-7rem;--d:-1s', 'atras')}${viva('stark', 57, 'right:-7rem;bottom:-13rem;--d:-2s')}${viva('fern', 63, 'left:-10rem;bottom:-19rem;--d:-3s')}</div>
    <div class="flores abs" style="background-image:url(assets/fondos/flores.png)"></div>
    <div class="abs tit logo" style="left:5rem;top:4.4rem">Gremio<br><span>de magos</span></div>
    <div class="abs tit pulsa" style="font-size:4rem">Pulsa para empezar</div>
    <button class="abs entra13" data-a="historia">${historia}</button>
    <div class="abs" style="left:5rem;bottom:2.6rem;display:flex;gap:1.8rem">${e ? '<button class="btn chico" data-a="nuevo">Nuevo gremio</button>' : ''}<button class="btn chico" data-a="ajustes">Ajustes</button></div>
    <small class="abs pie" style="color:#fff">Juego de fans sin ánimo de lucro · 0.8</small>`, {
    acciones: {
      historia: () => scene.scene.start('Historia'),
      ajustes: () => abrirSonido(),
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
