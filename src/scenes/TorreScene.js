import { volverAldea } from '../core/salida.js';
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { CLAVE_TORRE, configurarTorre, esJefe, grupoDe, grupoGremio, recoger, reanudarTorre, torreNueva } from '../core/torre.js';
import { premiar, premioTorre } from '../core/progreso.js';
import { boton, COL, HEX, panel, texto, banda } from '../core/ui.js';
import { busto } from '../core/sprites.js';
import { fondo, entrada } from '../core/fondos.js';
import { icono } from '../core/iconos.js';
import { abrirFicha } from '../core/ficha.js';
import { musica } from '../core/sonido.js';
import { recogerPendiente } from '../core/pendiente.js';

const T = DATA.torre;
export class TorreScene extends Phaser.Scene {
  constructor() { super('Torre'); }

  create(data) {
    data = recogerPendiente('torre', data);
    musica('torre');
    entrada(this);
    fondo(this, 'torre');
    this.capa = this.add.container(0,0);
    try {
      const texto = localStorage.getItem(CLAVE_TORRE);
      this.partida = texto ? JSON.parse(texto) : {};
    } catch { this.partida ??= {}; }
    if (!this.partida || typeof this.partida!=='object' || Array.isArray(this.partida)) this.partida={};
    if (this.partida.actual) {
      const e = this.partida.actual, peleaba = e.fase === 'combate';
      reanudarTorre(this.partida,data);
      this.interrumpida = peleaba && e.fase === 'puertas' && !data?.resultado;
      if (peleaba && e.fase === 'botin') e.ganancia = premiar(premioTorre(e.piso,configurarTorre(e).titulares));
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
    return this.add2(boton(this,x,y,w,44,msg,fn,{size:17,fill:activo === 'sel' ? COL.elegido : activo ? 0x3a3218 : COL.panel2}));
  }

  grupo(ids,x,y,paso,mods = {}) {
    ids.forEach((id,i) => {
      const px = x + (i-2)*paso;
      const img = busto(this,px,y-4,id,Math.min(84,paso-8),76,0.62);
      this.add2(img.setInteractive({useHandCursor:true}).on('pointerdown',() => abrirFicha(this,id,{mods:mods[id]})));
      const nombre = this.t(px,y+47,DATA.personajes[id].nombre,13,HEX.tenue,paso+6);
      if (nombre.height > 36) nombre.setFontSize(11);
    });
  }

  mostrar() {
    this.capa.removeAll(true);
    const e = this.partida.actual;
    this.add2(banda(this,80));
    this.t(192,45,'Torre sin fin',34,HEX.oro);
    this.t(640,44,'Récord   ·   ' + (this.partida.record || 0) + ' plantas superadas',18,HEX.hielo);
    this.b(1140,45,190,'A la aldea',() => volverAldea(this));
    if (!e || e.fase === 'fin') return this.inicio(e);
    this.t(640,104,'Planta ' + e.piso + (esJefe(e.piso) ? '   ·   Guardián' : '') +
      '      /      Intentos ' + e.intentos + ' de ' + T.vidas + '      /      ' + grupoDe(e).nombre,22,HEX.oro);
    if (e.fase === 'botin') this.botin(e);
    else this.puertas(e);
  }

  inicio(e) {
    this.t(640,119,e ? 'Fin del ascenso   ·   ' + (e.piso-1) + ' plantas superadas en ' + e.rondas + ' rondas' : 'Elige una expedición',26,HEX.oro);
    this.t(640,172,'Guardián cada cinco plantas. Perder o empatar gasta un intento. Si cierras el juego en combate, se perdona una vez por planta.',18);
    T.grupos.forEach((g,i) => {
      const x = 236+i*404;
      this.add2(panel(this,x,390,386,356));
      this.t(x,252,g.nombre,22,HEX.oro);
      this.t(x,288,g.formacion,16,HEX.hielo);
      this.grupo(g.cartas,x,351,72,Object.fromEntries(g.cartas.map(id=>[id,{nivel:g.nivel,extra:g.extra}])));
      this.t(x,451,g.estilo,16,HEX.tinta,330);
      this.b(x,514,290,'Subir con ' + g.nombre,() => {
        this.partida.actual = torreNueva(i); this.guardar(); this.mostrar();
      },true);
    });
    let gremio = null;
    try { gremio = grupoGremio(JSON.parse(localStorage.getItem('gremio_historia'))); } catch { /* sin partida */ }
    if (gremio) this.b(640,664,420,'Subir con ' + gremio.nombre,() => {
      this.partida.actual = torreNueva(gremio); this.guardar(); this.mostrar();
    },true);
    this.t(640,614,'Pulsa un personaje para leer sus técnicas. Las reliquias duran hasta que termines este ascenso.',16,HEX.tenue);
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
      },activo && 'sel');
    });
    this.add2(panel(this,308,526,574,156));
    this.add2(panel(this,926,526,606,156));
    this.grupo(cfg.titulares,308,516,106,cfg.mods);
    if (this.interrumpida) this.t(640,130,'Combate interrumpido. Puedes repetirlo, pero otra interrupción en esta planta contará como derrota.',14,HEX.oro);
    this.t(926,478,'Reliquias del grupo',19,HEX.oro);
    const lista = T.reliquias.filter(r => e.reliquias[r.id]).map(r => r.nombre + ' ×' + e.reliquias[r.id]);
    this.t(926,536,lista.join('   ·   ') || 'Vence para conseguir tu primera reliquia.',15,HEX.hielo,580);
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
    this.t(640,163,'Planta superada. Elige una recompensa.',24);
    if (e.ganancia?.length) this.t(640,196,e.ganancia.join('   ·   '),17,HEX.vida);
    e.botin.forEach((id,i) => {
      const r = T.reliquias.find(r => r.id === id), x = 240 + 400*i;
      this.add2(panel(this,x,385,366,336,COL.panel,r.jefe ? COL.oro : COL.borde));
      this.add2(this.add.image(x,292,icono(this,r.icono)).setScale(2));
      this.t(x,365,r.nombre,23,HEX.oro);
      this.t(x,411,r.texto,18,HEX.vida,332);
      this.b(x,489,260,'Recoger',() => { if (recoger(e,id)) { this.guardar(); this.mostrar(); } },true);
    });
    this.t(640,625,'Las copias de una reliquia se acumulan. La tinta y la llave admiten hasta cuatro copias.',16,HEX.tenue);
  }
}
