// La plaza de la aldea: el menú del juego. Cada lugar es un rótulo sobre su edificio y desde aquí se
// entra a todo (sede, liga, viajeros, banners y los demás modos). Frieren da el tutorial y los avisos.
import { pintar, viva, retrato, ico, t, nombre, urlSprite, animarVivas, alMedir } from './capa.js';
import { escenario, humo, pajaros, reloj } from './escenario.js';
import { abrirSonido } from './ventana.js';
import { fondo } from '../core/fondos.js';
import { cristales } from '../core/cristales.js';
import { disponible, apertura, novedad } from '../core/descubrimiento.js';
import { candidatos } from '../core/busqueda.js';
import { bannersActivos } from '../core/gacha.js';
import { modDe, pendientes } from '../core/progreso.js';
import { mediaCon } from '../core/tarjeta.js';
import { MODOS, COLOR } from './modos.js';

const TUTO = [
  ['', 'Te doy la bienvenida a tu gremio. Es pequeño, pero todos empezamos por algún sitio. Te enseño la plaza y no te entretengo.'],
  ['Sede', 'En la Sede está tu gente. Pásate por allí para elegir a los cinco titulares y su formación.'],
  ['Viaje al norte', 'Por esa puerta se sale hacia el norte. Lo que aprendas en el Viaje, el Examen y la Torre sirve para mejorar a tu gente.'],
  ['', 'La batalla de liga te espera siempre arriba, en el botón verde. Si te pierdes, abre la Guía, y si me necesitas estoy en la esquina.'],
];
const VENTANAS = [[98, 186], [127, 186], [156, 185], [127, 133], [191, 191], [124, 245], [191, 247], [21, 192], [41, 192], [451, 142], [451, 191]].map(([x, y]) => [x, y, 15]);
const LUCES = [...VENTANAS, [4, 232, 26], [84, 232, 28], [303, 233, 24], [388, 233, 24], [505, 245, 34], [582, 245, 34], [616, 125, 24], [455, 292, 40], [610, 305, 26], [250, 92, 13]];
const SITIOS = [[66, 330], [108, 336], [143, 330], [184, 342], [226, 332]];
const CLAVE = 'gremio_plaza';
const ajustes = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const guardar = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify({ ...ajustes(), ...v })); } catch { /* sin almacenamiento */ } };

/** Lugares de la plaza: [nombre, x, y, acción o número de modo, texto, premio o estado, avisos, pestaña que lo abre] */
function lugares(e) {
  const c = e.carruajes, viajeros = e.oferta?.length || (candidatos(e).length ? c.listos : 0), m = e.encargos?.activo, ab = bannersActivos();
  return [
    ['Posada', 30, 132, 'carruaje', 'Aquí paran los viajeros que quieren entrar en tu gremio.', e.oferta ? 'Hay viajeros esperando respuesta' : viajeros ? 'Ha llegado un carruaje' : e.busqueda?.restantes === 0 ? 'Ha llegado el viajero que buscabas' : 'El próximo carruaje está en camino', viajeros + (e.busqueda?.restantes === 0 ? 1 : 0)],
    ['Sede', 127, 112, 'sede', 'El corazón del gremio: tu gente, tu colección y tus clases.'],
    ['Torre sin fin', 250, 104, 3], ['Viaje al norte', 347, 168, 1], ['Examen de magos', 451, 116, 2], ['Arena online', 543, 142, 5], ['Reto semanal', 596, 98, 4],
    ['Encargos', 304, 299, 'encargos', 'Los vecinos piden ayuda: manda a dos suplentes a hacer recados.', m ? `${m.nombre}: vuelven en ${m.restantes} ${m.restantes === 1 ? 'jornada' : 'jornadas'}` : 'Hay recados nuevos en el tablón', m ? 0 : 1, 'encargos'],
    ['Fuente de los deseos', 455, 278, 'banners', 'Lanza cristales al agua y mira quién acude. Aquí están los banners.', ab.length ? `Abierto: ${ab.map((b) => b.nombre).join(' y ')}` : 'Ahora no hay ningún banner abierto', 0],
    ['Mercado', 606, 283, 'despensa', 'Comidas y pociones que mejoran a tu equipo para siempre.', `Tienes ${e.oro.toLocaleString('es-ES')} de oro`, 0, 'despensa'],
  ].map((l) => (l[7] && !disponible(e, l[7]) ? Object.assign(l, { cerrado: apertura(e, l[7]) }) : l));
}

