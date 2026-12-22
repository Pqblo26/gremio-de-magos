import { DATA } from './data.js';
import { boton, panel, texto, HEX, COL } from './ui.js';
import { disponible, elegirCarta, decision } from './cartasViaje.js';
import { icono } from './iconos.js';

export function mostrarCartas(s,guardar) {
  const e = s.e, i = e.era, cap = DATA.cartasViaje[i];
  const final = e.fase === 'fin';
  const t = (x,y,m,size = 16,col = HEX.tinta,w = 1060) =>
    s.add2(texto(s,x,y,m,size,col,{wordWrap:{width:w},lineSpacing:3}));
  const volver = () => {
    if (final) s.leerCartas = false;
    else e.fase = 'mapa';
    s.mostrar();
  };
  s.cabecera('Correo del norte', 'Una decisión opcional por era. Al cambiar de era se cierra la carta anterior.');
  s.add2(boton(s,965,36,206,40,final ? 'Volver al final' : 'Volver al camino',volver,{size:16}));
  if (final || decision(e,i)) {
    DATA.cartasViaje.forEach((c,j) => {
      const o = decision(e,j), y = 110 + j * 132;
      s.add2(panel(s,62,y,1156,118,COL.panel,o ? COL.oro : COL.borde,1,0));
      t(88,y+14,c.titulo,20,o ? HEX.oro : HEX.tenue);
      if (o) {
        t(518,y+17,'Año ' + e.cartas[j].ano + '   ·   ' + o.nombre + '   ·   ' + o.efecto,15,HEX.hielo,670);
        t(88,y+54,o.eco,17);
      } else t(88,y+54,j > i ? 'Aún no habéis llegado.' : 'La carta se quedó en el camino.',16,HEX.tenue);
    });
    return;
  }
  s.add2(panel(s,62,107,1156,225,COL.panel,COL.borde,1,0));
  s.add2(s.add.image(114,151,icono(s,'encargos')).setScale(1.5));
  t(156,132,cap.titulo,26,HEX.oro);
  t(910,142,'Año ' + e.anos + '   ·   ' + e.oro + ' oro   ·   ' + e.intentos + ' intentos',16,HEX.hielo);
  const anterior = decision(e,i-1);
  if (anterior) t(98,191,anterior.eco,16,HEX.hielo);
  t(98,anterior ? 245 : 198,cap.texto,18);
  cap.opciones.forEach((o,j) => {
    const x = 245 + j * 395, puede = disponible(e,o);
    s.add2(panel(s,x,445,366,176,COL.panel2,puede ? COL.borde : COL.panel));
    t(x,391,o.nombre,20,HEX.oro).setOrigin(0.5);
    t(x,432,o.efecto,16,puede ? HEX.vida : HEX.tenue).setOrigin(0.5);
    const msg = puede ? 'Elegir' : e.oro + (o.oro || 0) < 0 ? 'Falta oro' : 'Intentos al máximo';
    s.add2(boton(s,x,485,300,42,msg,() => {
      if (!elegirCarta(e,j)) return;
      guardar(e); s.mostrar();
    },{size:16,fill:0x3a3218}).setActivo(puede));
  });
  t(74,565,'Las mejoras y la experiencia son para todo el grupo que siga de viaje. Si pasa un año, tus compañeros envejecen y pueden retirarse.',17,HEX.hielo);
  t(74,622,'Elegir no consume una etapa. Puedes volver antes de decidir.',16,HEX.tenue);
}
