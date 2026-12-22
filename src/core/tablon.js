import { modDe } from './progreso.js';
import { DATA } from './data.js';
import { texto, boton, panel, COL, HEX } from './ui.js';
import { tarjeta, ROL } from './tarjeta.js';
import { ofertas, premio, enviar } from './encargos.js';

const pago = p => [p.oro && p.oro + ' oro', p.habitantes && p.habitantes + ' hab.'].filter(Boolean).join('  ·  ');
const tiempo = n => n === 1 ? '1 jornada' : n + ' jornadas';
const nombres = ids => ids.map(id => DATA.personajes[id]?.nombre || id).join(' y ');

export function mostrarTablon(s, guardar) {
  const e = s.e, activo = e.encargos?.activo, ultimo = e.encargos?.ultimo;
  const t = (x,y,msg,size = 16,color = HEX.tinta) => s.add2(texto(s,x,y,msg,size,color));
  const card = (x,y,id,opts = {}) => s.add2(tarjeta(s,x,y,318,64,id,{ compacta:true, escala:2.4, ...modDe(e,id), ...opts }));
  t(250,86,'Tablón de encargos',28,HEX.oro);
  t(1228,96,'Completados  ·  ' + (e.encargos?.completados || 0),17,HEX.hielo).setOrigin(1,0);
  if (activo) {
    s.add2(panel(s,748,344,970,352));
    t(300,192,'EN CAMINO   /   ' + activo.nombre,23,HEX.oro);
    activo.grupo.forEach((id,i) => card(470 + i * 350,275,id));
    for (let i = 0; i < activo.duracion; i++) {
      const w = 880 / activo.duracion;
      s.add2(s.add.rectangle(305 + (i + 0.5) * w,345,w - 6,10,i < activo.duracion - activo.restantes ? COL.vida : COL.borde));
    }
    t(304,376,'Regresan en ' + tiempo(activo.restantes) + ' de liga. Hasta entonces no pueden combatir.',18);
    t(304,421,'Pago acordado   ·   ' + pago(activo),21,HEX.vida);
    t(304,465,'El gremio cobrará automáticamente al regreso, incluso si cambia la temporada.',16,HEX.tenue);
    s.add2(boton(s,748,579,240,44,'Volver a la sede',() => { s.tab = 'sede'; s.mostrar(); }));
    return;
  }
  const lista = ofertas(e);
  const m = lista.find(x => x.id === s.contrato) || lista[0];
  const grupo = s.expedicion ??= [];
  lista.forEach((o,i) => {
    const x = 250 + i * 330;
    s.add2(panel(s,x,135,318,151,COL.panel,o === m ? COL.oro : COL.borde,0.98,0));
    t(x+26,146,o.nombre,18,HEX.oro);
    t(x+18,174,o.descripcion,14).setWordWrapWidth(284);
    t(x+18,214,pago(o),16,HEX.vida);
    s.add2(boton(s,x+159,260,288,34,(m === o ? 'Elegido' : 'Elegir') + ' · ' + tiempo(o.duracion),() => {
      s.contrato = o.id; s.mostrar();
    },{ size:15, fill:m === o ? COL.elegido : COL.panel2 }));
  });
  const p = premio(e,m,grupo);
  const edificio = DATA.aldea.edificios.find(b => b.id === m.edificio).nombre;
  t(250,298,'Elige dos suplentes distintos   ·   No podrán combatir durante ' + tiempo(m.duracion) + '.',17);
  t(250,328,ROL[m.rol] + ' +20 %',16,p.rol ? HEX.vida : HEX.tenue);
  t(485,328,(p.vinculo || 'Vínculo') + ' +15 %',16,p.vinculo ? HEX.vida : HEX.tenue);
  t(890,328,edificio + ' +' + p.edificio + ' %',16,HEX.hielo);
  const libres = e.plantel.filter(id => id !== e.mentor && !e.titulares.includes(id));
  const paginas = Math.max(1,Math.ceil(libres.length / 6));
  const pag = Math.min(s.paginas.encargos || 0,paginas - 1);
  libres.slice(6 * pag,6 * pag + 6).forEach((id,i) => card(409 + (i % 3) * 330,397 + Math.floor(i / 3) * 72,id,{
    marcada:grupo.includes(id),onClick:() => {
      if (grupo.includes(id)) grupo.splice(grupo.indexOf(id),1);
      else if (grupo.length < 2 && !grupo.some(q => DATA.personajes[q].base === DATA.personajes[id].base)) grupo.push(id);
      else s.aviso = 'Quita una selección antes de elegir otra. Las variantes cuentan como la misma persona.';
      s.mostrar();
    },
  }));
  t(250,519,'Grupo ' + grupo.length + '/2   ·   ' + (nombres(grupo) || 'Sin asignar'),17,HEX.hielo);
  if (paginas > 1) {
    for (const d of [-1,1]) s.add2(boton(s,1135 + d * 68,531,52,32,d < 0 ? '‹' : '›',() => {
      s.paginas.encargos = pag + d; s.mostrar();
    }).setActivo(pag + d >= 0 && pag + d < paginas));
    t(1135,531,(pag + 1) + '/' + paginas).setOrigin(0.5);
  }
  t(250,569,'Al regreso   ·   ' + pago(p),21,HEX.vida);
  s.add2(boton(s,1100,582,264,44,'Enviar suplentes',() => {
    if (!enviar(e,m.id,grupo)) return;
    s.expedicion = []; s.aviso = null; guardar(e); s.mostrar();
  },{fill:0x3a3218}).setActivo(grupo.length === 2));
  t(250,631,ultimo ? 'Último regreso   ·   ' + ultimo.nombre + '   ·   ' + pago(ultimo) : 'Los encargos se renuevan cada jornada. Cada nivel del edificio indicado suma un 3 % al pago.',16,HEX.tenue);
}