/** Lo que Frieren tiene que contarte hoy: [lugar al que señala, frase]. */
function avisos(e, scene) {
  const l = [], n = novedad(e);
  if (n) l.push(['', n]);
  if (e.oferta) l.push(['Posada', 'Hay viajeros en la Posada esperando una respuesta.']); else if (e.carruajes.listos && candidatos(e).length) l.push(['Posada', 'Ha llegado un carruaje a la Posada. Yo miraría quién viene.']);
  if (e.busqueda?.restantes === 0) l.push(['Posada', 'El viajero que buscabas ya está en la Posada.']);
  if (e.titulares.length < 5) l.push(['Sede', 'Faltan titulares. Sin cinco no se puede jugar la jornada.']); else if (disponible(e, 'entreno') && !e.entrenado) l.push(['Sede', 'Hoy todavía no habéis entrenado. Se hace en la Sede y sale gratis.']);
  const P = pendientes(e);
  if (P.nivel) l.push(['Sede', 'Tienes experiencia de sobra para que un titular suba de nivel. Está en Sede, Mejorar.']);
  if (P.pergaminos) l.push(['Sede', `Queda${P.pergaminos === 1 ? ' un pergamino' : `n ${P.pergaminos} pergaminos`} sin leer. Me encanta aprender hechizos.`]);
  if (P.reliquias) l.push(['Sede', 'Hay una reliquia de la Torre que no lleva nadie.']);
  if (e.regresoReciente) l.push(['Encargos', 'Los del encargo han vuelto con la recompensa.']); else if (disponible(e, 'encargos') && !e.encargos?.activo) l.push(['Encargos', 'El tablón de encargos está libre. Puedes mandar a dos suplentes.']);
  if (e.obraReciente) l.push(['Sede', 'Ha terminado una obra de la aldea.']);
  if (bannersActivos().length && cristales() >= 160) l.push(['Fuente de los deseos', `Tienes ${cristales().toLocaleString('es-ES')} cristales. En la Fuente puedes probar suerte.`]);
  if (!l.length) l.push(['', 'Todo en orden por aquí. Cuando quieras, la próxima batalla está arriba.']);
  return l;
}

