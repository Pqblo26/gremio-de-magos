import { volverAldea } from '../core/salida.js';
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { prepararLeccion, intentar } from '../core/aula.js';
import { texto, boton, panel, COL, HEX, banda } from '../core/ui.js';
import { texturaDe, texturaSello, escalar } from '../core/sprites.js';
import { fondo, entrada } from '../core/fondos.js';
import { ROL } from '../core/tarjeta.js';
import { musica, sfx } from '../core/sonido.js';

const CLAVE = 'gremio_aula';
export class AulaScene extends Phaser.Scene {
  constructor() { super('Aula'); }
  create() {
    musica('aula');
    entrada(this);
    fondo(this, 'aula');
    this.capa = this.add.container(0,0);
    this.hechas = {};
    try { this.hechas = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* Progreso en memoria */ }
    const pendiente = DATA.aula.lecciones.findIndex(l => !this.hechas[l.id]);
    this.abrir(Math.max(0,pendiente));
  }
  abrir(i) {
    this.indice = i;
    this.practica = prepararLeccion(i);
    this.pista = false;
    this.res = null;
    this.dibujar();
  }
  dibujar() {
    this.capa.removeAll(true);
    const add = o => { this.capa.add(o); return o; };
    const t = (x,y,m,size = 16,col = HEX.tinta,w = 1100) =>
      add(texto(this,x,y,m,size,col,{wordWrap:{width:w},align:'center',lineSpacing:3}).setOrigin(0.5));
    const b = (x,y,w,msg,fn,on = false) => add(boton(this,x,y,w,42,msg,fn,{size:16,fill:on === 'sel' ? COL.elegido : on ? 0x3a3218 : COL.panel2}));
    const { l,actor,opciones,aliados } = this.practica;
    const lecciones = DATA.aula.lecciones;
    const hechas = lecciones.filter(x => this.hechas[x.id]).length;
    add(banda(this,98));
    t(221,54,'Aula de combate',32,HEX.oro);
    t(662,54,'Ejercicios superados   ·   ' + hechas + ' / ' + lecciones.length,18,HEX.hielo);
    b(1141,54,190,'A la aldea',() => volverAldea(this));
    lecciones.forEach((v,i) => {
      const btn = b(145+i*198,131,190,v.nombre,() => this.abrir(i),i === this.indice && 'sel');
      if (this.hechas[v.id]) btn.setBorde(COL.vida);
    });
    t(640,196,l.objetivo,21,HEX.tinta);
    t(640,243,actor.carta.nombre + '   ·   ' + (aliados ? 'Curación' : 'Ataque básico') + '   ·   Elige a quién apuntar',17,HEX.hielo);
    opciones.forEach((o,i) => {
      const x = 640+(i-(opciones.length-1)/2)*199;
      const col = o.sello ? HEX.oro : DATA.escuelas.escuelas[o.carta.escuela].color;
      const estado = o.sello ? 'Cristal' : o.oculto ? 'Oculto' : l.provoca === o.id ? 'Provocador' : ROL[o.rol];
      add(panel(this,x,398,187,238,COL.panel,actor === o ? COL.oro : COL.borde));
      t(x,296,estado,15,HEX.tenue);
      const img = add(this.add.image(x,o.sello ? 360 : 356,o.sello ? texturaSello(this,'R') : texturaDe(this,o.id)));
      if (o.sello) img.setScale(2.5);
      else escalar(img,6.6).setFlipX(!aliados);
      if (o.oculto) img.setAlpha(0.45);
      t(x,421,o.sello ? 'Sello rival' : DATA.escuelas.escuelas[o.carta.escuela].nombre,14,col);
      const fraccion = o.vida / (o.max || o.vidaMax);
      add(this.add.rectangle(x,440,140,6,COL.borde));
      add(this.add.rectangle(x-70,440,140*fraccion,6,fraccion < 0.3 ? COL.mal : COL.vida).setOrigin(0,0.5));
      t(x,454,o.vida + ' / ' + (o.max || o.vidaMax),12,HEX.tinta);
      b(x,486,162,o.sello ? 'Sello' : o.carta.nombre,() => {
        this.res = intentar(this.practica,i);
        if (this.res?.exito) {
          this.hechas[l.id] = true; sfx('ok');
          try { localStorage.setItem(CLAVE,JSON.stringify(this.hechas)); } catch { /* Sin almacenamiento */ }
        }
        this.pista = true;
        this.dibujar();
      }).setActivo(!this.practica.resuelto);
    });
    if (this.res) t(640,550,(this.res.exito ? '¡Conseguido!   ' : '') + this.res.texto,18,this.res.exito ? HEX.vida : HEX.oro);
    if (this.pista) t(640,592,l.pista,16,HEX.hielo);
    b(363,661,246,'Pista',() => { this.pista = true; this.dibujar(); });
    b(640,661,246,'Reintentar',() => this.abrir(this.indice));
    if (hechas === lecciones.length) b(917,661,246,'Batalla rápida',() => this.scene.start('Menu'),true);
    else b(917,661,246,'Siguiente ejercicio',() => {
      const restantes = lecciones.map((_,i) => (this.indice+1+i)%lecciones.length);
      this.abrir(restantes.find(i => !this.hechas[lecciones[i].id]));
    },true).setActivo(!!this.hechas[l.id]);
  }
}
