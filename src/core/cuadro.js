import { apertura } from './descubrimiento.js';
import { DATA } from './data.js';
import { sortear, jugarCopa, resumenCopa } from './copa.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { tarjeta } from './tarjeta.js';
import { abrirFicha } from './ficha.js';

export function mostrarCopa(s,guardar) {
  const e = s.e;
  if (sortear(e)) guardar(e);
  const c = e.copa, actual = c.rondas.length;
  const ver = Math.min(s.rondaCopa ?? actual,actual,DATA.copa.length-1);
  const fase = DATA.copa[ver];
  const t = (x,y,msg,size = 16,col = HEX.tinta) => s.add2(texto(s,x,y,msg,size,col));
  const b = (x,y,w,msg,fn,activo = false) => s.add2(boton(s,x,y,w,40,msg,fn,{size:16,fill:activo === 'sel' ? COL.elegido : activo ? 0x3a3218 : COL.panel2}));
  t(250,86,'Copa de la Asociación',28,HEX.oro);
  b(1150,104,181,'Volver a liga',() => { s.tab = 'liga'; s.aviso = null; s.mostrar(); });
  t(250,132,'Eliminación directa en campo neutral. Juega antes de cerrar la jornada 30. Si empatas, repites el duelo.',16,HEX.tenue);
  const inicio = apertura(e,'copa');
  DATA.copa.forEach((f,i) => {
    const btn = b(366+i*249,187,236,f.nombre + '   ·   J' + Math.max(inicio,f.jornada),() => {
      s.rondaCopa = i; s.mostrar();
    },i === ver && 'sel');
    btn.setActivo(i <= actual);
  });
  const cruzados = c.rondas[ver] || c.cuadro.flatMap((a,k) => k%2 ? [] : [{ a,b:c.cuadro[k+1] }]);
  t(252,224,'Cuadro   ·   ' + fase.nombre,19,HEX.oro);
  t(860,229,'Premios cobrados   ·   ' + c.oro + ' oro',16,HEX.vida).setOrigin(1,0);
  cruzados.forEach(({a,b:otro,pasa},i) => {
    const y = 282 + i*48;
    s.add2(panel(s,551,y,606,46,COL.panel, a === 0 || otro === 0 ? COL.oro : COL.borde));
    for (const [j,id] of [a,otro].entries()) {
      const col = id === pasa ? HEX.vida : pasa != null ? HEX.tenue : id === 0 ? HEX.oro : HEX.tinta;
      const nombre = t(520+j*62,y,s.nombreGremio(id),16,col).setOrigin(1-j,0.5);
      if (nombre.width > 245) nombre.setScale(245/nombre.width);
    }
    t(551,y,'VS',13,HEX.tenue).setOrigin(0.5);
  });
  const res = resumenCopa(e);
  if (ver !== actual) {
    t(900,248,res.campeon ? 'Campeón de Copa' : 'Ronda terminada',22,HEX.oro);
    if (res.campeon) t(900,302,res.campeon,20,HEX.vida).setWordWrapWidth(322);
    t(900,388,'En verde se muestran los gremios clasificados. Elige otra ronda para ver sus cruces.',16,HEX.tenue).setWordWrapWidth(327);
    return;
  }
  const r = e.gremios[c.cuadro[1]-1];
  t(901,225,'Rival   ·   ' + r.formacion,18,HEX.oro);
  r.titulares.forEach((id,i) => s.add2(tarjeta(s,1066,284+i*67,350,64,id,{
    compacta:true, escala:2.2, ...r.mods[id], onClick:() => abrirFicha(s,id,{mods:r.mods[id]}),
  })));
  const jugar = simular => {
    const cfg = jugarCopa(e,simular);
    if (!cfg) return;
    guardar(e); s.scene.start('TurnBattle',cfg);
  };
  const abierto = e.jornada+1 >= fase.jornada, listo = abierto && e.titulares.length === 5;
  t(1066,604,!abierto ? 'Disponible en la jornada ' + fase.jornada : listo ? 'Victoria   ·   +' + fase.premio + ' oro' : 'Elige cinco titulares en Alineación',16,abierto ? HEX.vida : HEX.tenue).setOrigin(0.5);
  b(974,643,164,'Jugar Copa',() => jugar(false),true).setActivo(listo);
  b(1157,643,164,'Simular Copa',() => jugar(true)).setActivo(listo);
  if (ver > 0) t(255,527,'La biblioteca y el docente ayudan en la Copa. Conservas tu plan de liga y no gastas jornadas.',16,HEX.hielo).setWordWrapWidth(570);
}
