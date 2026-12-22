import { DATA } from './data.js';
import { ERAS, TIPOS } from './viaje.js';
import { decisionPueblo, efectoPueblo, encuentro, relevo } from './puebloViaje.js';
import { boton, panel, texto, COL, HEX } from './ui.js';

// Solo consulta. No cambia la fase ni genera nuevas ofertas al volver.
export function mostrarPueblos(s) {
  const e = s.e;
  const final = e.fase === 'fin';
  const visita = e.opciones.find(o => o.tipo === 'pueblo');
  const escribir = (x, y, frase, tam, color, ancho) =>
    s.add2(texto(s, x, y, frase, tam, color, { wordWrap: { width: ancho } }));
  s.capa.removeAll(true);
  s.cabecera('Pueblos del camino', final ? 'Decisiones de esta expedición.' :
    `Tienes ${e.oro} de oro. Visitar un pueblo cuesta ${TIPOS.pueblo.anos[0]} año. Los costes de cada encargo se suman a la visita.`);
  s.add2(boton(s, 955, 36, 242, 40, final ? 'Volver al final' : 'Volver al camino', () => s.mostrar(), { size: 16 }));
  ERAS.forEach((era, i) => {
    const y = 110 + 144 * i;
    const eleccion = decisionPueblo(e, i);
    const lugar = eleccion?.lugar || encuentro(e, i);
    const actual = !final && i === e.era;
    s.add2(panel(s, 640, y + 64, 1180, 128, COL.panel, actual ? COL.oro : COL.borde));
    escribir(75, y + 16, `${i + 1} · ${lugar.titulo}`, 21, HEX.oro, 420);
    escribir(75, y + 47, era.nombre, 16, HEX.tenue, 420);
    const formacion = e.relevos?.[i];
    if (formacion) {
      const alumno = DATA.personajes[formacion.id].nombre;
      const guia = DATA.personajes[formacion.guia].nombre;
      escribir(75, y + 99, `${guia} → ${alumno} · +${formacion.niveles} nv. · −${formacion.coste} oro`, 14, HEX.hielo, 420);
    } else if (actual && e.recuerdos.length) {
      escribir(75, y + 99, `Relevo · ${relevo.precioNivel} de oro por nivel · Máx. ${relevo.nivelMaximo}`, 14, HEX.hielo, 420);
    }
    if (eleccion) {
      const { opcion, id, ano } = eleccion;
      escribir(75, y + 73, ano == null ? 'Resuelto' : `Resuelto en el año ${ano}`, 16, HEX.vida, 420);
      escribir(505, y + 28, opcion.nombre + (id ? ' · ' + DATA.personajes[id].nombre : ''), 19, HEX.vida, 690);
      escribir(505, y + 68, efectoPueblo(opcion), 17, HEX.tinta, 690);
    } else if (final || i < e.era) {
      escribir(505, y + 48, i > e.era ? 'No llegasteis a esta era.' : 'Sin encargo en esta era.', 17, HEX.tenue, 690);
    } else {
      const estado = actual ? (visita ? 'Puedes visitar el pueblo ahora' : 'Disponible al llegar al pueblo') : 'Más adelante';
      escribir(75, y + 73, estado, 16, actual ? HEX.hielo : HEX.tenue, 420);
      lugar.opciones.forEach((o, j) => {
        const falta = -(e.oro + (o.oro || 0));
        const objetivo = o.individual ? ' · Individual' : o.extra ? ' · Grupo' : '';
        escribir(505, y + 10 + j * 56, o.nombre + objetivo, 16, HEX.hielo, 690);
        escribir(505, y + 34 + j * 56, efectoPueblo(o) + (falta > 0 ? ` · Faltan ${falta} de oro` : ''), 15, falta > 0 ? HEX.mal : HEX.tinta, 690);
      });
    }
  });
}
