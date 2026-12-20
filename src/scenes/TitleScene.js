// Pantalla de título: elegir modo.
import Phaser from 'phaser';
import { texto, boton, COL, HEX } from '../core/ui.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { musica } from '../core/sonido.js';
import { abrirOpcionesSonido } from '../core/opcionesSonido.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    musica('titulo');
    const g = this.add.graphics();
    g.fillGradientStyle(0x141a38, 0x141a38, 0x2b3870, 0x2b3870, 1).fillRect(0, 0, 1280, 720);
    g.fillStyle(0xffffff, 0.55);
    for (let i = 0; i < 90; i++) {
      const h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h);
      const h2 = Math.sin(i * 78.233) * 12345.678, r2 = h2 - Math.floor(h2);
      g.fillRect(Math.floor(r * 1280), Math.floor(r2 * 460), 2, 2);
    }
    g.fillStyle(0x1d2547, 1).beginPath();
    g.moveTo(0, 620);
    for (let x = 0; x <= 1280; x += 64) g.lineTo(x, 560 - ((x * 37) % 140));
    g.lineTo(1280, 720); g.lineTo(0, 720); g.closePath(); g.fillPath();

    // El grupo de la portada.
    ['stark_inicio', 'frieren_inicio', 'fern_inicio'].forEach((id, i) => {
      escalar(this.add.image(520 + i * 120, 590 - (i === 1 ? 14 : 0), texturaDe(this, id)), 9);
    });

    texto(this, 640, 96, 'Gremio de magos', 72, HEX.oro, { stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    texto(this, 640, 160, 'Prototipo · versión 0.4', 20, HEX.tenue).setOrigin(0.5);

    const modos = [
      ['Historia: tu gremio', 'Funda un gremio, recluta aventureros del carruaje y compite en la liga de 30 jornadas.', () => this.scene.start('Historia')],
      ['Examen de magos', 'Forma un grupo y supera cinco pruebas. Ficha, entrena y copia hechizos.', () => this.scene.start('Examen')],
      ['Batalla rápida', 'Un combate por turnos 5 contra 5 con tu gremio contra el Halcón Gris.', () => this.scene.start('Menu')],
    ];
    modos.forEach(([t, d, fn], i) => {
      const y = 236 + i * 90;
      const b = boton(this, 640, y, 560, 76, '', fn, { fill: i === 0 ? 0x3a3218 : COL.panel2 });
      b.add(texto(this, -260, -28, t, 24, HEX.oro));
      b.add(texto(this, -260, 4, d, 14, HEX.tenue, { wordWrap: { width: 520 } }));
    });
    boton(this, 1180, 40, 150, 40, 'Sonido', () => abrirOpcionesSonido(this), { size: 16 });
    texto(this, 640, 700, 'Juego de fans sin ánimo de lucro, en desarrollo.', 13, HEX.tenue).setOrigin(0.5, 1);
  }
}
