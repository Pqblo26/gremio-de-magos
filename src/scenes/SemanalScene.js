import { volverAldea } from '../core/salida.js';
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { texto, boton, panel, COL, HEX, banda } from '../core/ui.js';
import { tarjeta } from '../core/tarjeta.js';
import { abrirFicha } from '../core/ficha.js';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { desafio, equipoPorRol, configurar, extraEcos, iniciarSemanal, recuperarEquipo, marca, semanaActual } from '../core/semanal.js';

export class SemanalScene extends Phaser.Scene {
  constructor() { super('Semanal'); }

  create() {
    musica('semanal');
    this.input.mouse?.disableContextMenu();
    entrada(this);
    fondo(this, 'semanal');
    this.capa = this.add.container(0,0);
    const d = this.d = desafio();
    const m = this.marca = marca(d.semana);
    this.formacion = Object.hasOwn(DATA.formaciones,m.formacion) ? m.formacion : d.formacion;
    this.equipo = recuperarEquipo(d,m);
    this.aviso = d.oferta.length < 5 ? 'No hay cinco préstamos disponibles.' : '';
    this.jugando = false;
    this.mostrar();
  }

  mostrar() {
    this.capa.removeAll(true);
    const add = o => { this.capa.add(o); return o; };
    const t = (x,y,msg,size = 16,color = HEX.tinta) => add(texto(this,x,y,msg,size,color));
    const b = (x,y,w,msg,fn,activo = false) => add(boton(this,x,y,w,42,msg,fn,{size:16,fill:activo === 'sel' ? COL.elegido : activo ? 0x3a3218 : COL.panel2}));
    const d = this.d, m = this.marca;
    const fecha = new Date(d.cambio).toLocaleDateString('es-ES',{day:'numeric',month:'long',timeZone:'UTC'});
    add(banda(this,80));
    t(44,23,'Desafío semanal',34,HEX.oro);
    t(382,39,'Se renueva el ' + fecha + ' a las 00:00 UTC',16,HEX.tenue);
    b(1150,47,168,'A la aldea',() => volverAldea(this));
    add(panel(this,44,86,1192,109,COL.panel,COL.borde,1,0));
    t(66,98,d.regla.nombre,22,HEX.oro);
    t(66,132,d.regla.descripcion,16);
    const {poder,vida} = DATA.semanal.refuerzo;
    t(66,157,`Regla común. Los ecos suman +${poder} de poder y +${vida} de vida.`,15,HEX.tenue);
    t(636,102,'Primera victoria  ·  ' + (m.ganado ? 'Cobrada' : '+' + DATA.semanal.primera + ' cristales'),17,m.ganado ? HEX.vida : HEX.oro);
    t(636,131,d.regla.reto + (m.reto ? '   ·   Conseguido' : '   +' + DATA.semanal.extra + ' cristales'),16,m.reto ? HEX.vida : HEX.tinta);
    t(636,158,'Intentos   ' + (m.intentos || 0) + '     ·     Mejor victoria   ' + (m.rondas ? m.rondas + ' rondas' : '—'),15,HEX.hielo);
    t(46,211,'Préstamos   ·   ' + this.equipo.length + '/5',22,HEX.oro);
    t(324,219,'Pulsa para añadir o quitar. Botón derecho para leer las técnicas.',15,HEX.tenue);
    d.oferta.forEach((id,i) => {
      const esta = this.equipo.includes(id);
      add(tarjeta(this,180 + Math.floor(i/3)*280,297 + (i%3)*102,270,92,id,{
        escala:3.3, compacta:true, marcada:esta, numero:esta ? this.equipo.indexOf(id)+1 : null, extra:d.regla.extra,
        onFicha:() => abrirFicha(this,id,{ mods:{ extra:d.regla.extra } }),
        onClick:() => {
          if (esta) this.equipo.splice(this.equipo.indexOf(id),1);
          else if (this.equipo.length < 5) this.equipo.push(id);
          else { this.aviso = 'Quita a un titular antes de añadir a otro.'; this.mostrar(); return; }
          this.aviso = ''; this.mostrar();
        },
      }));
    });
    t(907,211,'Los ecos   ·   ' + d.formacion,22,HEX.oro);
    d.titulares.forEach((id,i) => add(tarjeta(this,1068,280+i*63,332,60,id,{
      escala:2.2,compacta:true,extra:extraEcos(d),onClick:() => abrirFicha(this,id,{mods:{extra:extraEcos(d)}}),
    })));
    Object.keys(DATA.formaciones).forEach((f,i) => b(120 + i*154,592,146,f,() => {
      this.formacion = f; this.mostrar();
    },this.formacion === f && 'sel'));
    b(765,592,210,'Ajustar por rol',() => {
      this.equipo = equipoPorRol(d.oferta,this.formacion); this.aviso = ''; this.mostrar();
    });
    const roles = DATA.formaciones[this.formacion].map(slot => slot.rol);
    let malas = 0;
    for (const id of this.equipo) {
      const p = roles.indexOf(DATA.personajes[id].rol);
      if (p === -1) malas++;
      else roles.splice(p,1);
    }
    t(48,632,this.aviso || (malas ? 'Hay ' + malas + ' fuera de rol. Ajusta la formación o cambia titulares.' : 'Roles cubiertos según los titulares elegidos.'),16,malas || this.aviso ? HEX.mal : HEX.vida);
    t(48,663,'Reintentos ilimitados. Las cartas prestadas y la regla solo se usan en este desafío.',15,HEX.tenue);
    b(1068,617,326,'Jugar desafío',() => {
      if (semanaActual() !== d.semana) { this.scene.restart(); return; }
      if (this.jugando) return;
      const cfg = configurar(d,this.equipo,this.formacion);
      if (!cfg) return;
      this.jugando = true;
      this.scene.start('TurnBattle',iniciarSemanal(cfg));
    },true).setActivo(this.equipo.length === 5);
  }
}
