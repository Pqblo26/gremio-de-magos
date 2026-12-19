import Phaser from 'phaser';
import { cargarSprites } from '../core/sprites.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    // Si falta un PNG listado, seguimos con el placeholder.
    this.load.on('loaderror', (f) => console.warn('No se pudo cargar', f.src));
    cargarSprites(this);
  }

  async create() {
    try {
      await Promise.all(['700 16px "Nunito"', '800 16px "Nunito"', '700 32px "Cinzel"'].map((f) => document.fonts.load(f)));
    } catch { /* sin fuente, seguimos */ }
    document.getElementById('loading')?.remove();
    this.scene.start('Title');
  }
}
