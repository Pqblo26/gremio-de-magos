// Pantalla de título: elegir modo.
import Phaser from 'phaser';
import { texto, boton, COL, HEX } from '../core/ui.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { musica } from '../core/sonido.js';
import { abrirOpcionesSonido } from '../core/opcionesSonido.js';
import { texturaPortada } from '../core/dibujoArena.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    musica('titulo');
    this.add.image(0, 0, texturaPortada(this)).setOrigin(0).setScale(4);

    // El grupo de la portada.
    ['stark_inicio', 'frieren_inicio', 'fern_inicio'].forEach((id, i) => {
      escalar(this.add.image(520 + i * 120, 590 - (i === 1 ? 14 : 0), texturaDe(this, id)), 9);
    });

    texto(this, 640, 96, 'Gremio de magos', 72, HEX.oro, { stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    texto(this, 640, 160, 'Prototipo · versión 0.4', 20, HEX.tenue).setOrigin(0.5);

    const modos = [
      ['Historia: tu gremio', 'Funda un gremio, recluta aventureros del carruaje y compite en la liga de 30 jornadas.', () => this.scene.start('Historia')],
      ['Viaje al norte', 'Cuatro eras hasta Aureole. El tiempo pasa: tus compañeros envejecen y dejan recuerdos.', () => this.scene.start('Viaje')],
      ['Examen de magos', 'Forma un grupo y supera cinco pruebas. Ficha, entrena y copia hechizos.', () => this.scene.start('Examen')],
      ['Batalla rápida', 'Un combate por turnos 5 contra 5 con tu gremio contra el Halcón Gris.', () => this.scene.start('Menu')],
    ];
    modos.forEach(([t, d, fn], i) => {
      const y = 232 + i * 80;
      const b = boton(this, 640, y, 600, 70, '', fn, { fill: i === 0 ? 0x3a3218 : COL.panel2 });
      b.add(texto(this, -280, -27, t, 22, HEX.oro));
      b.add(texto(this, -280, 2, d, 14, HEX.tenue, { wordWrap: { width: 560 } }));
    });
    boton(this, 1180, 40, 150, 40, 'Sonido', () => abrirOpcionesSonido(this), { size: 16 });
    texto(this, 640, 700, 'Juego de fans sin ánimo de lucro, en desarrollo.', 13, HEX.tenue).setOrigin(0.5, 1);
  }
}
