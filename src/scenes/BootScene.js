import Phaser from 'phaser';
import { cargarSprites } from '../core/sprites.js';
import { puedeSonar } from '../core/sonido.js';
import { cargarFondos } from '../core/fondos.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    // Si falta un PNG listado, seguimos con el placeholder.
    this.load.on('loaderror', (f) => console.warn('No se pudo cargar', f.src));
    const relleno = document.getElementById('relleno');
    if (relleno) this.load.on('progress', (v) => { relleno.style.width = `${Math.round(v * 100)}%`; });
    cargarFondos(this);
    cargarSprites(this);
  }

  async create() {
    try {
      await Promise.all(['700 16px "Nunito"', '800 16px "Nunito"', '32px "Grimorio"', '700 16px "Grimorio Lisa"', '400 16px "Grimorio Lisa"'].map((f) => document.fonts.load(f)));
    } catch { /* sin fuente, seguimos */ }
    document.getElementById('loading')?.remove();
    // Los navegadores no dejan sonar música hasta que se pulsa algo: en ese caso la portada lo pide
    this.scene.start('Title', { pedirClic: !(await puedeSonar()) });
  }
}
