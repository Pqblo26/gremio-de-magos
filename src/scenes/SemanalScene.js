import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { desafio, recuperarEquipo, marca } from '../core/semanal.js';
import { mostrarSemanal } from '../interfaz/semanal.js';

export class SemanalScene extends Phaser.Scene {
  constructor() { super('Semanal'); }

  create() {
    musica('semanal');
    this.input.mouse?.disableContextMenu();
    entrada(this);
    fondo(this, 'semanal');
    const d = this.d = desafio();
    const m = this.marca = marca(d.semana);
    this.formacion = Object.hasOwn(DATA.formaciones,m.formacion) ? m.formacion : d.formacion;
    this.equipo = recuperarEquipo(d,m);
    this.aviso = null;
    this.aviso0 = d.oferta.length < 5 ? 'No hay cinco préstamos disponibles.' : '';
    this.jugando = false;
    this.mostrar();
  }

  mostrar() { mostrarSemanal(this); }
}
