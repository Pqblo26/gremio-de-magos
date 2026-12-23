// La guía: todo lo que hay que saber del juego contado por Frieren, un tema en cada pestaña.
// También los consejos de la primera visita para las pantallas de esta capa.
import { pintar, viva, ico, t, bocadillo } from './capa.js';
import { ventana } from './ventana.js';
import { fondo } from '../core/fondos.js';
import { DATA } from '../core/data.js';
import { GACHA } from '../core/gacha.js';
import { CONSEJOS, tocaConsejo, apagarConsejos } from '../core/consejos.js';

const P = DATA.progreso, X = P.exp, esc = DATA.escuelas.escuelas;
const chapa = (k) => `<span class="esc0" style="background:${esc[k].color}">${esc[k].nombre}</span>`;
const lista = (l) => `<div class="pasos0">${l.map(([i, a, b]) => `<div>${ico(i, 3.6)}<span><b class="t">${a}</b>${b}</span></div>`).join('')}</div>`;

// [título, icono, frase de Frieren, contenido]
const TEMAS = [
  ['Por dónde empezar', 'corona', 'Un gremio se hace con calma. Yo tardé ochenta años en aprender un hechizo para limpiar estatuas.', lista([
    ['sede', 'Juega la liga', 'Son 30 jornadas contra 15 gremios. Se juega con el botón verde de arriba y da oro, cristales y habitantes.'],
    ['habitantes', 'Llena el gremio', 'A la Posada llega un carruaje cada 6 horas o cada 3 jornadas. Quédate con quien te sirva.'],
    ['alineacion', 'Prepara a los cinco', 'En Equipo, cada hueco tiene un rol. Quien juega fuera del suyo rinde un 10 % menos.'],
    ['plaza', 'Reconstruye la aldea', 'Cada edificio da una ventaja y las obras tardan jornadas, así que conviene empezar pronto.']])],
  ['El combate', 'baston', 'Primero la vanguardia, luego el sello. Himmel lo hacía sin pensarlo.', lista([
    ['banners', 'El sello', 'Solo se puede atacar cuando cae la vanguardia rival. Si lo rompes, ganas. También ganas si caen los cinco.'],
    ['rayo', 'El orden', 'Eliges lo que hace cada uno y luego actúan por velocidad, los tuyos y los suyos mezclados.'],
    ['murallas', 'Defender', 'Es mejor que gastar el turno en un ataque flojo cuando van a por alguien.'],
    ['temporada', 'El límite', 'A las 30 rondas gana quien esté más entero.']])],
  ['Ocultar maná', 'farolillo', 'Es lo primero que me enseñó mi maestra. Que no te vean venir.', lista([
    ['farolillo', 'Nadie te ve', 'Quien oculta su maná no puede ser elegido como objetivo, pero un daño en área sí le descubre.'],
    ['pocion', 'Recuperas más', 'Mientras tanto recupera dos veces y media más de maná por ronda.'],
    ['espadas', 'Golpeas más fuerte', 'El siguiente hechizo hace un 50 % más de daño por cada ronda escondido, hasta tres.']])],
  ['Escuelas de magia', 'grimorio', 'Toda magia tiene otra que la vence. Por eso colecciono hechizos inútiles: nunca se sabe.', `<p>Con ventaja haces un ${Math.round((DATA.escuelas.multFuerte - 1) * 100)} % más de daño. Con desventaja, un ${Math.round((1 - DATA.escuelas.multDebil) * 100)} % menos.</p><div class="tabla0">${Object.entries(esc).map(([k, v]) => `${chapa(k)}<i>vence a</i><span>${v.fuerte.map(chapa).join('')}</span>`).join('')}</div>`],
  ['Los modos se ayudan', 'ruinas', 'Cada camino te enseña una cosa distinta. Lo importante es volver a casa a contarlo.', lista([
    ['temporada', 'Viaje al norte: experiencia', `${X.viaje.combate} por combate, ${X.viaje.jefe} por jefe y ${X.viaje.completo} más si llegáis a Aureole.`],
    ['grimorio', 'Examen de magos: hechizos', 'Superar la tercera prueba da un pergamino. Aprobar da otros dos.'],
    ['ruinas', 'Torre sin fin: reliquias', 'Una por cada guardián. Cuanto más arriba, mejor es.'],
    ['cristal', 'Reto semanal: cristales', `Hasta ${DATA.semanal.primera + DATA.semanal.extra} cada semana. El lunes cambia.`]])],
  ['Mejorar a tu gente', 'entreno', 'Fern subió de nivel mientras yo dormía. No es una metáfora.', lista([
    ['entreno', 'Nivel', `Cada nivel da un 8 % de vida, poder y defensa. El tope sube uno por temporada, hasta ${P.topeMaximo}, y la experiencia se puede recuperar entera.`],
    ['grimorio', 'Hechizos', 'Un pergamino ofrece tres y se aprende uno. Los que ya conoce se cambian cuando quieras.'],
    ['corona', 'Reliquia', 'Una por personaje. Se puede pasar a otro sin coste.'],
    ['corazon', 'Vínculos', `Quienes se conocen se ayudan: ${P.lazos.map((l) => `${Math.round(l.bono * 100)} %`).join(', ')} según las victorias que lleven juntos, en cualquier modo.`]])],
  ['Cristales y banners', 'cristal', 'Si se lanza un cristal a la fuente, alguien acude. No sé quién inventó ese hechizo.', lista([
    ['cristal', 'De dónde salen', 'De la liga, el Viaje, el Examen y el Reto semanal. Se guardan aunque empieces otro gremio.'],
    ['corona', 'La garantía', `Si llevas ${GACHA.garantia - 1} tiradas sin variante, la siguiente lo es seguro. La cuenta es de cada banner.`],
    ['rayo', 'Despertar', `Repetir una variante la mejora, hasta ${GACHA.despertarMax} veces.`],
    ['temporada', 'Cuándo tirar', 'Los personajes invitados de otros mundos solo están mientras dura su banner.']])],
];

