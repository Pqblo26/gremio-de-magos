// Pantalla de título: elegir modo.
import Phaser from 'phaser';
import { texto, boton, COL, HEX } from '../core/ui.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { musica } from '../core/sonido.js';
import { abrirOpcionesSonido } from '../core/opcionesSonido.js';
import { texturaPortada } from '../core/dibujoArena.js';
import { icono } from '../core/iconos.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    musica('titulo');
    this.add.image(0, 0, texturaPortada(this)).setOrigin(0).setScale(4);

    // El grupo de la portada.
    ['stark_inicio', 'frieren_inicio', 'fern_inicio'].forEach((id, i) => {
      escalar(this.add.image(520 + i * 120, 604 - (i === 1 ? 10 : 0), texturaDe(this, id)), 8);
    });

    texto(this, 640, 74, 'Gremio de magos', 72, HEX.oro, { stroke: '#000', strokeThickness: 6 }).setOrigin(0.5);
    texto(this, 640, 133, 'Prototipo · versión 0.5', 20, HEX.tenue).setOrigin(0.5);

    const modos = [
      ['Historia: tu gremio', 'Funda un gremio, recluta aventureros y compite en una liga de 30 jornadas.', () => this.scene.start('Historia')],
      ['Viaje al norte', 'Cuatro eras hasta Aureole. Tus compañeros envejecen y dejan recuerdos.', () => this.scene.start('Viaje')],
      ['Examen de magos', 'Forma un grupo y supera cinco pruebas. Ficha, entrena y copia hechizos.', () => this.scene.start('Examen')],
      ['Batalla rápida', 'Lucha contra el Halcón Gris o juega un duelo local por turnos con otra persona.', () => this.scene.start('Menu')],
      ['Desafío semanal', 'Elige cinco cartas prestadas. Cada lunes cambian la oferta, el rival y las reglas.', () => this.scene.start('Semanal')],
      ['Torre sin fin', 'Explora dos rutas, vence guardianes y reúne reliquias para batir tu récord.', () => this.scene.start('Torre')],
    ];
    // Si hay una partida empezada, el botón lo dice
    const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
    const h = leer('gremio_historia'), v = leer('gremio_viaje'), x = leer('gremio_examen');
    if (h?.nombre) modos[0][1] = `Continuar: ${h.nombre} · temporada ${h.temporada}, jornada ${Math.min((h.jornada || 0) + 1, 30)}/30.`;
    if (v?.fase && v.fase !== 'fin') modos[1][1] = `Continuar el viaje: era ${(v.era || 0) + 1}/4, año ${v.anos || 0}.`;
    if (x?.fase && x.fase !== 'fin' && x.fase !== 'inicio') modos[2][1] = `Continuar el examen: prueba ${Math.min((x.ronda || 0) + 1, 5)}/5.`;
    const torre = leer('gremio_torre')?.actual;
    if (torre && torre.fase !== 'fin') modos[5][1] = 'Continuar el ascenso · planta ' + torre.piso + ' · ' + torre.intentos + ' intentos.';
    const iconos = ['liga', 'farolillo', 'rayo', 'espadas', 'temporada', 'ruinas'];
    modos.forEach(([t, d, fn], i) => {
      const y = 224 + Math.floor(i / 2) * 114;
      const b = boton(this, 347 + (i % 2) * 586, y, 564, 100, '', fn, { fill: i === 0 ? 0x3a3218 : COL.panel2 });
      b.add(this.add.image(-232, 0, icono(this, iconos[i])).setScale(3));
      b.add(texto(this, -188, -36, t, 22, HEX.oro));
      b.add(texto(this, -188, -2, d, 15, HEX.tenue, { wordWrap: { width: 450 } }));
    });
    boton(this, 142, 40, 224, 40, 'Aula de combate', () => this.scene.start('Aula'), { size: 16 });
    boton(this, 1180, 40, 150, 40, 'Sonido', () => abrirOpcionesSonido(this), { size: 16 });
    texto(this, 640, 700, 'Juego de fans sin ánimo de lucro, en desarrollo.', 13, HEX.tenue).setOrigin(0.5, 1);
  }
}
