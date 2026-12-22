import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { CLAVE_TORRE, configurarTorre, esJefe, recoger, resultadoTorre, torreNueva } from '../core/torre.js';
import { boton, COL, HEX, panel, texto } from '../core/ui.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { texturaSala } from '../core/dibujoArena.js';
import { icono } from '../core/iconos.js';
import { abrirFicha } from '../core/ficha.js';
import { musica } from '../core/sonido.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';

const T = DATA.torre;
export class TorreScene extends Phaser.Scene {
  constructor() { super('Torre'); }

  create(data) {
    data = recogerPendiente('torre', data);
    musica('gremio');
    this.add.image(0,0,texturaSala(this)).setOrigin(0).setScale(4).setAlpha(0.35);
    this.capa = this.add.container(0,0);
    this.partida ??= {};
    try { this.partida = JSON.parse(localStorage.getItem(CLAVE_TORRE)) || {}; } catch { /* En memoria */ }
    const e = this.partida.actual;
    if (e?.fase === 'combate') {
      // Cerrar el juego dos veces en el mismo combate cuenta como derrota.
      const res = data?.resultado || (combateAbandonado(e) ? 'R' : null);
      if (res) { delete e.cortes; resultadoTorre(e,res,data?.rondas); }
      else e.fase = 'puertas';
      const pisos = e.piso - (e.fase === 'botin' ? 0 : 1);
      if (pisos > (this.partida.record || 0)) this.partida.record = pisos;
      this.guardar();
    }
    this.mostrar();
  }

  guardar() {
    try { localStorage.setItem(CLAVE_TORRE,JSON.stringify(this.partida)); } catch { /* En memoria */ }
  }

  add2(o) { this.capa.add(o); return o; }
  t(x,y,msg,size = 16,color = HEX.tinta,w = 1100) {
    return this.add2(texto(this,x,y,msg,size,color,{ align:'center',wordWrap:{width:w},lineSpacing:3 }).setOrigin(0.5));
  }
  b(x,y,w,msg,fn,activo = false) {
    return this.add2(boton(this,x,y,w,44,msg,fn,{size:17,fill:activo ? 0x3a3218 : COL.panel2}));
  }

  grupo(ids,x,y,paso,mods = {}) {
    ids.forEach((id,i) => {
      const px = x + (i-2)*paso;
      const img = escalar(this.add.image(px,y,texturaDe(this,id)),paso > 76 ? 4.5 : 3.7);
      this.add2(img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(this,id,{mods:mods[id]})));
      const nombre = this.t(px,y+47,DATA.personajes[id].nombre,13,HEX.tenue,paso+6);
      if (nombre.height > 36) nombre.setFontSize(11);
    });
  }

  mostrar() {
    this.capa.removeAll(true);
    const e = this.partida.actual;
    this.t(192,45,'Torre sin fin',34,HEX.oro);
    this.t(640,44,'Récord   ·   ' + (this.partida.record || 0) + ' plantas superadas',18,HEX.hielo);
    this.b(1140,45,190,'Portada',() => this.scene.start('Title'));
    if (!e || e.fase === 'fin') return this.inicio(e);
    this.t(640,104,'Planta ' + e.piso + (esJefe(e.piso) ? '   ·   Guardián' : '') +
      '      /      Intentos ' + e.intentos + ' de ' + T.vidas + '      /      ' + T.grupos[e.grupo].nombre,22,HEX.oro);
    if (e.fase === 'botin') this.botin(e);
    else this.puertas(e);
  }

  inicio(e) {
    this.t(640,119,e ? 'Fin del ascenso   ·   ' + (e.piso-1) + ' plantas superadas en ' + e.rondas + ' rondas' : 'Elige una expedición',26,HEX.oro);
    this.t(640,172,'Dos rutas por planta. Cada cinco pisos te espera un guardián. Una derrota o un empate gasta un intento.',18);
    T.grupos.forEach((g,i) => {
      const x = 236+i*404;
      this.add2(panel(this,x,390,386,356));
      this.t(x,252,g.nombre,22,HEX.oro);
      this.t(x,288,g.formacion,16,HEX.hielo);
      this.grupo(g.cartas,x,351,72);
      this.t(x,451,g.estilo,16,HEX.tinta,330);
      this.b(x,514,290,'Subir con ' + g.nombre,() => {
        this.partida.actual = torreNueva(i); this.guardar(); this.mostrar();
      },true);
    });
    this.t(640,624,'Pulsa un personaje para leer sus técnicas. Las reliquias duran hasta que termines este ascenso.',16,HEX.tenue);
  }

  puertas(e) {
    const cfg = configurarTorre(e);
    e.rivales.forEach((r,i) => {
      const x = e.rivales.length === 1 ? 640 : 334 + 612*i;
      const activo = e.puerta === i;
      this.add2(panel(this,x,288,574,292,COL.panel,activo ? COL.oro : COL.borde));
      this.t(x,176,r.nombre + '   ·   ' + r.formacion + '   ·   Nv. ' + r.nivel,19,HEX.oro);
      this.t(x,216,r.texto,15,HEX.hielo,530);
      this.grupo(r.titulares,x,281,103,r.mods);
      this.b(x,393,286,activo ? 'Ruta elegida' : 'Elegir ruta',() => {
        e.puerta = i; this.guardar(); this.mostrar();
      },activo);
    });
    this.grupo(cfg.titulares,308,509,106,cfg.mods);
    this.t(904,472,'Reliquias del grupo',19,HEX.oro);
    const lista = T.reliquias.filter(r => e.reliquias[r.id]).map(r => r.nombre + ' ×' + e.reliquias[r.id]);
    this.t(904,536,lista.join('   ·   ') || 'Vence para conseguir tu primera reliquia.',15,HEX.hielo,580);
    const jugar = simular => {
      if (e.fase !== 'puertas') return;
      e.fase = 'combate'; this.guardar();
      this.scene.start('TurnBattle',configurarTorre(e,simular));
    };
    this.b(220,646,210,'Retirarse',() => {
      this.capa.removeAll(true);
      this.t(640,268,'¿Terminar el ascenso y perder las reliquias?',26,HEX.oro);
      this.t(640,328,'Se conserva el récord de plantas superadas.');
      this.b(490,428,260,'Continuar',() => this.mostrar());
      this.b(790,428,260,'Terminar ascenso',() => { e.fase = 'fin'; this.guardar(); this.mostrar(); });
    });
    this.b(738,646,262,'Ver simulación',() => jugar(true));
    this.b(1030,646,262,'Subir planta',() => jugar(false),true);
  }

  botin(e) {
    this.t(640,173,'Planta superada. Elige una recompensa.',24);
    e.botin.forEach((id,i) => {
      const r = T.reliquias.find(r => r.id === id), x = 240 + 400*i;
      this.add2(panel(this,x,385,366,336,COL.panel,r.jefe ? COL.oro : COL.borde));
      this.add2(this.add.image(x,292,icono(this,r.icono)).setScale(5));
      this.t(x,365,r.nombre,23,HEX.oro);
      this.t(x,411,r.texto,18,HEX.vida,332);
      this.b(x,489,260,'Recoger',() => { if (recoger(e,id)) { this.guardar(); this.mostrar(); } },true);
    });
    this.t(640,625,'Las copias de una reliquia se acumulan. La tinta y la llave admiten hasta cuatro copias.',16,HEX.tenue);
  }
}
