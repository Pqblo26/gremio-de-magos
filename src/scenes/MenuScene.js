// Duelo de exhibición: elegir los dos grupos (interfaz/duelo.js) y lanzar el combate por turnos.
import Phaser from 'phaser';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { mostrarDuelo } from '../interfaz/duelo.js';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(data) {
    musica('gremio');
    entrada(this);
    fondo(this, 'patio');
    mostrarDuelo(this, { pares: data?.duelo || [0, 1], local: data?.local ?? true });
  }
}