export function mostrarPlaza(scene, { quieta = false } = {}) {
  const e = scene.e, h = new Date().getHours(), pref = ajustes().hora;
  const noche = pref ? pref === 'noche' : h >= 20 || h < 7;
  const L = lugares(e), A = avisos(e, scene), { g } = scene.rivalDeJornada();
  if (!quieta) fondo(scene, 'villa', { clima: noche ? 'luciernagas' : 'petalos', ancla: .8, noche: noche ? .96 : 0, luces: LUCES, capas: [humo([[170, 82], [482, 96]]), pajaros(640, 34), reloj] });
  const pin = e.titulares.map((id, i) => `<button class="muneco parado" data-a="saluda:${id}" aria-label="${t(nombre(id))}" style="--z:.8;left:${SITIOS[i][0] / 6.4}%;top:${SITIOS[i][1] / 3.6}%;z-index:${SITIOS[i][1]};background-image:url(${urlSprite(id)});animation-delay:-${i * .37}s"></button>`).join('')
    + L.map((l) => `<button class="lug ${typeof l[3] === 'number' ? 'modo' : ''} ${l.cerrado ? 'cerrado' : ''}" data-a="lugar:${l[0]}" data-l="${l[0]}" style="left:${l[1] / 6.4}%;top:${l[2] / 3.6}%"><span>${l[0]}</span>${l[6] && !l.cerrado ? `<em>${l[6]}</em>` : ''}</button>`).join('');
  const listo = e.titulares.length === 5;
  const ui = pintar(scene, `<div class="chips"><button class="chip" style="background:#ef5a66;color:#fff" data-a="ir:sede">${ico('corona', 3)}${t(e.nombre)}</button>
      <div class="liga0"><button data-a="ir:liga" style="display:flex;gap:1rem;align-items:center">${retrato(scene, g.titulares[0], 4.6, '#ef8a92')}<span><small>Liga, jornada ${Math.min(e.jornada + 1, 30)} de 30</small><b class="t">${t(g.nombre)}</b></span></button><button class="t cta" data-a="jugar" ${listo ? '' : 'disabled'}>Combatir</button></div>
      <span class="chip" style="margin-left:auto">${ico('oro', 2.8)}${e.oro.toLocaleString('es-ES')}</span><span class="chip">${ico('cristal', 2.8)}${cristales().toLocaleString('es-ES')}</span><button class="chip" data-a="portada">Menú</button></div>
    ${scene.aviso ? `<div class="abs panel toast" data-a="cerrar-toast">${t(scene.aviso)}</div>` : ''}
    <button class="abs avisa" data-a="avisos" aria-label="Avisos de Frieren">${retrato(scene, 'frieren', 8, '#7fc4f5')}<span class="aviso">${A.length}</span></button>
    <div class="abs" style="right:2.4rem;bottom:2.4rem;display:flex;gap:1.4rem"><button class="btn chico azu" data-a="ir:guia">Guía</button><button class="btn chico" data-a="sonido">Sonido</button><button class="btn chico" data-a="hora">${noche ? 'Ver de día' : 'Ver de noche'}</button></div><div id="globo"></div>`, {
    pin, quieta,
    acciones: {
      fuera: () => { ui.querySelector('#globo').innerHTML = ''; },
      ir: (tab) => scene.navegar(tab), jugar: () => scene.jugar(false), portada: () => scene.scene.start('Title'),
      escena: (n) => scene.scene.start(n), modo: (i) => scene.abrirModo(+i),
      'cerrar-toast': (_, b) => { scene.aviso = null; b.remove(); },
      lugar: (n, b) => globo(L.find((l) => l[0] === n), b), cerrar: () => { ui.querySelector('#globo').innerHTML = ''; },
      saluda: (id, b) => { b.querySelector('.bocadillo')?.remove(); b.insertAdjacentHTML('beforeend', `<span class="bocadillo"><b class="t">${t(nombre(id))}</b>${e.mods[id]?.nivel ? `Nivel ${e.mods[id].nivel} · ` : ''}Media ${mediaCon(id, e.mods[id]?.nivel, modDe(e, id).extra)}</span>`); setTimeout(() => b.querySelector('.bocadillo')?.remove(), 1800); },
      hora: () => { guardar({ hora: noche ? 'dia' : 'noche' }); mostrarPlaza(scene); },
      avisos: () => { if (ui.querySelector('.habla0')) return hablar([], 0); ui.querySelector('.avisa .aviso')?.remove(); hablar(A, 0); },
      sonido: () => abrirSonido(),
      calla: () => hablar([], 0), sigue: () => hablar(charla, paso + 1),
    },
  });
  alMedir(rotulos); document.fonts?.ready.then(rotulos);
  // El aviso se va solo; pulsándolo, antes.
  const aviso = ui.querySelector('.toast'); if (aviso) setTimeout(() => { if (aviso.isConnected) { scene.aviso = null; aviso.remove(); } }, 9000);

  let charla = [], paso = 0;
  /** Frieren entra, habla y se va. */
  function hablar(l, i) {
    const pines = [...escenario().pin.querySelectorAll('.lug')];
    pines.forEach((x) => x.classList.remove('foco')); ui.querySelector('.habla0')?.remove();
    if (i >= l.length || i < 0) return;
    const [n, frase] = l[i];
    charla = l; paso = i;
    pines.find((x) => x.dataset.l === n)?.classList.add('foco'); ui.querySelector('#globo').innerHTML = '';
    ui.insertAdjacentHTML('beforeend', `<div class="habla0">${viva('frieren', 54, 'left:-4rem;bottom:-17rem', i ? 'ya' : '')}<div class="panel"><b class="t">Frieren</b><p>${t(frase)}</p><div><small>${i + 1} de ${l.length}</small><button class="btn chico" data-a="calla">Cerrar</button><button class="btn chico ver" data-a="sigue">${i + 1 < l.length ? 'Siguiente' : 'Entendido'}</button></div></div></div>`);
    animarVivas();
  }
  function globo(l, b) {
    const [n, , , a, frase, estado] = l, M = typeof a === 'number' && MODOS[a], r = b.getBoundingClientRect(), u = parseFloat(getComputedStyle(document.documentElement).fontSize), W = innerWidth, H = innerHeight;
    const an = 36 * u, x = Math.max(2 * u, Math.min(W - an - 2 * u, r.left + r.width / 2 - an / 2));
    const boton2 = (nom, i, acc, id) => { const si = !id || disponible(e, id); return `<button class="btn chico" data-a="${acc}" ${si ? '' : 'disabled'}>${ico(i, 3)}${si ? nom : `Jornada ${apertura(e, id)}`}</button>`; };
    const cuerpo = l.cerrado ? `<p class="premio">${ico('temporada', 2.8)}<b>Se abre en la jornada ${l.cerrado}</b></p>`
      : a === 'sede' ? `<div class="cuatro">${boton2('Jornada', 'sede', 'ir:sede')}${boton2('Equipo', 'alineacion', 'ir:alineacion')}${boton2('Colección', 'coleccion', 'ir:coleccion', 'coleccion')}${boton2('Mejorar', 'entreno', 'ir:progreso')}${boton2('Edificios', 'plaza', 'ir:aldea')}${boton2('Liga', 'liga', 'ir:liga')}${boton2('Aula', 'grimorio', 'escena:Aula')}${boton2('Vínculos', 'corazon', 'ir:vinculos', 'vinculos')}</div>`
        : `<p class="premio">${ico(M ? M.ico : 'corona', 2.8)}<b>${t(M ? M.p : estado)}</b></p><button class="btn ver" data-a="${M ? `modo:${a}` : `ir:${a}`}">Entrar</button>`;
    const caja = ui.querySelector('#globo');
    caja.innerHTML = `<div class="abs panel globo" style="left:${x}px;top:0;${M ? `--c:${COLOR[a][0]};--d:${COLOR[a][1]}` : ''}">${M ? `<span class="foto px" style="background-image:url(assets/fondos/${M.f}.png)"></span>` : ''}<button class="abs cerrar" data-a="cerrar" aria-label="Cerrar">×</button><b class="t" style="font-size:3rem;display:block">${n}</b><p>${t(M ? M.d : frase)}</p>${cuerpo}</div>`;
    const p = caja.firstChild, al = p.offsetHeight; let y = r.bottom + 1.6 * u;
    if (y + al > H - u) y = r.top - al - u;
    p.style.top = `${Math.max(8 * u, Math.min(H - al - 2 * u, y))}px`;
  }
  if (!ajustes().tuto && !consejosApagados()) { guardar({ tuto: 1 }); hablar(TUTO, 0); }
}
const consejosApagados = () => { try { return !!JSON.parse(localStorage.getItem('gremio_consejos'))?._apagados; } catch { return false; } };

/** Los rótulos nunca se salen de la pantalla ni se meten debajo de la barra de arriba. */
function rotulos() {
  // Con offset* y no con getBoundingClientRect: la animación de entrada cambia la escala.
  const u = parseFloat(getComputedStyle(document.documentElement).fontSize), pin = escenario().pin, P = pin.getBoundingClientRect();
  pin.querySelectorAll('.lug').forEach((e) => {
    e.style.margin = 0;
    const l = P.left + e.offsetLeft - e.offsetWidth / 2, x = Math.max(0, u - l) || Math.min(0, innerWidth - u - l - e.offsetWidth), y = Math.max(0, 8.6 * u - (P.top + e.offsetTop - e.offsetHeight));
    e.style.margin = `${y}px 0 0 ${x}px`;
  });
}
