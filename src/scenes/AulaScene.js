import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { prepararLeccion, intentar } from '../core/aula.js';
import { fondo, entrada } from '../core/fondos.js';
import { mostrarAula } from '../interfaz/aula.js';
import { musica, sfx } from '../core/sonido.js';

const CLAVE = 'gremio_aula';
export class AulaScene extends Phaser.Scene {
  constructor() { super('Aula'); }
  create() {
    musica('aula');
    entrada(this);
    fondo(this, 'aula');
    this.hechas = {};
    try { this.hechas = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* Progreso en memoria */ }
    const pendiente = DATA.aula.lecciones.findIndex(l => !this.hechas[l.id]);
    this.abrir(Math.max(0,pendiente),false);
  }
  abrir(i,repinta = true) {
    this.indice = i;
    this.practica = prepararLeccion(i);
    this.pista = false;
    this.res = null;
    mostrarAula(this,{quieta:!!repinta});
  }
  apuntar(i) {
    this.res = intentar(this.practica,i);
    if (this.res?.exito) {
      this.hechas[this.practica.l.id] = true; sfx('ok');
      try { localStorage.setItem(CLAVE,JSON.stringify(this.hechas)); } catch { /* Sin almacenamiento */ }
    }
    this.pista = true;
    mostrarAula(this,{quieta:true});
  }
}
