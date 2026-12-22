import { modDe } from './progreso.js';
import { DATA } from './data.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { busto } from './sprites.js';
import { abrirFicha } from './ficha.js';
import { estadoEquipo, guardarEquipo, usarEquipo } from './equipos.js';

export function mostrarEquipos(s,guardar) {
  const e = s.e;
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn,on = false) => s.add2(boton(s,x,y,w,37,msg,fn,{size:15,fill:on ? 0x3a3218 : COL.panel2}));
  const volver = () => { s.tab = 'alineacion'; s.cambio = null; s.mostrar(); };
  t(250,86,'Mis equipos',28,HEX.oro);
  b(1150,105,186,'Volver',volver);
  t(250,136,'Guarda tus cinco titulares y su formación. Las mejoras de cada carta se mantienen al cambiar de equipo.',16,HEX.tenue);
  t(250,173,'Ahora   ·   ' + e.formacion + '   ·   ' + e.titulares.map(id => DATA.personajes[id].nombre).join('   /   '),16,HEX.hielo);
  for (let i=0;i<3;i++) {
    const grupo = e.equipos?.[i], y = 277+146*i;
    const estado = estadoEquipo(e,grupo);
    const igual = grupo && grupo.formacion === e.formacion && grupo.titulares.join() === e.titulares.join();
    s.add2(panel(s,747,y,994,137,COL.panel,igual ? COL.oro : COL.borde));
    t(272,y-46,'Equipo ' + (i+1),19,HEX.oro);
    if (!grupo) t(459,y-12,'Espacio libre',17,HEX.tenue);
    else {
      t(272,y-12,grupo.formacion,16);
      const bases = grupo.titulares.map(id => DATA.personajes[id]?.base);
      const n = DATA.vinculos.filter(v => bases.includes(v.a) && bases.includes(v.b)).length;
      t(272,y+19,'Vínculos  ' + n,14,HEX.hielo);
      grupo.titulares.forEach((id,j) => {
        if (!DATA.personajes[id]) return;
        const x = 469+j*110;
        const img = s.add2(busto(s,x,y-24,id,84,66,0.7));
        img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(s,id,{mods:modDe(e,id)}));
        const nombre = t(x,y+17,DATA.personajes[id].nombre,14).setOrigin(0.5);
        if (nombre.width > 105) nombre.setScale(105/nombre.width);
      });
      if (estado.motivo) t(689,y+44,estado.motivo,14,HEX.mal).setOrigin(0.5);
    }
    const confirmar = s.sobrescribir === i;
    b(1107,y-24,224,grupo ? confirmar ? 'Confirmar reemplazo' : 'Reemplazar' : 'Guardar aquí',() => {
      if (grupo && !confirmar) { s.sobrescribir = i; s.mostrar(); return; }
      if (!guardarEquipo(e,i)) return;
      s.sobrescribir = null; guardar(e); s.mostrar();
    },confirmar).setActivo(!igual && estadoEquipo(e,e).listo);
    b(1107,y+24,224,igual ? 'En uso' : 'Usar equipo',() => {
      if (!usarEquipo(e,i)) return;
      s.filtroRol = 'todos'; s.paginas.alineacion = 0; guardar(e); volver();
    },true).setActivo(!igual && estado.listo);
  }
  t(250,653,'Si alguien está de encargo o enseñando, podrás recuperar el equipo cuando vuelva.',15,HEX.tenue);
}
