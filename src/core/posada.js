import { DATA } from './data.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { tarjeta, ROL, RAREZA } from './tarjeta.js';
import { abrirFicha } from './ficha.js';
import { buscar, candidatos, condiciones, fichar } from './busqueda.js';

export function mostrarBusqueda(s,guardar) {
  const e = s.e, actual = e.busqueda;
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn,on = false) => s.add2(boton(s,x,y,w,38,msg,fn,{size:15,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
  const dibujar = () => { guardar(e); s.mostrar(); };
  t(250,86,'Buscar viajeros',28,HEX.oro);
  b(1136,105,217,'Volver al carruaje',() => { s.tab = 'carruaje'; s.mostrar(); });
  t(250,135,'Posada de nivel ' + e.aldea.edificios.posada + '   ·   Puedes buscar a un viajero a la vez. Solo pagas al fichar.',17,HEX.hielo);
  t(250,166,'Si ya conoces a un aliado del viajero, llegará una jornada antes. Aquí no se buscan cartas promocionales.',15,HEX.tenue);
  if (actual) {
    const id = actual.id, enOferta = e.oferta?.includes(id);
    s.add2(panel(s,746,388,938,335));
    s.add2(tarjeta(s,528,377,430,210,id,{escala:7,onClick:() => abrirFicha(s,id)}));
    t(789,254,enOferta ? 'Ya está en el carruaje' : actual.restantes ? 'En camino' : 'Ha llegado a la posada',20,HEX.oro);
    t(789,297,'Jornadas restantes   ·   ' + actual.restantes + ' / ' + actual.jornadas,17);
    t(789,338,'Precio   ·   ' + actual.precio + ' oro',17,HEX.vida);
    if (actual.contacto) t(789,377,'Contacto   ·   ' + DATA.personajes[actual.contacto].nombre,16,HEX.hielo);
    b(981,448,368,enOferta ? 'Aceptar gratis en el carruaje' : 'Fichar por ' + actual.precio + ' oro',() => {
      if (enOferta) { s.tab = 'carruaje'; s.mostrar(); return; }
      if (!fichar(e)) return;
      s.aviso = DATA.personajes[id].nombre + ' se une al gremio.'; dibujar();
    },true).setActivo(enOferta || (!actual.restantes && e.oro >= actual.precio));
    b(981,507,368,s.cancelarBusqueda ? 'Confirmar cancelación' : 'Cancelar búsqueda',() => {
      if (s.cancelarBusqueda) { delete e.busqueda; s.cancelarBusqueda = false; dibujar(); }
      else { s.cancelarBusqueda = true; s.mostrar(); }
    });
    t(299,594,'El viajero te esperará. Si consigues su carta antes de ficharlo, la búsqueda termina gratis.',16,HEX.tenue);
    return;
  }
  const rol = s.rolBusqueda || 'todos';
  const lista = candidatos(e).filter(id => rol === 'todos' || DATA.personajes[id].rol === rol);
  const total = Math.max(1,Math.ceil(lista.length/4));
  const pag = Math.min(total-1,s.paginas.busqueda || 0);
  [['todos','Todos'],...Object.entries(ROL)].forEach(([id,nombre],i) =>
    b(361+i*247,222,224,nombre,() => { s.rolBusqueda = id; s.paginas.busqueda = 0; s.mostrar(); },rol === id && 'sel'));
  if (!lista.length) t(275,311,'Has reunido todas las cartas de esta categoría.',20,HEX.vida);
  lista.slice(4*pag,4*pag+4).forEach((id,i) => {
    const y = 294+i*84, c = condiciones(e,id), enOferta = e.oferta?.includes(id);
    const rango = RAREZA[DATA.personajes[id].rareza];
    s.add2(panel(s,748,y,1008,80));
    s.add2(tarjeta(s,417,y,333,70,id,{compacta:true,escala:2.5,onClick:() => abrirFicha(s,id)}));
    t(609,y-27,rango.nombre + '   ·   ' + c.precio + ' oro   ·   ' + c.jornadas + ' jornadas',16,rango.color);
    t(609,y+2,c.contacto ? 'Contacto   ·   ' + DATA.personajes[c.contacto].nombre : 'Sin contactos',15,c.contacto ? HEX.vida : HEX.tenue);
    const ok = e.aldea.edificios.posada >= c.posada;
    b(1122,y,232,enOferta ? 'En el carruaje' : ok ? 'Iniciar búsqueda' : 'Requiere posada ' + c.posada,() => {
      if (!buscar(e,id)) return;
      s.cancelarBusqueda = false; dibujar();
    },ok).setActivo(ok && !enOferta);
  });
  b(575,631,160,'Anterior',() => { s.paginas.busqueda = pag-1; s.mostrar(); }).setActivo(pag>0);
  t(745,631,(pag+1)+' / '+total,17).setOrigin(0.5);
  b(915,631,160,'Siguiente',() => { s.paginas.busqueda = pag+1; s.mostrar(); }).setActivo(pag+1<total);
}
