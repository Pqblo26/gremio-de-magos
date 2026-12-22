// Resultado de la batalla.
import Phaser from 'phaser';
import { texto, boton, HEX, COL, panel } from '../core/ui.js';
import { musica, sfx } from '../core/sonido.js';
import { texturaSala } from '../core/dibujoArena.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { registrarSemanal } from '../core/semanal.js';
import { mostrarEstadisticas } from '../core/informeCombate.js';
import { guardarPendiente } from '../core/pendiente.js';

const MOTIVO = { sello: 'sello roto', ko: 'todo el grupo fuera de combate', tiempo: 'fin del tiempo' };


export class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }

  create(d) {
    this.add.image(0, 0, texturaSala(this)).setOrigin(0).setScale(4);
    const g = this.add.graphics();
    const gana = d.fin.ganador;
    const vuelta = this.datosVuelta(d, gana);
    if (vuelta) guardarPendiente(d.cfg.modo, vuelta);
    musica(gana === 'R' ? 'derrota' : 'victoria');
    const titulo = gana === 'empate' ? 'Empate' : d.cfg.modo === 'duelo' && d.cfg.local ? 'Gana ' + d.nombres[gana] : gana === 'L' ? '¡Victoria!' : 'Derrota';
    texto(this, 640, 96, titulo, 64, gana === 'R' ? HEX.mal : HEX.oro).setOrigin(0.5);
    texto(this, 640, 160, `Por ${d.rondas !== undefined && d.fin.motivo === 'tiempo' ? 'fin de las rondas' : MOTIVO[d.fin.motivo] || d.fin.motivo}`, 22, HEX.tenue).setOrigin(0.5);

    panel(this, 640, 310, 700, 180, COL.panel, COL.borde, 0.95);
    const filas = [
      ['', d.nombres.L, d.nombres.R],
      ['Fuera de combate', d.stats.L.kos, d.stats.R.kos],
      ...(d.rondas === undefined ? [['Duelos ganados', d.stats.L.duelos, d.stats.R.duelos]] : []),
      ['Daño al sello rival', d.stats.L.danoSello, d.stats.R.danoSello],
      ['Sello propio', `${Math.round(d.sellos.L * 100)} %`, `${Math.round(d.sellos.R * 100)} %`],
    ];
    filas.forEach((f, i) => {
      const y = 246 + i * 34;
      texto(this, 330, y, f[0], 18, HEX.tenue);
      const cab = i === 0 ? { fontSize: '15px', align: 'center', wordWrap: { width: 170 } } : {};
      texto(this, 690, y, String(f[1]), 18, '#9fc4ff', cab).setOrigin(0.5, i === 0 ? 0.7 : 0);
      texto(this, 880, y, String(f[2]), 18, '#ff9c9c', cab).setOrigin(0.5, i === 0 ? 0.7 : 0);
    });
    if (d.rondas !== undefined) {
      texto(this, 640, 428, `Rondas: ${d.rondas}`, 16, HEX.tenue).setOrigin(0.5);
    } else {
      const s = Math.round(d.tiempo);
      texto(this, 640, 428, `Duración: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 16, HEX.tenue).setOrigin(0.5);
    }

    this.escena(d, gana);
    if (d.stats.L.detalle) boton(this,1112,64,218,42,'Ver estadísticas',
      () => mostrarEstadisticas(this,d.nombres,d.stats),{size:16});

    if (d.cfg.modo === 'torre') {
      boton(this,640,500,310,56,'Volver a la torre',() => this.scene.start('Torre',vuelta),{fill:0x3a3218});
      return;
    }
    if (d.cfg.modo === 'semanal') {
      texto(this,640,458,registrarSemanal(d),17,HEX.oro).setOrigin(0.5);
      boton(this,640,516,328,52,'Volver al desafío',() => this.scene.start('Semanal'),{fill:0x3a3218});
      return;
    }
    if (d.cfg.modo === 'duelo') {
      boton(this,500,500,240,54,'Revancha',() => this.scene.start('TurnBattle',d.cfg));
      boton(this,780,500,254,54,'Elegir equipos',() => this.scene.start('Menu',{duelo:d.cfg.indices,local:d.cfg.local}));
      return;
    }
    if (d.cfg.modo === 'amistoso') {
      boton(this,500,500,260,52,'Repetir amistoso',() => this.scene.start('TurnBattle',d.cfg));
      boton(this,780,500,260,52,'Calendario',() => this.scene.start('Historia',{amistoso:true,fecha:d.cfg.fecha}));
      return;
    }
    if (d.cfg.modo === 'copa') {
      boton(this,640,500,310,56,'Volver a la Copa',() => this.scene.start('Historia',vuelta),{fill:0x3a3218});
      return;
    }
    if (d.cfg.modo === 'historia') {
      boton(this, 640, 500, 300, 56, 'Volver al gremio', () => this.scene.start('Historia', vuelta), { size: 22, fill: 0x3a3218 });
      return;
    }
    if (d.cfg.modo === 'viaje') {
      boton(this, 640, 500, 300, 56, 'Continuar el viaje', () => this.scene.start('Viaje', vuelta), { size: 22, fill: 0x3a3218 });
      return;
    }
    if (d.cfg.modo === 'examen') {
      boton(this, 640, 500, 300, 56, 'Continuar el examen', () => this.scene.start('Examen', vuelta), { size: 22, fill: 0x3a3218 });
      return;
    }
    boton(this, 500, 500, 240, 56, 'Revancha', () => this.scene.start(d.cfg.escena || 'Battle', d.cfg), { size: 22, fill: 0x3a3218 });
    boton(this, 780, 500, 240, 56, 'Cambiar alineación', () => this.scene.start('Menu'), { size: 20 });
  }

  /** Lo que necesita cada modo para cerrar el combate al volver. */
  datosVuelta(d, gana) {
    return {
      historia: { resultado: gana, stats: d.stats },
      copa: { eliminatoria: d.cfg.eliminatoria, copa: gana },
      viaje: { resultado: gana },
      examen: { resultado: gana },
      torre: { resultado: gana, rondas: d.rondas },
    }[d.cfg.modo];
  }

  /** Escudos a los lados y los dos grupos en el suelo: los ganadores saltan, los vencidos se apagan. */
  escena(d, gana) {
    const rival = d.cfg.rival;
    const propio = ['historia','copa','amistoso'].includes(d.cfg.modo);
    this.add.image(200, 310, escudo(this, d.nombres.L, propio ? d.cfg.blason?.color || COLOR_PROPIO : '#3f5fc0', { propio, simbolo: d.cfg.blason?.simbolo })).setScale(5);
    this.add.image(1080, 310, escudo(this, d.nombres.R, rival?.color || '#8a8f9c')).setScale(5);
    const grupo = (ids, lado) => {
      (ids || []).slice(0, 5).forEach((id, i) => {
        const x = lado === 'L' ? 150 + i * 95 : 1130 - i * 95;
        this.add.ellipse(x, 690, 56, 10, 0x000000, 0.35);
        const img = escalar(this.add.image(x, 690, texturaDe(this, id)).setOrigin(0.5, 1), 4.6).setFlipX(lado === 'R');
        if (gana === lado) this.tweens.add({ targets: img, y: 668, duration: 260, yoyo: true, repeat: -1, repeatDelay: 500 + i * 90, delay: i * 120, ease: 'Quad.Out' });
        else if (gana !== 'empate') img.setTint(0x6a6f88).setAlpha(0.75);
      });
    };
    grupo(d.cfg.titulares, 'L');
    grupo(rival?.titulares, 'R');
    if (gana === 'L') {
      // Lluvia de chispas doradas
      this.time.addEvent({ delay: 90, repeat: 60, callback: () => {
        const c = this.add.rectangle(Phaser.Math.Between(80, 1200), -10, 6, 6, Phaser.Utils.Array.GetRandom([0xe8bd5e, 0x9fd0f0, 0xf2e8d0]));
        this.tweens.add({ targets: c, y: Phaser.Math.Between(500, 720), angle: 180, alpha: 0, duration: Phaser.Math.Between(1400, 2400), onComplete: () => c.destroy() });
      } });
    }
  }
}
