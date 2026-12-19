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
    try { await document.fonts.load('16px "Pixelify Sans"'); } catch { /* sin fuente, seguimos */ }
    document.getElementById('loading')?.remove();
    this.scene.start('Menu');
  }
}
