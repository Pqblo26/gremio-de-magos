import { modDe, rangoLazo } from './progreso.js';
import { disponible as abierto } from './descubrimiento.js';
import { DATA } from './data.js';
import { estadoVinculo, proponer } from './vinculos.js';
import { boton, texto, panel, COL, HEX } from './ui.js';
import { busto } from './sprites.js';
import { tarjeta } from './tarjeta.js';
import { abrirFicha } from './ficha.js';
import { condiciones, buscar } from './busqueda.js';

export function mostrarVinculos(s,guardar) {
  const e = s.e;
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn,on = false) => s.add2(boton(s,x,y,w,38,msg,fn,{size:15,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
  const grupos = DATA.vinculos.map(v => ({ v, ...estadoVinculo(e,v) }));
  t(250,86,'Álbum de vínculos',28,HEX.oro);
  t(650,98,'Reunidos   ' + grupos.filter(g => g.completo).length + '/' + grupos.length + '     ·     Activos   ' + grupos.filter(g => g.activo).length,16,HEX.hielo);
  b(1154,104,181,'Colección',() => { s.tab = 'coleccion'; s.mostrar(); });
  const lazo = n => { const r = rangoLazo(n); return r.nombre + '   ·   +' + Math.round(r.bono*100) + ' %   ·   ' + (r.sig ? n + ' de ' + r.sig.victorias + ' victorias' : n + ' victorias'); };
  if (s.pareja) {
    const v = s.pareja, equipo = proponer(e,v,id => s.mediaDe(id));
    t(250,160,v.nombre + '   ·   Propuesta ' + equipo.formacion,22,HEX.oro);
    equipo.titulares.forEach((id,i) => {
      const x = 483+(i%2)*486, y = 247+Math.floor(i/2)*113;
      s.add2(tarjeta(s,x,y,460,100,id,{escala:4,marcada:i<2,...modDe(e,id),onClick:()=>abrirFicha(s,id,{mods:modDe(e,id)})}));
    });
    t(250,548,'En dorado, la pareja elegida. Fuera de rol   ·   ' + equipo.desajustes,17,HEX.hielo);
    b(481,613,324,'Volver al álbum',() => { s.pareja = null; s.mostrar(); });
    b(961,613,324,'Aplicar alineación',() => {
      e.titulares = equipo.titulares;
      e.formacion = equipo.formacion;
      s.pareja = null; s.cambio = null; s.tab = 'alineacion'; s.filtroRol = 'todos';
      s.paginas.alineacion = 0; guardar(e); s.mostrar();
    },true);
    return;
  }
  t(250,137,'Cada pareja activa gana un 6 % de vida, poder y defensa. Ganar juntos en cualquier modo lo sube a un 8 % (10 victorias) y a un 10 % (30).',15,HEX.tenue);
  const filtro = s.filtroVinculo || 'todos';
  const lista = grupos.filter(g => filtro === 'todos' || (filtro === 'faltan' ? !g.completo : g[filtro]));
  const total = Math.max(1,Math.ceil(lista.length/5)), pag = Math.min(s.paginas.vinculos || 0,total-1);
  [['todos','Todos'],['completo','Reunidos'],['activo','Activos'],['faltan','Por reunir']].forEach(([k,label],i) =>
    b(371+i*248,191,232,label,() => { s.filtroVinculo = k; s.paginas.vinculos = 0; s.mostrar(); },filtro === k && 'sel'));
  if (!lista.length) t(250,308,'No hay vínculos en este grupo.',19,HEX.tenue);
  lista.slice(5*pag,5*pag+5).forEach(({v,activo,disponible,cartas,victorias,completo},i) => {
    const y = 257 + i*76;
    s.add2(panel(s,746,y,993,71,COL.panel,activo ? COL.oro : COL.borde));
    for (const [j,base] of [v.a,v.b].entries()) {
      const id = cartas[j][0] || base, x = 289+j*209;
      const img = s.add2(busto(s,x-4,y,id,62,60));
      img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(s,id,{tiene:!!cartas[j].length}));
      if (!cartas[j].length) img.setAlpha(0.45);
      t(x+30,y,DATA.personajes[id].nombre,15,cartas[j].length ? HEX.tinta : HEX.tenue).setOrigin(0,0.5);
    }
    t(687,y-24,v.nombre,15,activo ? HEX.oro : HEX.hielo);
    t(687,y+2,lazo(victorias),14,HEX.tenue);
    if (completo) {
      b(1110,y,238,activo ? 'En el equipo' : disponible ? 'Proponer equipo' : 'No disponible',() => {
        if (!proponer(e,v,id => s.mediaDe(id))) return;
        s.pareja = v; s.mostrar();
      },disponible && !activo).setActivo(disponible && !activo);
    } else if (abierto(e,'busqueda')) {
      const falta = cartas[0].length ? v.b : v.a;
      const regla = condiciones(e,falta);
      const puede = !e.busqueda && !e.oferta?.includes(falta) && e.aldea.edificios.posada >= regla.posada;
      b(1110,y,238,puede ? 'Buscar · ' + regla.precio + ' oro' : e.busqueda ? 'Ver búsqueda' : 'Ver posada',() => {
        if (puede && buscar(e,falta)) guardar(e);
        s.tab = 'busqueda'; s.cancelarBusqueda = false; s.mostrar();
      });
    }
  });
  b(565,637,162,'Anterior',() => { s.paginas.vinculos = pag-1; s.mostrar(); }).setActivo(pag>0);
  t(747,637,(pag+1)+' / '+total,17).setOrigin(0.5);
  b(924,637,162,'Siguiente',() => { s.paginas.vinculos = pag+1; s.mostrar(); }).setActivo(pag+1<total);
}
