import Phaser from 'phaser';
import { CLAVE_TORRE, configurarTorre, reanudarTorre } from '../core/torre.js';
import { premiar, premioTorre } from '../core/progreso.js';
import { fondo, entrada } from '../core/fondos.js';
import { musica } from '../core/sonido.js';
import { recogerPendiente } from '../core/pendiente.js';
import { mostrarTorre } from '../interfaz/torre.js';

export class TorreScene extends Phaser.Scene {
  constructor() { super('Torre'); }

  create(data) {
    data = recogerPendiente('torre', data);
    musica('torre');
    entrada(this);
    fondo(this, 'torre');
    this.aviso = null; this.retirada = false;
    try {
      const texto = localStorage.getItem(CLAVE_TORRE);
      this.partida = texto ? JSON.parse(texto) : {};
    } catch { this.partida ??= {}; }
    if (!this.partida || typeof this.partida!=='object' || Array.isArray(this.partida)) this.partida={};
    if (this.partida.actual) {
      const e = this.partida.actual, peleaba = e.fase === 'combate';
      reanudarTorre(this.partida,data);
      this.interrumpida = peleaba && e.fase === 'puertas' && !data?.resultado;
      if (peleaba && e.fase === 'botin') e.ganancia = premiar(premioTorre(e.piso,configurarTorre(e).titulares));
      this.guardar();
    }
    if (this.interrumpida) this.aviso = 'Combate interrumpido. Puedes repetirlo, pero otra interrupción en esta planta contará como derrota.';
    this.mostrar();
  }

  guardar() {
    try { localStorage.setItem(CLAVE_TORRE,JSON.stringify(this.partida)); } catch { /* En memoria */ }
  }

  mostrar() { mostrarTorre(this); }
}
