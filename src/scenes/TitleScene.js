// Portada del juego (dibujada en src/interfaz/portada.js).
import Phaser from 'phaser';
import { musica } from '../core/sonido.js';
import { mostrarPortada } from '../interfaz/portada.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create({ pedirClic = false } = {}) {
    musica('titulo');
    mostrarPortada(this, { espera: pedirClic });
  }
}