// Lo justo para entender cada tipo de combate la primera vez que se juega
const REGLAS = {
  turnos: ['Cómo se combate', [
    ['rayo', 'Mandas y luego actúan', 'Elige qué hace cada uno de los cinco. Después actúan todos por velocidad, en el orden de las caras de arriba.'],
    ['banners', 'Cómo se gana', 'Rompe el sello rival, que solo se puede atacar cuando cae su vanguardia, o deja fuera de combate a los cinco.'],
    ['pocion', 'El maná', 'Los hechizos lo gastan. «Ocultar maná» lo recupera antes y el siguiente hechizo pega más, pero un golpe te descubre.'],
    ['grimorio', 'Las escuelas', 'Cada carta enseña las caras a las que hace más o menos daño. Al elegir objetivo sale «¡Eficaz!» encima.'],
    ['corona', 'La resonancia', 'La barra de arriba sube al pelear. Cuando se llena, uno de los tuyos puede usar su Ulti.']]],
  real: ['Cómo se combate en el Examen', [
    ['alineacion', 'Tú das el plan', 'El grupo pelea solo y en formación. Abajo a la derecha eliges si avanza, aguanta o va a por el sello.'],
    ['espadas', 'Todos a por uno', 'Pulsa a un rival y todo tu grupo irá a por él. Tumbarlos de uno en uno es la clave.'],
    ['rayo', 'Hechizos y Ulti', 'Los lanzan ellos. Si quieres elegir tú el momento, pulsa a uno de los tuyos y usa sus botones.'],
    ['cristal', 'Cómo se gana', 'El sello rival solo se abre con dos de los suyos fuera. Rómpelo, o tumba a los cinco a la vez.'],
    ['baston', 'Duelo de hechizos', 'Verás qué suele usar el rival. Respóndele con lo que le gana antes de que acabe el tiempo.']]],
};
/** Ventana con las reglas del combate. */
export function abrirReglas(tipo, alCerrar) {
  const [n, l] = REGLAS[tipo];
  ventana(`<div class="panel reglas7 guia"><b class="t">${n}</b>${lista(l)}<button class="btn oro" data-a="cerrar">Entendido</button></div>`, { alCerrar });
}
/** Las enseña sola la primera vez. Devuelve si las ha enseñado. */
export function reglasPrimeraVez(tipo, alCerrar) {
  if (!tocaConsejo('combate_' + tipo)) return false;
  abrirReglas(tipo, alCerrar);
  return true;
}

export function mostrarGuia(scene, { quieta = false } = {}) {
  const i = scene.temaGuia || 0, [n, , frase, cuerpo] = TEMAS[i];
  if (!quieta) fondo(scene, 'biblioteca');
  const ver = (j) => { scene.temaGuia = j; mostrarGuia(scene, { quieta: true }); };
  pintar(scene, `<div class="abs velo0"></div><div class="chips"><b class="tit" style="font-size:4.6rem">Guía del gremio</b><span class="barraeq"><button class="btn chico" data-a="consejos" title="Los consejos de cada pantalla vuelven a salir una vez">Repetir consejos</button><button class="btn chico" data-a="volver">Volver a la aldea</button></span></div>
    <div class="abs indice0">${TEMAS.map(([a, ic], j) => `<button data-a="tema:${j}" class="${j === i ? 'si' : ''}">${ico(ic, 3)}<b class="t">${a}</b></button>`).join('')}</div>
    <div class="abs heroe" style="left:29rem;right:66rem;top:26rem;bottom:0"><div style="position:absolute;inset:0;display:flex;justify-content:center;align-items:end">${viva('frieren', 46, 'position:relative')}</div></div>
    <div class="abs panel dice0"><p>${t(frase)}</p></div>
    <div class="abs panel tema0"><b class="t">${n}</b>${cuerpo}</div>`, {
    quieta, clase: 'guia', acciones: {
      tema: (j) => ver(+j), volver: () => scene.navegar('plaza'),
      consejos: (_, b) => { apagarConsejos(false); b.textContent = 'Hecho'; b.disabled = true; },
    },
  });
}

/** Consejo de la primera visita en una pantalla de esta capa. */
export function consejoCapa(scene, clave) {
  if (!CONSEJOS[clave] || !tocaConsejo(clave)) return;
  bocadillo(scene.e?.inicial || 'frieren_inicio', CONSEJOS[clave], apagarConsejos);
}
