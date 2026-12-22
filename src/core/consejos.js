// Consejos de primera visita: un bocadillo abajo con tu personaje inicial explicando cada pantalla.
// Se muestran una sola vez (se guardan en localStorage) y se pueden apagar todos de golpe.
import { texto, boton, COL, HEX, panel } from './ui.js';
import { texturaDe, escalar } from './sprites.js';
import { DATA } from './data.js';

const CLAVE = 'gremio_consejos';

export const CONSEJOS = {
  encargos: 'Aquí puedes enviar dos suplentes. Elige un encargo y mira si el rol, el edificio o un vínculo mejoran el pago. No podrás alinearlos hasta que vuelvan.',
  temporada: 'Tienes cinco jornadas para escoger el objetivo anual. Al finalizar la liga se cobra el tramo más alto que hayas alcanzado. Pulsa una temporada anterior para ver sus premios.',
  copa: 'La Copa es opcional. Se juega en terreno neutral y no consume jornadas. Se aplican la biblioteca y el docente. Termínala antes de cerrar la liga.',
  estrategia: 'El plan dura una jornada. Las órdenes automáticas se conservan hasta que las cambies. En Calendario puedes probarlas en amistosos sin gastar jornadas.',
  escuela: 'Los veteranos pueden dejar temporalmente el equipo para enseñar. Elige a un suplente. Para recuperarlo pulsa Volver a competir.',
  busqueda: 'La posada busca a un viajero concreto. No gastas oro hasta fichar y el viajero te esperará cuando llegue.',

  sede: 'En Agenda verás las tareas de la jornada. En la sede puedes elegir «Jugar» para mandar tú, «Ver simulación» para mirar y «Resultado rápido» para no esperar. Antes de cada batalla podéis entrenar una vez.',
  aldea: 'La aldea está en ruinas. Con el oro de las batallas puedes construir edificios, y cada uno da una ventaja. Con habitantes y niveles, la aldea sube de fase y deja mejorar más.',
  alineacion: 'Elige a cinco titulares y una formación. Cada hueco tiene un rol: quien juega fuera del suyo rinde un 10 % menos. Los que se conocen forman vínculos y se ayudan más cuantas más victorias lleven juntos.',
  progreso: 'Aquí se gasta lo que traes de fuera: la experiencia del Viaje sube niveles, los pergaminos del Examen enseñan hechizos y las reliquias de la Torre se equipan. La experiencia se puede recuperar, así que prueba sin miedo.',
  liga: 'Somos 16 gremios y hay 30 jornadas. El primero gana la liga y los tres últimos cobran la mitad del premio. Cada temporada los rivales se hacen más fuertes.',
  carruaje: 'Cada 6 horas, o tras 3 jornadas, llega un carruaje con 3 viajeros. Acepta a los que te sirvan y despide a los demás a cambio de oro.',
  banners: 'Aquí salen variantes especiales que no llegan en el carruaje. Se tira con cristales de maná, que ganas jugando en cualquier modo. Cada 50 tiradas hay al menos una variante segura.',
  coleccion: 'Aquí están todos los personajes que existen. Haz clic en cualquiera para ver su ficha, aunque todavía no lo tengas.',
  despensa: 'Comida y pociones que suben una estadística para siempre. Elige qué comprar y luego quién se lo come.',
  viaje: 'Cada parada cuesta años. Los humanos envejecen y acaban retirándose, pero dejan un recuerdo que hace más fuerte al grupo. Los elfos pueden permitirse ir con calma.',
  examen: 'El examen tiene cinco pruebas. Elige a tus titulares y la formación antes de cada una. Si ganas, podrás fichar, entrenar o copiar un hechizo.',
};

const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const escribir = (v) => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

/** ¿Hay que enseñar este consejo? La primera vez lo apunta como visto y dice que sí. */
export function tocaConsejo(clave) {
  const vistos = leer();
  if (vistos._apagados || vistos[clave]) return false;
  escribir({ ...vistos, [clave]: true });
  return true;
}
/** Apaga todos los consejos o, con false, vuelve a activarlos desde cero. */
export function apagarConsejos(si = true) { escribir(si ? { ...leer(), _apagados: true } : {}); }

/**
 * Muestra el consejo `clave` si no se ha visto ya. Devuelve el contenedor (o null).
 * quien: id de la carta que habla (por defecto Frieren).
 */
export function consejo(scene, clave, quien = 'frieren_inicio', x = 250) {
  if (!CONSEJOS[clave] || !tocaConsejo(clave)) return null;
  const c = scene.add.container(0, 0).setDepth(900);
  const y = 584, w = 1004, h = 126;
  c.add(panel(scene, x, y, w, h, 0x24203a, COL.oro, 0.97, 0));
  c.add(scene.add.ellipse(x + 64, y + h - 14, 70, 10, 0x000000, 0.35));
  c.add(escalar(scene.add.image(x + 64, y + h - 12, texturaDe(scene, quien)).setOrigin(0.5, 1), 5));
  c.add(texto(scene, x + 120, y + 14, DATA.personajes[quien]?.nombre || '', 16, HEX.oro));
  c.add(texto(scene, x + 120, y + 38, CONSEJOS[clave], 15, HEX.tinta, { wordWrap: { width: w - 330 } }));
  const cerrar = () => c.destroy();
  c.add(boton(scene, x + w - 100, y + 40, 160, 40, 'Entendido', cerrar, { size: 16, fill: 0x3a3218 }));
  c.add(boton(scene, x + w - 100, y + 88, 160, 32, 'No más consejos', () => { apagarConsejos(); cerrar(); }, { size: 12 }));
  // Aparece deslizándose desde abajo
  c.y = 140;
  scene.tweens.add({ targets: c, y: 0, duration: 260, ease: 'Back.Out' });
  return c;
}
