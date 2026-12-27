import { disponible } from './descubrimiento.js';
import { DATA } from './data.js';
import { objetivo, progreso } from './temporada.js';
import { planActual } from './planes.js';
import { puedeMejorar } from './aldea.js';
import { candidatos } from './busqueda.js';

// Resumen derivado de la partida. No avanza ningún contador.
const jor = (n) => (n === 1 ? 'Queda 1 jornada' : 'Quedan ' + n + ' jornadas');
export function agenda(e) {
  const lista = [];
  const anadir = (tab,titulo,detalle,urgente = false) => lista.push({tab,titulo,detalle,urgente});
  if (e.titulares.length < 5) anadir('alineacion','Faltan titulares','Completa el equipo para jugar y entrenar.',true);
  const c = e.copa, fase = DATA.copa[c?.rondas.length || 0];
  const abierta = fase && e.jornada+1 >= fase.jornada;
  if (fase) anadir('copa','Copa · ' + fase.nombre,abierta ?
    'Disponible hasta el cierre de la liga. Premio de ' + fase.premio + ' oro si ganas.' : 'Se abre en la jornada ' + fase.jornada + '.',abierta && e.jornada >= 23);
  if (e.oferta?.length) anadir('carruaje','Viajeros en la puerta',(e.oferta.length === 1 ? 'Una oferta' : e.oferta.length + ' ofertas') + ' por resolver. Puedes ver sus fichas antes de decidir.',true);
  else if (e.carruajes.listos && candidatos(e).length) anadir('carruaje','Carruajes disponibles',(e.carruajes.listos === 1 ? 'Hay uno esperando' : 'Hay ' + e.carruajes.listos + ' esperando') + ' en la posada.',e.carruajes.listos >= 2);
  if (e.busqueda) {
    const b = e.busqueda;
    anadir('busqueda','Búsqueda · ' + DATA.personajes[b.id].nombre,b.restantes ?
      jor(b.restantes) + '. Costará ' + b.precio + ' oro.' : 'Ya puedes fichar por ' + b.precio + ' oro.',!b.restantes);
  }
  if (!e.entrenado && e.titulares.length === 5) anadir('sede','Entrenamiento libre','Puedes mejorar a los cinco titulares antes de jugar.',true);
  const o = objetivo(e), p = progreso(e);
  const siguiente = o.metas[p.grado];
  anadir('temporada','Meta · ' + o.nombre,
    (siguiente ? o.unidad + ' para el siguiente tramo · ' + (siguiente - p.valor) : 'Meta de oro conseguida') +
    (e.jornada < 5 ? '. Puedes cambiar hasta la jornada 5.' : '. Prima actual · ' + p.prima + ' oro.'),e.jornada === 4);
  const m = e.encargos?.activo;
  anadir('encargos',m ? m.nombre : 'Tablón libre',m ? 'Vuelven en ' + m.restantes + (m.restantes === 1 ? ' jornada' : ' jornadas') + ' con ' + [m.oro && m.oro + ' de oro',m.habitantes && m.habitantes + ' habitantes'].filter(Boolean).join(' y ') + '.' :
    'Elige dos suplentes y consigue oro o habitantes.');
  const obra = e.aldea.construccion;
  if (obra) anadir('obras','Obra en marcha',DATA.obras.find(v => v.id === obra.id).nombre + ' · ' + jor(obra.restantes) + '.');
  const mejoras = DATA.aldea.edificios.filter(v => disponible(e,v.id) && puedeMejorar(e.aldea,v.id,e.oro));
  if (mejoras.length) anadir('aldea','Mejora un edificio',mejoras.length === 1 ? 'Tienes oro para mejorar: ' + mejoras[0].nombre + '.' : 'Tienes oro para mejorar cualquiera de estos ' + mejoras.length + ' edificios: ' + mejoras.map(v => v.nombre).join(', ') + '.');
  anadir('estrategia','Estrategia · ' + planActual(e).nombre,'Revisa las ventajas de cada escuela y da órdenes al equipo.');
  return lista.filter(v => disponible(e,v.tab)).sort((a,b) => Number(b.urgente)-Number(a.urgente));
}
