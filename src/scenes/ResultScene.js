// Resultado de la batalla.
import Phaser from 'phaser';
import { fondo, entrada } from '../core/fondos.js';
import { musica } from '../core/sonido.js';
import { registrarSemanal } from '../core/semanal.js';
import { mostrarResultado } from '../interfaz/resultado.js';
import { guardarPendiente } from '../core/pendiente.js';

export class ResultScene extends Phaser.Scene {
  constructor() { super('Result'); }

  create(d) {
    const gana = d.fin.ganador;
    entrada(this, 400);
    const LUGAR = { historia: 'liga', copa: 'liga', amistoso: 'liga', examen: 'examen', torre: 'torre', semanal: 'semanal', viaje: ['sur', 'bosque', 'paramo', 'nieve'][d.cfg.arena?.era] || 'sur' };
    fondo(this, LUGAR[d.cfg.modo] || 'patio', gana === 'L' ? { clima: 'petalos' } : {});
    const vuelta = this.datosVuelta(d, gana);
    if (vuelta) guardarPendiente(d.cfg.modo, vuelta);
    musica(gana === 'R' ? 'derrota' : 'victoria');
    const ir = (escena, datos) => () => this.scene.start(escena, datos), otra = () => this.scene.start('TurnBattle', d.cfg);
    const botones = {
      torre: [['Volver a la torre', ir('Torre', vuelta), 'ver']],
      semanal: [['Volver al desafío', ir('Semanal'), 'ver']],
      duelo: [['Revancha', otra, 'ver'], ['Elegir equipos', ir('Menu', { duelo: d.cfg.indices, local: d.cfg.local })]],
      amistoso: [['Calendario', ir('Historia', { amistoso: true, fecha: d.cfg.fecha }), 'ver'], ['Repetir amistoso', otra]],
      copa: [['Volver a la Copa', ir('Historia', vuelta), 'ver']],
      historia: [['Volver al gremio', ir('Historia', vuelta), 'ver']],
      viaje: [['Continuar el viaje', ir('Viaje', vuelta), 'ver']],
      examen: [['Continuar el examen', ir('Examen', vuelta), 'ver']],
    }[d.cfg.modo] || [['Revancha', ir(d.cfg.escena || 'Battle', d.cfg), 'ver'], ['Cambiar alineación', ir('Menu')]];
    mostrarResultado(this, d, botones, d.cfg.modo === 'semanal' ? registrarSemanal(d) : '');
  }

  /** Lo que necesita cada modo para cerrar el combate al volver. */
  datosVuelta(d, gana) {
    return {
      historia: { resultado: gana, stats: d.stats },
      copa: { eliminatoria: d.cfg.eliminatoria, copa: gana },
      viaje: { resultado: gana },
      examen: { resultado: gana },
      torre: { resultado: gana, rondas: d.rondas },
    }[d.cfg.modo];
  }
}
