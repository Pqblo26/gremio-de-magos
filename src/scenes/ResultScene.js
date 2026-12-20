// Resultado de la batalla.
import Phaser from 'phaser';
import { texto, boton, HEX, COL } from '../core/ui.js';
import { musica, sfx } from '../core/sonido.js';
import { texturaSala } from '../core/dibujoArena.js';

const MOTIVO = { sello: 'sello roto', ko: 'todo el grupo fuera de combate', tiempo: 'fin del tiempo' };


export class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }

  create(d) {
    this.add.image(0, 0, texturaSala(this)).setOrigin(0).setScale(4);
    const g = this.add.graphics();
    const gana = d.fin.ganador;
    musica(gana === 'R' ? 'derrota' : 'victoria');
    const titulo = gana === 'empate' ? 'Empate' : gana === 'L' ? '¡Victoria!' : 'Derrota';
    texto(this, 640, 120, titulo, 64, gana === 'R' ? HEX.mal : HEX.oro).setOrigin(0.5);
    texto(this, 640, 190, `Por ${d.rondas !== undefined && d.fin.motivo === 'tiempo' ? 'fin de las rondas' : MOTIVO[d.fin.motivo] || d.fin.motivo}`, 22, HEX.tenue).setOrigin(0.5);

    this.add.rectangle(640, 360, 700, 200, COL.panel, 0.95).setStrokeStyle(2, COL.borde);
    const filas = [
      ['', d.nombres.L, d.nombres.R],
      ['Fuera de combate', d.stats.L.kos, d.stats.R.kos],
      ...(d.rondas === undefined ? [['Duelos ganados', d.stats.L.duelos, d.stats.R.duelos]] : []),
      ['Daño al sello rival', d.stats.L.danoSello, d.stats.R.danoSello],
      ['Sello propio', `${Math.round(d.sellos.L * 100)} %`, `${Math.round(d.sellos.R * 100)} %`],
    ];
    filas.forEach((f, i) => {
      const y = 280 + i * 34;
      texto(this, 330, y, f[0], 18, HEX.tenue);
      const cab = i === 0 ? { fontSize: '15px', align: 'center', wordWrap: { width: 170 } } : {};
      texto(this, 690, y, String(f[1]), 18, '#9fc4ff', cab).setOrigin(0.5, i === 0 ? 0.7 : 0);
      texto(this, 880, y, String(f[2]), 18, '#ff9c9c', cab).setOrigin(0.5, i === 0 ? 0.7 : 0);
    });
    if (d.rondas !== undefined) {
      texto(this, 640, 480, `Rondas: ${d.rondas}`, 16, HEX.tenue).setOrigin(0.5);
    } else {
      const s = Math.round(d.tiempo);
      texto(this, 640, 480, `Duración: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 16, HEX.tenue).setOrigin(0.5);
    }

    if (d.cfg.modo === 'historia') {
      boton(this, 640, 570, 300, 56, 'Volver al gremio', () => this.scene.start('Historia', { resultado: gana, stats: d.stats }), { size: 22, fill: 0x3a3218 });
      return;
    }
    if (d.cfg.modo === 'viaje') {
      boton(this, 640, 570, 300, 56, 'Continuar el viaje', () => this.scene.start('Viaje', { resultado: gana }), { size: 22, fill: 0x3a3218 });
      return;
    }
    if (d.cfg.modo === 'examen') {
      boton(this, 640, 570, 300, 56, 'Continuar el examen', () => this.scene.start('Examen', { resultado: gana }), { size: 22, fill: 0x3a3218 });
      return;
    }
    boton(this, 500, 570, 240, 56, 'Revancha', () => this.scene.start(d.cfg.escena || 'Battle', d.cfg), { size: 22, fill: 0x3a3218 });
    boton(this, 780, 570, 240, 56, 'Cambiar alineación', () => this.scene.start('Menu'), { size: 20 });
  }
}
