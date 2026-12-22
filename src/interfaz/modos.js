// Los cinco modos que se abren desde la plaza: textos, colores y recorrido de su pantalla de entrada.
import { DATA } from '../core/data.js';

const X = DATA.progreso.exp;

/** Color de cada modo: principal, oscuro y claro. */
export const COLOR = [null, ['#f0803a', '#7a2c1c', '#ffd2ae'], ['#1fae9a', '#0e4a4c', '#b3f5e8'], ['#8a5be8', '#33205f', '#dccbff'], ['#e3a92c', '#5c3d10', '#ffeab0'], ['#e8485c', '#6b1630', '#ffc7cf']];
const examen = DATA.examen.pruebas;
// n: título · f: fondo · b: botón · d: explicación · p: premio · q: título del recorrido · r: [miniatura, nombre, detalle, dato]
export const MODOS = [null,
  { n: 'Viaje al norte', clave: 'gremio_viaje', escena: 'Viaje', f: 'puerta', ico: 'habitantes', b: 'Salir de viaje', d: 'Cruza cuatro eras hasta Aureole. Cada parada cuesta años, y los humanos envejecen.', p: `Hasta ${X.viaje.combate * 12 + X.viaje.jefe * 4 + X.viaje.completo} de experiencia, y cristales`, q: 'Cuatro eras',
    r: [['sur', 'Tras la muerte del héroe', 'Los caminos del sur siguen en paz, pero hay bandidos y monstruos sueltos.', 'Jefe: bandidos de la frontera'], ['valle', 'Los caminos del norte', 'Más magos errantes y los primeros rastros de demonios.', 'Jefa: Aura'], ['paramo', 'Tierras de demonios', 'Pueblos fortificados y demonios que imitan la voz humana.', 'Jefe: Qual'], ['santuario', 'Camino a Aureole', 'El último tramo: la tierra donde descansan las almas.', 'Jefe: Macht']] },
  { n: 'Examen de magos', clave: 'gremio_examen', escena: 'Examen', f: 'examen', ico: 'grimorio', b: 'Presentarse', d: 'Forma un grupo de cinco y supera cinco pruebas seguidas. Solo puedes fallar una.', p: `Hasta ${1 + DATA.progreso.pergaminos.aprobado} pergaminos de hechizo, y cristales`, q: 'Cinco pruebas',
    r: [['bosque', 'El pájaro de Stille', examen[0].desc, 'Rivales de bronce'], ['cen_mazmorra', 'La mazmorra', examen[1].desc, 'Bronce y plata'], ['liga', 'Duelo de grupos', examen[2].desc, 'Rivales de plata'], ['aula', 'Los examinadores', examen[3].desc, 'Plata y oro'], ['santuario', 'La entrevista con Serie', examen[4].desc, 'Serie, Sense, Genau, Wirbel y Richter']] },
  { n: 'Torre sin fin', clave: 'gremio_torre', escena: 'Torre', f: 'torre', ico: 'corona', b: 'Subir', d: 'Sube todo lo que puedas, con tu gremio o con un grupo prestado. Tienes tres intentos.', p: 'Reliquias para tu gente y experiencia', q: 'Lo que te espera',
    r: DATA.torre.salas.slice(0, 4).map((s, i) => [['torre', 'bt_patio', 'biblioteca', 'bt_nieve'][i], s.nombre, s.texto, 'Sala al azar']).concat([['cen_mazmorra', 'Guardián', 'Cada cinco plantas espera uno, cada vez más duro.', 'Plantas 5, 10, 15…']]) },
  { n: 'Reto semanal', escena: 'Semanal', f: 'semanal', ico: 'cristal', b: 'Preparar equipo', d: 'Mismo rival y mismas reglas para todos. Cambia cada lunes.', p: `Hasta ${DATA.semanal.primera + DATA.semanal.extra} cristales y ${X.semanal.victoria + X.semanal.reto} de experiencia`, q: 'Esta semana', r: [] },
  { n: 'Arena online', f: 'paramo', ico: 'corona', b: 'Próximamente', d: '5 contra 5 por turnos contra otra persona, en tiempo real.', p: 'Clasificación por temporadas', q: 'Cómo funcionará',
    r: [['bt_coliseo', 'Buscas rival', 'Alguien con un equipo de nivel parecido al tuyo.', 'Paso 1'], ['bt_patio', 'Combatís por turnos', 'Con tu equipo del gremio y todo lo que haya mejorado.', 'Paso 2'], ['bt_capital', 'Subes en la clasificación', 'Al acabar la temporada cobras según tu puesto.', 'Paso 3']] }];
