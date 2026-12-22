// Pantalla de título: elegir modo.
import Phaser from 'phaser';
import { texto, boton, COL, HEX, marco, FUENTE_TITULO, nitidez, P_UI } from '../core/ui.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { musica, sfx } from '../core/sonido.js';
import { abrirOpcionesSonido } from '../core/opcionesSonido.js';
import { fondo, ambiente, entrada } from '../core/fondos.js';
import { icono } from '../core/iconos.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create({ pedirClic = false } = {}) {
    musica('titulo');
    entrada(this, 500);
    fondo(this, 'titulo', { ambiente: false });
    this.nubes();

    // El grupo de la portada, en la colina de las flores azules.
    [['stark_inicio', 742, 640], ['frieren_inicio', 880, 662], ['fern_inicio', 1018, 640]].forEach(([id, x, y], i) => {
      this.add.ellipse(x, y - 2, 96, 14, 0x1a2410, 0.4);
      const img = escalar(this.add.image(x, y, texturaDe(this, id)).setOrigin(0.5, 1), 12.8);
      this.tweens.add({ targets: img, scaleY: img.scaleY * 1.012, duration: 1500 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    ambiente(this, this.add.container(0, 0), 'petalos');

    this.logo(640, 82);

    this.menu = [];
    const modos = [
      ['Historia: tu gremio', 'Funda un gremio, haz crecer la aldea y gana la liga.', () => this.scene.start('Historia')],
      ['Viaje al norte', 'Cuatro eras hasta Aureole. El tiempo también viaja.', () => this.scene.start('Viaje')],
      ['Examen de magos', 'Forma un grupo y supera cinco pruebas seguidas.', () => this.scene.start('Examen')],
      ['Torre sin fin', 'Elige ruta, vence guardianes y reúne reliquias.', () => this.scene.start('Torre')],
      ['Desafío semanal', 'Cada lunes, cartas, rival y reglas nuevas.', () => this.scene.start('Semanal')],
      ['Batalla rápida', 'Un combate suelto o un duelo local con otra persona.', () => this.scene.start('Menu')],
    ];
    // Si hay una partida empezada, el botón lo dice
    const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
    const h = leer('gremio_historia'), v = leer('gremio_viaje'), x = leer('gremio_examen');
    const seguir = [];
    if (h?.nombre) { seguir[0] = true; modos[0][1] = `${h.nombre} · temporada ${h.temporada}, jornada ${Math.min((h.jornada || 0) + 1, 30)}/30.`; }
    if (v?.fase && v.fase !== 'fin') { seguir[1] = true; modos[1][1] = `Vas por la era ${(v.era || 0) + 1} de 4, año ${v.anos || 0} de viaje.`; }
    if (x?.fase && x.fase !== 'fin' && x.fase !== 'inicio') { seguir[2] = true; modos[2][1] = `Vas por la prueba ${Math.min((x.ronda || 0) + 1, 5)} de 5.`; }
    const torre = leer('gremio_torre')?.actual;
    if (torre && torre.fase !== 'fin') { seguir[3] = true; modos[3][1] = 'Planta ' + torre.piso + ' · quedan ' + torre.intentos + ' intentos.'; }
    const iconos = ['liga', 'farolillo', 'rayo', 'ruinas', 'temporada', 'espadas'];
    modos.forEach(([t, d, fn], i) => this.modo(i, t, d, fn, iconos[i], seguir[i]));

    this.menu.push(
      boton(this, 1010, 692, 200, 38, 'Aula de combate', () => this.scene.start('Aula'), { size: 16 }),
      boton(this, 1190, 692, 140, 38, 'Sonido', () => abrirOpcionesSonido(this), { size: 16 }),
      texto(this, 760, 692, 'Juego de fans sin ánimo de lucro · 0.7', 13, HEX.tenue).setOrigin(0.5));
    if (pedirClic) this.esperarClic(); else this.entrar();
  }

  /** Primera pulsación: abre el menú y deja que el navegador ponga la música. */
  esperarClic() {
    for (const o of this.menu) o.setVisible(false);
    const t = texto(this, 640, 560, 'Pulsa para empezar', 34, HEX.oro).setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const seguir = () => {
      this.input.off('pointerup', seguir); this.input.keyboard.off('keydown', seguir);
      if (!t.active) return;
      t.destroy(); sfx('ok');
      for (const o of this.menu) o.setVisible(true);
      this.entrar();
    };
    this.input.on('pointerup', seguir); this.input.keyboard.on('keydown', seguir);
  }

  /** Las placas entran una detrás de otra. */
  entrar() {
    this.menu.slice(0, 6).forEach((c, i) => {
      const x = c.x;
      c.setAlpha(0).setX(x - 60);
      this.tweens.add({ targets: c, alpha: 1, x, duration: 320, delay: 120 + i * 60, ease: 'Cubic.Out' });
    });
  }

  /** Placa de un modo de juego: hoja de pergamino con sello de cuero e icono. */
  modo(i, titulo, desc, fn, clave, empezado) {
    const w = 520, h = 80, x = 36 + w / 2, y = 206 + i * 91;
    const c = boton(this, x, y, w, h, '', fn, { fill: COL.cuero });
    const g = this.add.graphics();
    const pintar = (encima) => {
      g.clear();
      marco(g, -w / 2 + 70, -h / 2 + 6, w - 78, h - 12, encima ? 0xfbf0d4 : COL.panel, encima ? COL.oro : COL.borde);
    };
    pintar(false);
    c.addAt(g, 2);
    c.rect.on('pointerover', () => { pintar(true); this.tweens.add({ targets: c, x: x + 10, duration: 110 }); });
    c.rect.on('pointerout', () => { pintar(false); this.tweens.add({ targets: c, x, duration: 110 }); });
    c.add(this.add.image(-w / 2 + 38, 0, icono(this, clave)).setScale(1.5));
    c.add(texto(this, -w / 2 + 88, -27, titulo, 22, HEX.oro));
    c.add(texto(this, -w / 2 + 88, 3, desc, 15, HEX.tinta, { wordWrap: { width: w - 110 } }));
    if (empezado) c.add(texto(this, w / 2 - 22, -23, 'Continuar', 15, HEX.vida).setOrigin(1, 0));
    this.menu.push(c);
  }

  /** Rótulo del juego con relleno dorado y adornos. */
  logo(x, y) {
    const estilo = { fontFamily: FUENTE_TITULO, fontStyle: '700', fontSize: '78px', resolution: nitidez(), padding: { x: 10, y: 10 } };
    this.add.text(x, y + 7, 'Gremio de magos', { ...estilo, color: '#2a130a', stroke: '#2a130a', strokeThickness: 14 }).setOrigin(0.5).setAlpha(0.55);
    const t = this.add.text(x, y, 'Gremio de magos', { ...estilo, color: '#ffe7a8', stroke: '#3a1a0e', strokeThickness: 10 }).setOrigin(0.5);
    const d = t.context.createLinearGradient(0, 20, 0, 100);
    d.addColorStop(0, '#fff6d6'); d.addColorStop(0.48, '#ffd877'); d.addColorStop(0.52, '#e2a23c'); d.addColorStop(1, '#ffdf8e');
    t.setFill(d);
    const g = this.add.graphics(), P = P_UI, ax = Math.round(t.width / 2) - 20;
    for (const s of [-1, 1]) {
      // Línea con rombos y una flor azul a cada lado
      const r = (c, lx, ly, w, h) => g.fillStyle(c, 1).fillRect(s > 0 ? x + lx : x - lx - w, y + 56 + ly, w, h);
      r(0x2a130a, 20, -P, ax - 40, 4 * P); r(0xf2c764, 22, 0, ax - 44, P); r(0xa8702a, 22, P, ax - 44, P);
      r(0x2a130a, ax - 26, -4 * P, 10 * P, 10 * P); r(0x5f92e8, ax - 22, -2 * P, 6 * P, 6 * P); r(0xbfe0ff, ax - 22, -2 * P, 2 * P, 2 * P); r(0xffe08a, ax - 18, 0, 2 * P, 2 * P);
    }
    g.fillStyle(0x2a130a, 1).fillRect(x - 12, y + 48, 24, 20); g.fillStyle(0xf2c764, 1).fillRect(x - 8, y + 52, 16, 12); g.fillStyle(0x3f74c8, 1).fillRect(x - 4, y + 54, 8, 8);
  }

  /** Un par de estrellas fugaces de vez en cuando. */
  nubes() {
    const lanzar = () => {
      const x = Phaser.Math.Between(300, 1100), y = Phaser.Math.Between(30, 150);
      const e = this.add.rectangle(x, y, 4, 4, 0xffffff);
      this.tweens.add({ targets: e, x: x - 220, y: y + 90, alpha: 0, scaleX: 6, duration: 900, onComplete: () => e.destroy() });
    };
    this.time.addEvent({ delay: 5200, loop: true, callback: lanzar });
  }
}
