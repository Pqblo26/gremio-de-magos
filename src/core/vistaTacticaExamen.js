import { DATA } from './data.js';
import { analizarEquipo, aplicarEquipo } from './tacticaExamen.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { ROL, mediaCon, resumenHabilidades } from './tarjeta.js';
import { texturaDe, escalar } from './sprites.js';

const nombre = id => DATA.personajes[id].nombre;

// El borrador se descarta al volver o salir de la escena.
export function mostrarTactica(s, guardar) {
  const e = s.e;
  let ids = [...e.titulares], formacion = e.formacion, sale = null;
  const pintar = () => {
    s.limpiar();
    s.cabecera('Mesa táctica', 'Elige un titular y después un suplente para probar un relevo. Los cambios se guardan al aplicar el plan.');
    const { filas, fuera, vinculos } = analizarEquipo(ids, formacion, e.ultimoRival.titulares);
    Object.keys(DATA.formaciones).forEach((f,i) => {
      const b = boton(s, 100 + 130*i, 130, 120, 42, f, () => { formacion = f; pintar(); });
      if (f === formacion) b.setBorde(COL.oro);
      s.add2(b);
    });
    s.add2(texto(s, 595, 118, `Fuera de rol · ${fuera}`, 18, fuera ? HEX.mal : HEX.vida));
    s.add2(texto(s, 810, 118, `Vínculos · ${vinculos.length}`, 18, HEX.oro));
    s.add2(texto(s, 980, 118, 'Banquillo', 19, HEX.oro));
    filas.forEach(({ id, rol, fuera, ventaja, aliados }, i) => {
      const y = 206 + 83*i;
      const b = boton(s, 490, y, 900, 78, '', () => { sale = sale === id ? null : id; pintar(); });
      if (sale === id) b.setBorde(COL.oro);
      b.add(escalar(s.add.image(-411, 0, texturaDe(s,id)), 4));
      const media = mediaCon(id, e.mods[id]?.nivel, e.mods[id]?.extra);
      b.add(texto(s,-372,-27,`${nombre(id)} · ${media}`,16,HEX.oro));
      b.add(texto(s,-372,1,ROL[rol] + (fuera ? ' · fuera de rol' : ''),14,fuera ? HEX.mal : HEX.vida));
      const objetivos = ventaja.map(nombre).join(', ') || 'ninguno';
      b.add(texto(s,-100,-29,'Ventaja contra ' + objetivos,14,HEX.hielo,{wordWrap:{width:530}}));
      b.add(texto(s,-100,9,'Vínculos · ' + (aliados.map(nombre).join(', ') || 'ninguno'),14,HEX.tenue));
      s.add2(b);
    });
    const banco = e.plantel.filter(id => !ids.includes(id));
    if (!banco.length) s.add2(texto(s,980,182,'Al fichar podrás probar cambios aquí.',16,HEX.tenue,{wordWrap:{width:230}}));
    banco.forEach((id,i) => {
      const b = boton(s,1100,220+i*112,280,104,'',() => {
        ids[ids.indexOf(sale)] = id;
        sale = null;
        pintar();
      });
      b.add(texto(s,-123,-38,nombre(id) + ' · ' + ROL[DATA.personajes[id].rol],14,HEX.oro));
      b.add(texto(s,-123,-12,resumenHabilidades(id,e.mods[id]?.habilidades),13,HEX.tinta,{wordWrap:{width:246}}));
      s.add2(b.setActivo(!!sale));
    });
    s.add2(texto(s,40,590,'Fuera de rol pierdes vida, poder, defensa y velocidad. Cada vínculo aporta un 6 % de vida, poder y defensa a la pareja.',16,HEX.tenue));
    s.add2(boton(s,170,660,260,50,'Volver',()=>s.mostrar()));
    s.add2(boton(s,640,660,350,50,'Aplicar plan',()=>{
      if (aplicarEquipo(e,ids,formacion)) { guardar(e); s.mostrar(); }
    },{fill:0x315544}));
  };
  pintar();
}

export function mostrarEnsayo(s) {
  s.limpiar();
  s.cabecera('Ensayo libre', 'Prueba tu formación contra el rival actual. La prueba oficial seguirá pendiente, sea cual sea el resultado.');
  s.add2(panel(s,640,332,890,378));
  s.add2(texto(s,640,206,s.e.ultimoRival.nombre,28,HEX.oro).setOrigin(0.5));
  s.add2(texto(s,640,286,'Conservas la vida extra, los pergaminos y las recompensas pendientes.\nEl ensayo no concede cristales ni cuenta para los retos.',18,HEX.tinta,{align:'center',lineSpacing:8}).setOrigin(0.5));
  s.add2(boton(s,444,411,340,66,'Practicar al mando',()=>s.combatir(false,true)));
  s.add2(boton(s,836,411,340,66,'Ver a la IA jugar',()=>s.combatir(true,true)));
  s.add2(boton(s,640,620,250,48,'Volver',()=>s.mostrar()));
}
