import { agenda } from './agenda.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { icono } from './iconos.js';

export function mostrarAgenda(s) {
  const lista = agenda(s.e);
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const ir = tab => {
    s.cambio = null; s.aviso = null; s.expedicion = []; s.contrato = null;
    s.cancelarBusqueda = false; s.propuesta = null; s.rondaCopa = null;
    s.tab = tab; s.mostrar();
  };
  t(251,87,'Agenda de la jornada ' + (s.e.jornada+1),28,HEX.oro);
  s.add2(boton(s,1140,107,208,38,'Volver a sede',() => ir('sede'),{size:16}));
  t(252,140,'En dorado, asuntos que conviene revisar antes de jugar. Pulsa una tarjeta para ir a su pantalla.',16,HEX.tenue);
  const iconos = { copa:'temporada', busqueda:'posada', obras:'plaza', estrategia:'espadas' };
  lista.forEach((v,i) => {
    const x = 250 + (i%2)*501, y = 179 + Math.floor(i/2)*96;
    s.add2(panel(s,x,y,487,88,COL.panel,v.urgente ? COL.oro : COL.borde,1,0));
    s.add2(s.add.image(x+39,y+44,icono(s,iconos[v.tab] || v.tab)).setScale(2.4));
    t(x+76,y+10,v.titulo,17,v.urgente ? HEX.oro : HEX.hielo);
    t(x+76,y+37,v.detalle,15).setWordWrapWidth(380);
    const zona = s.add2(s.add.rectangle(x+244,y+44,480,80,COL.oro,0.001).setInteractive({useHandCursor:true}));
    zona.on('pointerover',() => zona.setFillStyle(COL.oro,0.12));
    zona.on('pointerout',() => zona.setFillStyle(COL.oro,0.001));
    zona.on('pointerdown',() => ir(v.tab));
  });
}
