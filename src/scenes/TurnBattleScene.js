// Combate 5v5 por turnos con menús (liga, historia y batalla rápida).
// Cada ronda eliges la acción de tus cinco magos; luego todo se resuelve por velocidad
// y la escena lo anima: pasos al frente, rayos, proyectiles, números de daño y KO.
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { texturaDe, texturaSello, escalar, esPng } from '../core/sprites.js';
import { texto, boton, barra, COL, HEX } from '../core/ui.js';
import { TurnBattle, MAX_RONDAS } from '../battle/TurnBattle.js';
import { multEscuela } from '../battle/rules.js';
import { musica, sfx } from '../core/sonido.js';

const SUELO = 300; // línea media de los pies en el escenario
const COLUMNAS = { L: [470, 330, 190], R: [810, 950, 1090] }; // x por fila (vanguardia, media, retaguardia)
const ALTO_PERSONAJE = 7; // escala de placeholder (14 px -> ~98 px)
const PANEL_Y = 520;
const ROL = { vanguardia: 'Vanguardia', media: 'Media', retaguardia: 'Retaguardia' };

export class TurnBattleScene extends Phaser.Scene {
  constructor() { super('TurnBattle'); }

  create(data) {
    this.cfg = { ...data, escena: 'TurnBattle' };
    musica('combate');
    const rival = data.rival || DATA.equipos.rivales.halcon_gris;
    this.b = new TurnBattle({
      simular: data.simular,
      L: { nombre: data.nombre || 'Tu gremio', cartas: data.titulares, formacion: data.formacion, mods: data.mods, bonus: data.bonus },
      R: { nombre: rival.nombre, cartas: rival.titulares, formacion: rival.formacion, mods: rival.mods },
    });
    window.__tb = this.b;
    this.vel = data.simular ? 3 : Number(localStorage.getItem('gremio_vel_turnos')) || 1;
    this.vivo = true;
    this.events.once('shutdown', () => { this.vivo = false; });
    this.modo = 'inicio';
    this.acciones = new Map();
    this.vis = new Map(); // vida mostrada (se anima golpe a golpe)

    this.dibujarEscenario();
    this.crearUnidades();
    this.crearHUD();
    this.crearPanel();
    this.capaFx = this.add.layer().setDepth(30);
    this.input.keyboard.on('keydown', (e) => this.tecla(e.key));

    this.cartel(data.simular ? 'Simulación' : '¡Que empiece el combate!', 1100).then(() => this.empezarRonda());
  }

  // ===================== Utilidades de animación =====================
  tw(cfg) {
    return new Promise((r) => {
      if (!this.vivo) return r();
      this.tweens.add({ ...cfg, duration: (cfg.duration || 300) / this.vel, delay: (cfg.delay || 0) / this.vel, onComplete: () => r() });
    });
  }

  esperar(ms) { return new Promise((r) => (this.vivo ? this.time.delayedCall(ms / this.vel, r) : r())); }

  async cartel(s, ms = 900, color = HEX.oro) {
    const t = texto(this, 640, 250, s, 44, color, { stroke: '#000', strokeThickness: 7, align: 'center' }).setOrigin(0.5).setDepth(60).setAlpha(0).setScale(0.8);
    await this.tw({ targets: t, alpha: 1, scale: 1, duration: 220, ease: 'Back.Out' });
    await this.esperar(ms);
    await this.tw({ targets: t, alpha: 0, y: 230, duration: 220 });
    t.destroy();
  }

  // ===================== Escenario =====================
  dibujarEscenario() {
    const g = this.add.graphics().setDepth(0);
    // Cielo al atardecer
    g.fillGradientStyle(0x1b1838, 0x1b1838, 0x45324f, 0x45324f, 1).fillRect(0, 0, 1280, 170);
    for (let i = 0; i < 46; i++) {
      const x = (i * 281) % 1280, y = (i * 97) % 110;
      g.fillStyle(0xfff4d0, 0.25 + ((i * 7) % 5) * 0.1).fillRect(x, y, 2, 2);
    }
    // Público: siluetas en las gradas
    g.fillStyle(0x221d2e, 1).fillRect(0, 118, 1280, 52);
    for (let i = 0; i < 90; i++) {
      const x = 8 + i * 14.2 + ((i * 37) % 6), y = 128 + ((i * 53) % 3) * 9;
      const col = [0x3a3148, 0x463a55, 0x2f2a3d, 0x52415e][i % 4];
      g.fillStyle(col, 1).fillCircle(x, y, 5).fillRect(x - 6, y + 4, 12, 12);
    }
    // Muro de la arena con sillares
    g.fillStyle(0x4a4356, 1).fillRect(0, 160, 1280, 70);
    g.fillStyle(0x3b3546, 1).fillRect(0, 222, 1280, 10);
    for (let fy = 0; fy < 3; fy++) {
      const off = fy % 2 ? 40 : 0;
      for (let fx = -off; fx < 1280; fx += 80) {
        g.fillStyle([0x544c61, 0x4f4759, 0x585066][(fx / 80 + fy) & 1 ? 1 : (fy % 3)], 1).fillRect(fx + 2, 162 + fy * 20, 76, 17);
      }
    }
    // Estandartes de cada gremio
    for (const [x, col] of [[140, 0x4d6fd0], [330, 0x4d6fd0], [950, 0xc0504f], [1140, 0xc0504f]]) {
      g.fillStyle(0x1e1a26, 1).fillRect(x - 24, 156, 48, 4);
      g.fillStyle(col, 1).fillRect(x - 20, 160, 40, 56);
      g.fillTriangle(x - 20, 216, x + 20, 216, x, 232);
      g.fillStyle(0xe8bd5e, 1).fillRect(x - 20, 166, 40, 3);
      g.fillStyle(0xe8bd5e, 0.9).fillCircle(x, 190, 7);
    }
    // Puerta central
    g.fillStyle(0x221d2b, 1).fillRect(600, 172, 80, 58);
    g.fillCircle(640, 174, 40);
    g.fillStyle(0x2e2738, 1).fillRect(610, 186, 60, 44);
    // Suelo de arena con perspectiva
    g.fillGradientStyle(0x6b5d55, 0x6b5d55, 0x8c7a66, 0x8c7a66, 1).fillRect(0, 232, 1280, PANEL_Y - 232);
    for (let i = 0; i < 9; i++) {
      const y = 240 + i * i * 3.6;
      g.lineStyle(1, 0x5c4f49, 0.35).lineBetween(0, y, 1280, y);
    }
    for (let i = -8; i <= 8; i++) g.lineStyle(1, 0x5c4f49, 0.22).lineBetween(640 + i * 60, 232, 640 + i * 190, PANEL_Y);
    // Círculo rúnico aplastado en el centro
    g.lineStyle(3, 0xe8bd5e, 0.35).strokeEllipse(640, 390, 300, 90);
    g.lineStyle(2, 0xe8bd5e, 0.25).strokeEllipse(640, 390, 240, 70);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillStyle(0xe8bd5e, 0.35).fillRect(640 + Math.cos(a) * 135 - 3, 390 + Math.sin(a) * 40 - 2, 6, 4);
    }
    // Piedrecitas y flores
    for (let i = 0; i < 60; i++) {
      const x = (i * 211) % 1280, y = 250 + ((i * 131) % (PANEL_Y - 260));
      g.fillStyle([0x5a4c46, 0x9a8a75, 0xf2a6c8, 0x7aa86a][i % 4], 0.6).fillRect(x, y, 3, 2);
    }
    // Antorchas con llama animada
    for (const x of [40, 600, 680, 1240]) {
      g.fillStyle(0x1e1b26, 1).fillRect(x - 4, 196, 8, 22);
      const llama = this.add.ellipse(x, 190, 12, 18, 0xffa040).setDepth(1);
      const brillo = this.add.circle(x, 190, 28, 0xffa040, 0.12).setDepth(1);
      this.tweens.add({ targets: [llama, brillo], scaleY: 1.25, scaleX: 0.85, yoyo: true, repeat: -1, duration: 220 + (x % 7) * 30 });
    }
  }

  // ===================== Unidades =====================
  posiciones() {
    const pos = new Map();
    for (const lado of ['L', 'R']) {
      for (let fila = 0; fila < 3; fila++) {
        const grupo = this.b.unidades.filter((u) => u.equipo === lado && u.fila === fila).sort((a, b) => a.y - b.y);
        const n = grupo.length;
        grupo.forEach((u, i) => {
          const y = [[370], [310, 440], [265, 370, 475]][Math.min(n, 3) - 1][i] ?? 370;
          // Con tres en la misma fila, el del centro se adelanta un poco para que no se tapen.
          const dx = (lado === 'L' ? -1 : 1) * ((y - 370) * 0.12 + (n === 3 && i === 1 ? -36 : 0));
          pos.set(u, { x: COLUMNAS[lado][fila] + dx, y });
        });
      }
    }
    return pos;
  }

  crearUnidades() {
    const pos = this.posiciones();
    this.vista = new Map();
    for (const u of this.b.unidades) {
      const p = pos.get(u);
      const key = texturaDe(this, u.id);
      const sombra = this.add.ellipse(p.x, p.y, 70, 16, 0x000000, 0.35).setDepth(p.y / 100 + 2);
      const aura = this.add.ellipse(p.x, p.y, 90, 24, 0xe8bd5e, 0).setDepth(p.y / 100 + 2);
      const img = escalar(this.add.image(p.x, p.y + 4, key), ALTO_PERSONAJE).setOrigin(0.5, 1).setDepth(p.y / 100 + 3);
      if (u.equipo === 'R' && esPng(key)) img.setFlipX(true);
      img.setInteractive({ useHandCursor: true, pixelPerfect: false });
      img.on('pointerdown', () => this.clicUnidad(u));
      img.on('pointerover', () => this.info(u));
      img.on('pointerout', () => this.info(null));
      const barras = this.add.graphics().setDepth(p.y / 100 + 4);
      const estado = texto(this, p.x, p.y + 22, '', 12, HEX.tenue, { stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(p.y / 100 + 4);
      // Respiración: pequeño balanceo en reposo
      const escala = img.scaleY;
      const resp = this.tweens.add({ targets: img, scaleY: escala * 1.025, yoyo: true, repeat: -1, duration: 900 + (u.uid % 5) * 90, ease: 'Sine.InOut' });
      this.vista.set(u, { img, sombra, aura, barras, estado, x: p.x, y: p.y, resp, escala });
      this.vis.set(u, u.vida);
    }
    // Sellos: cristales flotando al fondo de cada bando
    this.vistaSello = {};
    for (const lado of ['L', 'R']) {
      const s = this.b.sellos[lado];
      const x = lado === 'L' ? 62 : 1218, y = 330;
      const glow = this.add.ellipse(x, y + 72, 90, 22, lado === 'L' ? 0x6f9cff : 0xee6b6b, 0.25).setDepth(5);
      const img = this.add.image(x, y, texturaSello(this, lado)).setScale(7).setDepth(5);
      this.tweens.add({ targets: img, y: y - 10, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.InOut' });
      const barras = this.add.graphics().setDepth(6);
      const etiqueta = texto(this, x, y + 86, '', 12, HEX.tenue, { stroke: '#000', strokeThickness: 3, align: 'center' }).setOrigin(0.5, 0).setDepth(6);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => this.clicUnidad(s));
      img.on('pointerover', () => this.info(s));
      img.on('pointerout', () => this.info(null));
      this.vistaSello[lado] = { img, glow, barras, etiqueta, x, y };
      this.vis.set(s, s.vida);
    }
    this.flechaTurno = texto(this, 0, 0, '▼', 26, HEX.oro, { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(25).setVisible(false);
    this.tweens.add({ targets: this.flechaTurno, scaleY: 0.8, yoyo: true, repeat: -1, duration: 350 });
    this.marcasObjetivo = [];
    this.refrescarUnidades();
  }

  vistaDe(u) { return u.sello ? this.vistaSello[u.equipo] : this.vista.get(u); }

  refrescarUnidades() {
    for (const [u, v] of this.vista) {
      const vida = this.vis.get(u);
      v.barras.clear();
      if (u.ko && vida <= 0) { v.estado.setText(''); continue; }
      const w = 64, x = v.x - w / 2, y = v.y + 12;
      barra(v.barras, x, y, w, 6, vida / u.vidaMax, u.equipo === 'L' ? COL.vida : 0xe07a5f);
      if (u.escudo > 0) v.barras.fillStyle(0x9fd0f0, 1).fillRect(x, y - 3, Math.min(w, (u.escudo / u.vidaMax) * w), 2);
      const marcas = [];
      if (u.oculto) marcas.push(`Oculto ×${1 + 0.5 * u.cargas}`);
      if (u.aturdido > 0) marcas.push('Aturdido');
      if (u.defBuff > 0) marcas.push('Def+');
      if (u.velBuff > 0) marcas.push('Vel+');
      if (u.lento > 0) marcas.push('Lento');
      if (u.debil > 0) marcas.push('Débil');
      v.estado.setText(marcas.join(' · '));
      v.img.setAlpha(u.oculto ? 0.55 : 1);
    }
    for (const lado of ['L', 'R']) {
      const s = this.b.sellos[lado], v = this.vistaSello[lado];
      v.barras.clear();
      barra(v.barras, v.x - 44, v.y + 76, 88, 7, this.vis.get(s) / s.max, lado === 'L' ? 0x6f9cff : 0xee6b6b);
      const exp = this.b.selloExpuesto(lado);
      v.etiqueta.setText(exp ? '¡Expuesto!' : 'Sello').setColor(exp ? HEX.mal : HEX.tenue);
    }
  }

  // ===================== HUD superior =====================
  crearHUD() {
    const b = this.b;
    this.hud = this.add.graphics().setDepth(20);
    this.hud.fillStyle(0x0d1124, 0.85).fillRect(0, 0, 1280, 60);
    this.hud.lineStyle(2, COL.borde, 1).lineBetween(0, 60, 1280, 60);
    texto(this, 24, 6, b.equipos.L.nombre, 20, '#9fc4ff').setDepth(21);
    texto(this, 1256, 6, b.equipos.R.nombre, 20, '#ff9c9c').setOrigin(1, 0).setDepth(21);
    texto(this, 24, 36, 'Resonancia', 12, HEX.tenue).setDepth(21);
    texto(this, 1256, 36, 'Resonancia', 12, HEX.tenue).setOrigin(1, 0).setDepth(21);
    this.tRonda = texto(this, 640, 4, '', 26, HEX.oro).setOrigin(0.5, 0).setDepth(21);
    this.tLog = texto(this, 640, 66, '', 16, HEX.tinta, { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(21);
    this.hudDin = this.add.graphics().setDepth(21);
    this.ordenIconos = [];
    this.refrescarHUD();
  }

  refrescarHUD() {
    const b = this.b, g = this.hudDin;
    g.clear();
    barra(g, 108, 40, 220, 8, b.resonancia.L / 100, b.resonancia.L >= 100 ? COL.oro : 0xb59a5a);
    barra(g, 952, 40, 220, 8, b.resonancia.R / 100, b.resonancia.R >= 100 ? COL.oro : 0xb59a5a);
    this.tRonda.setText(`Ronda ${Math.min(this.rondaActual || b.ronda, MAX_RONDAS)} / ${MAX_RONDAS}`);
    // Orden previsto: por velocidad
    for (const o of this.ordenIconos) o.destroy();
    this.ordenIconos = [];
    const orden = b.unidades.filter((u) => !u.ko).sort((a, c) => c.velocidad * (c.velBuff > 0 ? 1.3 : 1) * (c.lento > 0 ? 0.7 : 1) - a.velocidad * (a.velBuff > 0 ? 1.3 : 1) * (a.lento > 0 ? 0.7 : 1));
    const x0 = 640 - (orden.length * 30) / 2 + 15;
    orden.forEach((u, i) => {
      const x = x0 + i * 30;
      const marco = this.add.rectangle(x, 46, 26, 22, u.equipo === 'L' ? 0x2a3f7a : 0x6a2a32).setStrokeStyle(1, u.equipo === 'L' ? 0x9fc4ff : 0xff9c9c).setDepth(21);
      const ic = escalar(this.add.image(x, 52, texturaDe(this, u.id)), 1.5).setOrigin(0.5, 1).setDepth(22);
      ic.setCrop(0, 0, ic.width, ic.height * 0.55);
      if (u.equipo === 'R' && esPng(ic.texture.key)) ic.setFlipX(true);
      this.ordenIconos.push(marco, ic);
    });
    if (orden.length) this.ordenIconos.push(texto(this, x0 - 24, 38, 'Orden', 11, HEX.tenue).setOrigin(1, 0).setDepth(21));
  }

  log(s, color = HEX.tinta) { this.tLog.setText(s).setColor(color); }

  // ===================== Panel inferior =====================
  crearPanel() {
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(0x0d1124, 0.97).fillRect(0, PANEL_Y, 1280, 720 - PANEL_Y);
    g.lineStyle(2, COL.oro, 0.7).lineBetween(0, PANEL_Y, 1280, PANEL_Y);
    g.fillStyle(COL.panel, 1).fillRoundedRect(10, PANEL_Y + 10, 560, 180, 8);
    g.lineStyle(2, COL.borde, 1).strokeRoundedRect(10, PANEL_Y + 10, 560, 180, 8);
    g.fillStyle(COL.panel, 1).fillRoundedRect(580, PANEL_Y + 10, 340, 180, 8);
    g.lineStyle(2, COL.borde, 1).strokeRoundedRect(580, PANEL_Y + 10, 340, 180, 8);
    g.fillStyle(COL.panel2, 1).fillRoundedRect(930, PANEL_Y + 10, 340, 130, 8);
    g.lineStyle(2, COL.borde, 1).strokeRoundedRect(930, PANEL_Y + 10, 340, 130, 8);
    this.grupo = this.add.graphics().setDepth(21);
    this.filas = this.b.unidades.filter((u) => u.equipo === 'L').map((u, i) => {
      const y = PANEL_Y + 20 + i * 34;
      return {
        u, y,
        nombre: texto(this, 46, y, u.carta.nombre, 15, HEX.tinta).setDepth(22),
        rol: texto(this, 46, y + 17, ROL[u.rol], 11, HEX.tenue).setDepth(22),
        cifras: texto(this, 318, y + 1, '', 11, HEX.tenue).setDepth(22),
        accion: texto(this, 410, y + 7, '', 12, HEX.oro, { wordWrap: { width: 156 } }).setDepth(22),
        mini: escalar(this.add.image(28, y + 28, texturaDe(this, u.id)), 1.9).setOrigin(0.5, 1).setDepth(22),
      };
    });
    for (const f of this.filas) f.mini.setCrop(0, 0, f.mini.width, f.mini.height * 0.7);
    this.tMenuTitulo = texto(this, 596, PANEL_Y + 16, '', 14, HEX.tenue).setDepth(22);
    this.opciones = [];
    this.tDesc = texto(this, 946, PANEL_Y + 20, '', 14, HEX.tinta, { wordWrap: { width: 310 }, lineSpacing: 4 }).setDepth(22);
    this.tInfo = texto(this, 946, PANEL_Y + 100, '', 12, HEX.tenue, { wordWrap: { width: 310 } }).setDepth(22);
    this.bAuto = boton(this, 1015, PANEL_Y + 166, 160, 40, 'Turno automático', () => this.turnoAuto(), { size: 13 }).setDepth(22);
    this.bVel = boton(this, 1190, PANEL_Y + 166, 150, 40, `Velocidad ×${this.vel}`, () => {
      this.vel = this.vel === 1 ? 2 : this.vel === 2 ? 3 : 1;
      this.bVel.label.setText(`Velocidad ×${this.vel}`);
      if (!this.cfg.simular) localStorage.setItem('gremio_vel_turnos', String(this.vel));
    }, { size: 13 }).setDepth(22);
    if (this.cfg.simular) this.bAuto.setActivo(false);
    this.refrescarGrupo();
  }

  refrescarGrupo() {
    const g = this.grupo;
    g.clear();
    for (const f of this.filas) {
      const u = f.u, vida = this.vis.get(u);
      if (this.actual === u) {
        g.fillStyle(0x3a3218, 1).fillRoundedRect(16, f.y - 3, 548, 33, 5);
        g.lineStyle(1, COL.oro, 1).strokeRoundedRect(16, f.y - 3, 548, 33, 5);
      }
      barra(g, 160, f.y + 3, 150, 9, vida / u.vidaMax, vida / u.vidaMax < 0.3 ? COL.mal : COL.vida);
      barra(g, 160, f.y + 16, 150, 6, u.mana / u.manaMax, u.oculto ? 0x45507f : COL.mana);
      f.cifras.setText(`${Math.max(0, Math.round(vida))}\n${Math.round(u.mana)}`).setLineSpacing(-3);
      f.nombre.setColor(u.ko ? '#666c88' : HEX.tinta);
      f.mini.setAlpha(u.ko ? 0.35 : 1);
      const acc = this.acciones.get(u.uid);
      f.accion.setText(u.ko ? 'Fuera de combate' : acc ? this.resumenAccion(u, acc) : '');
      f.accion.setColor(u.ko ? '#666c88' : HEX.oro);
    }
  }

  resumenAccion(u, acc) {
    const nombre = acc.tipo === 'basico' ? 'Ataque' : acc.tipo === 'ocultar' ? 'Ocultar maná' : acc.tipo === 'defender' ? 'Defender'
      : this.b.habilidad(u, acc).nombre;
    const o = acc.objetivo;
    return o ? `${nombre} → ${o.sello ? 'Sello' : o.carta.nombre}` : nombre;
  }

  // ===================== Menús =====================
  /** items: [{ label, sub, ok, desc, run }] */
  lista(titulo, items) {
    for (const o of this.opciones) { o.t.destroy(); o.s?.destroy(); o.z.destroy(); }
    this.tMenuTitulo.setText(titulo);
    this.items = items;
    this.opciones = items.map((it, i) => {
      const y = PANEL_Y + 40 + i * 25;
      const z = this.add.rectangle(750, y + 10, 324, 24, 0xffffff, 0.001).setDepth(22).setInteractive({ useHandCursor: true });
      z.on('pointerover', () => { this.cursor = i; this.pintarLista(); });
      z.on('pointerdown', () => { this.cursor = i; this.confirmar(); });
      const t = texto(this, 616, y, it.label, 16, it.ok === false ? '#5c6385' : HEX.tinta).setDepth(23);
      const s = it.sub ? texto(this, 904, y + 2, it.sub, 12, it.ok === false ? '#5c6385' : HEX.tenue).setOrigin(1, 0).setDepth(23) : null;
      return { t, s, z };
    });
    if (!this.cursorFlecha) this.cursorFlecha = texto(this, 596, 0, '▶', 15, HEX.oro).setDepth(23);
    this.cursorFlecha.setVisible(items.length > 0);
    this.cursor = Math.max(0, items.findIndex((it) => it.ok !== false));
    this.pintarLista();
  }

  pintarLista() {
    const it = this.items?.[this.cursor];
    if (!it) { this.tDesc.setText(''); return; }
    this.cursorFlecha.setY(PANEL_Y + 41 + this.cursor * 25);
    this.opciones.forEach((o, i) => o.t.setColor(this.items[i].ok === false ? '#5c6385' : i === this.cursor ? HEX.oro : HEX.tinta));
    this.tDesc.setText(it.desc || '');
  }

  confirmar() {
    if (this.modo === 'objetivo') { this.elegirObjetivo(this.objetivos[this.cursorObj]); return; }
    const it = this.items?.[this.cursor];
    if (!it || it.ok === false) return;
    sfx(it.label?.startsWith('«') ? 'atras' : 'ok');
    it.run();
  }

  tecla(k) {
    if (this.modo === 'objetivo') {
      if (['ArrowLeft', 'ArrowUp'].includes(k)) this.moverObjetivo(-1);
      else if (['ArrowRight', 'ArrowDown'].includes(k)) this.moverObjetivo(1);
      else if (k === 'Enter' || k === ' ') this.confirmar();
      else if (k === 'Escape' || k === 'Backspace') this.volver();
      return;
    }
    if (!['menu', 'hechizos'].includes(this.modo) || !this.items) return;
    if (k === 'ArrowUp' || k === 'ArrowDown') {
      const d = k === 'ArrowUp' ? -1 : 1;
      for (let n = 0; n < this.items.length; n++) {
        this.cursor = (this.cursor + d + this.items.length) % this.items.length;
        if (this.items[this.cursor].ok !== false) break;
      }
      sfx('menu');
      this.pintarLista();
    } else if (k === 'Enter' || k === ' ') this.confirmar();
    else if (k === 'Escape' || k === 'Backspace') this.volver();
    else if (/^[1-9]$/.test(k)) { const i = Number(k) - 1; if (this.items[i]) { this.cursor = i; this.confirmar(); } }
  }

  // ===================== Flujo de la ronda =====================
  empezarRonda() {
    if (!this.vivo) return;
    this.rondaActual = this.b.ronda;
    this.acciones = new Map();
    for (const u of this.b.unidades) this.vis.set(u, u.vida);
    for (const s of Object.values(this.b.sellos)) this.vis.set(s, s.vida);
    this.refrescarHUD();
    this.refrescarUnidades();
    if (this.cfg.simular) { this.log('Simulación: los dos gremios juegan solos', HEX.tenue); this.resolver(); return; }
    this.log('Elige la acción de cada mago', HEX.tenue);
    this.pendientes = this.b.aliados('L');
    this.idx = 0;
    this.siguienteEleccion();
  }

  siguienteEleccion() {
    while (this.idx < this.pendientes.length && this.pendientes[this.idx].aturdido > 0) {
      this.acciones.set(this.pendientes[this.idx].uid, { tipo: 'defender' });
      this.idx++;
    }
    if (this.idx >= this.pendientes.length) { this.resolver(); return; }
    this.actual = this.pendientes[this.idx];
    this.menuPrincipal();
  }

  marcarActual() {
    const u = this.actual;
    for (const [w, v] of this.vista) v.aura.setFillStyle(0xe8bd5e, w === u ? 0.35 : 0);
    if (u) {
      const v = this.vista.get(u);
      this.flechaTurno.setPosition(v.x, v.y - v.img.displayHeight - 4).setVisible(true);
    } else this.flechaTurno.setVisible(false);
    this.refrescarGrupo();
  }

  menuPrincipal() {
    this.modo = 'menu';
    const u = this.actual, b = this.b;
    this.marcarActual();
    this.info(u);
    const firma = u.carta.firma && DATA.habilidades[u.carta.firma];
    const firmaYa = [...this.acciones.values()].some((a) => a.tipo === 'firma');
    const okFirma = firma && b.puedeUsar(u, { tipo: 'firma' }) && !firmaYa;
    const melee = u.carta.basico === 'melee';
    this.lista(`${u.carta.nombre} · ¿qué hace?`, [
      { label: 'Atacar', desc: melee ? 'Golpe cuerpo a cuerpo: solo alcanza a la primera fila enemiga.' : 'Proyectil mágico básico: alcanza a cualquier enemigo visible.', run: () => this.pedirObjetivo({ tipo: 'basico' }) },
      { label: 'Hechizos', sub: `${Math.round(u.mana)} maná`, desc: 'Las tres técnicas del personaje. Gastan maná y necesitan recargarse.', run: () => this.menuHechizos() },
      { label: firma ? `Firma: ${firma.nombre}` : 'Sin técnica firma', sub: firma ? `${Math.floor(b.resonancia.L)}/100` : '', ok: !!okFirma,
        desc: firma ? `${firma.desc || ''}\nNecesita la resonancia del gremio llena. Solo una firma por ronda.` : 'Este personaje no tiene técnica firma.', run: () => this.pedirObjetivo({ tipo: 'firma' }) },
      { label: u.oculto ? 'Seguir oculto' : 'Ocultar maná', ok: !u.oculto, desc: 'Escondes tu maná: recuperas maná más rápido y tu próximo hechizo hace +50 % por cada ronda oculto (máx. 3). Si te golpean, se rompe.', run: () => this.fijar({ tipo: 'ocultar' }) },
      { label: 'Defender', desc: 'Reduce mucho el daño recibido esta ronda y recupera 10 de maná.', run: () => this.fijar({ tipo: 'defender' }) },
      ...(this.idx > 0 ? [{ label: '« Volver', desc: 'Cambiar la acción del mago anterior.', run: () => this.volver() }] : []),
    ]);
  }

  menuHechizos() {
    this.modo = 'hechizos';
    const u = this.actual, b = this.b;
    const items = u.carta.habilidades.map((id, i) => {
      const h = DATA.habilidades[id];
      const acc = { tipo: 'hab', i };
      const coste = b.coste(u, h);
      const ok = b.puedeUsar(u, acc);
      const rec = Math.floor(h.cd / 3);
      const sub = u.cds[i] > 0 ? `recarga ${u.cds[i]} r.` : `${coste} maná`;
      const efect = this.mejorEficacia(u, h);
      return { label: `${i + 1}. ${h.nombre}`, sub, ok, desc: `${h.desc || ''}\nCoste ${coste} maná · ${rec ? `recarga ${rec} ronda${rec > 1 ? 's' : ''}` : 'se puede usar cada ronda'}${efect}`, run: () => this.pedirObjetivo(acc) };
    });
    items.push({ label: '« Volver', desc: '', run: () => this.menuPrincipal() });
    this.lista(`${u.carta.nombre} · hechizos`, items);
  }

  mejorEficacia(u, h) {
    if (!['beam', 'bolt', 'area', 'dash', 'strike'].includes(h.tipo)) return '';
    const fuertes = this.b.enemigos('L').filter((e) => multEscuela(u.carta.escuela, e.carta.escuela) > 1).map((e) => e.carta.nombre);
    return fuertes.length ? `\nEficaz contra: ${fuertes.join(', ')}` : '';
  }

  pedirObjetivo(acc) {
    const u = this.actual, b = this.b;
    const tipo = b.apunta(u, acc);
    if (tipo === 'nadie') { this.fijar(acc); return; }
    this.accPendiente = acc;
    this.objetivos = tipo === 'aliado' ? b.aliados('L') : b.objetivosValidos(u, acc);
    if (!this.objetivos.length) { this.fijar(acc); return; }
    this.modo = 'objetivo';
    // Por defecto, el mejor objetivo según la IA (o el aliado más herido).
    const sugerido = tipo === 'aliado' ? this.objetivos.slice().sort((a, c) => a.vida / a.vidaMax - c.vida / c.vidaMax)[0] : b.mejorObjetivo(u, acc);
    this.cursorObj = Math.max(0, this.objetivos.indexOf(sugerido));
    this.lista(tipo === 'aliado' ? 'Elige a qué aliado' : 'Elige el objetivo', [
      { label: 'Haz clic en el objetivo', ok: false, desc: '' },
      { label: '« Cancelar', run: () => this.volver() },
    ]);
    this.cursor = 1;
    this.pintarLista();
    this.tDesc.setText('Flechas para cambiar, Intro para confirmar. También puedes hacer clic en el personaje.');
    this.pintarObjetivos();
  }

  pintarObjetivos() {
    for (const m of this.marcasObjetivo) m.destroy();
    this.marcasObjetivo = [];
    if (this.modo !== 'objetivo') return;
    this.objetivos.forEach((o, i) => {
      const v = this.vistaDe(o);
      const alto = o.sello ? 50 : v.img.displayHeight;
      const sel = i === this.cursorObj;
      const m = texto(this, v.x, v.y - alto - (sel ? 6 : 0), sel ? '▼' : '▽', sel ? 30 : 18, o.equipo === 'L' ? HEX.vida : HEX.mal, { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(26);
      if (sel) this.tweens.add({ targets: m, y: m.y - 8, yoyo: true, repeat: -1, duration: 300 });
      this.marcasObjetivo.push(m);
    });
    const o = this.objetivos[this.cursorObj];
    this.info(o);
    if (o && !o.sello && o.equipo === 'R' && this.accPendiente) {
      const h = this.b.habilidad(this.actual, this.accPendiente);
      const m = multEscuela(this.actual.carta.escuela, o.carta.escuela);
      if ((h || this.accPendiente.tipo === 'basico') && m !== 1) this.tInfo.setText(`${this.tInfo.text}\n${m > 1 ? '¡Ventaja de escuela!' : 'Desventaja de escuela'}`);
    }
  }

  moverObjetivo(d) {
    this.cursorObj = (this.cursorObj + d + this.objetivos.length) % this.objetivos.length;
    sfx('menu');
    this.pintarObjetivos();
  }

  clicUnidad(o) {
    if (this.modo !== 'objetivo') return;
    const i = this.objetivos.indexOf(o);
    if (i >= 0) this.elegirObjetivo(o);
  }

  elegirObjetivo(o) {
    if (!o) return;
    sfx('ok');
    this.fijar({ ...this.accPendiente, objetivo: o });
  }

  fijar(acc) {
    this.acciones.set(this.actual.uid, acc);
    this.modo = 'menu';
    this.pintarObjetivos();
    this.idx++;
    this.siguienteEleccion();
  }

  volver() {
    if (this.modo === 'objetivo') { this.modo = 'menu'; this.pintarObjetivos(); this.accPendiente?.tipo === 'hab' ? this.menuHechizos() : this.menuPrincipal(); return; }
    if (this.modo === 'hechizos') { this.menuPrincipal(); return; }
    // Volver al mago anterior (saltando aturdidos)
    let j = this.idx - 1;
    while (j >= 0 && this.pendientes[j].aturdido > 0) j--;
    if (j < 0) return;
    for (let k = j; k < this.pendientes.length; k++) this.acciones.delete(this.pendientes[k].uid);
    this.idx = j;
    this.siguienteEleccion();
  }

  turnoAuto() {
    if (!['menu', 'hechizos', 'objetivo'].includes(this.modo)) return;
    for (let k = this.idx; k < this.pendientes.length; k++) {
      const u = this.pendientes[k];
      if (!this.acciones.has(u.uid)) this.acciones.set(u.uid, this.b.decidirIA(u));
    }
    this.modo = 'menu';
    this.pintarObjetivos();
    this.idx = this.pendientes.length;
    this.siguienteEleccion();
  }

  info(o) {
    if (!o) { this.tInfo?.setText(this.actual && this.modo !== 'objetivo' ? this.textoInfo(this.actual) : ''); return; }
    this.tInfo.setText(this.textoInfo(o));
  }

  textoInfo(o) {
    if (o.sello) return `Sello de ${this.b.equipos[o.equipo].nombre}: ${Math.round(this.vis.get(o))}/${o.max}${this.b.selloExpuesto(o.equipo) ? ' · expuesto, se puede atacar' : ' · protegido por la vanguardia'}`;
    const esc = DATA.escuelas.escuelas[o.carta.escuela];
    return `${o.carta.nombre} · ${esc?.nombre || ''} · ${ROL[o.rol]}${o.nivel ? ` · nv ${o.nivel}` : ''}\nVida ${Math.max(0, Math.round(this.vis.get(o)))}/${o.vidaMax} · Maná ${Math.round(o.mana)} · Vel ${o.velocidad}`;
  }

  // ===================== Resolución animada =====================
  async resolver() {
    this.modo = 'animando';
    this.actual = null;
    this.marcarActual();
    this.lista('', []);
    this.tDesc.setText('');
    this.tInfo.setText('');
    this.b.accionesIA('R', this.acciones);
    if (this.cfg.simular) this.b.accionesIA('L', this.acciones);
    this.refrescarGrupo();
    const eventos = this.b.resolverRonda(this.acciones);
    for (const e of eventos) {
      if (!this.vivo) return;
      await this.animarEvento(e);
    }
    if (!this.vivo) return;
    // Fin de ronda: sincronizar con el modelo (regeneración, estados, etc.)
    this.acciones = new Map();
    for (const u of this.b.unidades) this.vis.set(u, u.vida);
    this.refrescarUnidades();
    this.refrescarGrupo();
    this.refrescarHUD();
    if (this.b.fin) { await this.terminar(); return; }
    await this.esperar(250);
    this.empezarRonda();
  }

  async animarEvento(e) {
    const u = e.u, v = this.vista.get(u);
    const nombre = u.carta.nombre;
    const col = u.equipo === 'L' ? '#9fc4ff' : '#ff9c9c';
    if (e.tipo === 'aturdido') { this.log(`${nombre} está aturdido y pierde el turno`, col); await this.flotar(v.x, v.y - v.img.displayHeight, '✦ Aturdido ✦', '#f6e27a'); return; }
    if (e.tipo === 'ocultar') {
      this.log(`${nombre} oculta su maná`, col);
      sfx('ocultar');
      this.burbuja(v, 0x8a6fd0);
      await this.tw({ targets: v.img, alpha: 0.55, duration: 400 });
      this.refrescarUnidades();
      return;
    }
    if (e.tipo === 'defender') { this.log(`${nombre} se pone en guardia`, col); sfx('escudo'); this.burbuja(v, 0x6f9cff); await this.flotar(v.x, v.y - v.img.displayHeight, 'Defensa', HEX.hielo); return; }
    if (e.tipo === 'liberar') {
      this.log(`¡${nombre} libera el maná oculto! ×${e.m}`, HEX.oro);
      v.img.setAlpha(1);
      sfx('magia');
      this.destello(v.x, v.y - 50, 0xe8bd5e, 90);
      await this.esperar(300);
      return;
    }
    if (e.tipo !== 'accion') return;
    if (u.ko && this.vis.get(u) <= 0) return; // cayó antes de actuar (no debería pasar)
    const dir = u.equipo === 'L' ? 1 : -1;
    const destino = e.obj ? this.vistaDe(e.obj) : null;
    const objNombre = e.obj ? (e.obj.sello ? 'el sello' : e.obj.carta.nombre) : '';
    this.log(e.obj && e.obj !== u && ['accion'].includes(e.tipo) && !['heal', 'barrier', 'buff', 'taunt'].includes(e.estilo)
      ? `${nombre} usa ${e.nombre} contra ${objNombre}` : `${nombre} usa ${e.nombre}`, col);
    if (e.firma) await this.cutIn(u, e.nombre);
    const color = Phaser.Display.Color.HexStringToColor(e.color || '#ffffff').color;
    // Paso al frente
    v.resp.pause();
    await this.tw({ targets: [v.img, v.sombra], x: `+=${24 * dir}`, duration: 160, ease: 'Quad.Out' });

    const estilo = e.estilo;
    if (estilo === 'golpe' || estilo === 'strike' || estilo === 'dash') {
      if (destino) {
        const dx = destino.x - 60 * dir - (v.x + 24 * dir);
        await this.tw({ targets: [v.img, v.sombra], x: `+=${dx}`, y: destino.y + 4, duration: estilo === 'dash' ? 160 : 240, ease: 'Quad.In' });
        if (estilo === 'dash') this.estela(v, color);
        await this.golpes(e, color);
        await this.tw({ targets: v.img, x: v.x, y: v.y + 4, duration: 260, ease: 'Quad.Out' });
        v.sombra.setPosition(v.x, v.y);
      } else await this.golpes(e, color);
    } else if (estilo === 'proyectil' || estilo === 'bolt') {
      for (const gp of e.golpes) {
        const d = this.vistaDe(gp.u);
        sfx(estilo === 'bolt' ? 'rayo' : 'magia');
        await this.proyectil(v.x + 30 * dir, v.y - 55, d.x, d.y - 45, color, estilo === 'bolt' ? 8 : 6);
        await this.golpe(gp, color);
      }
    } else if (estilo === 'beam') {
      const ultimo = e.golpes.length ? this.vistaDe(e.golpes[e.golpes.length - 1].u) : destino;
      sfx('rayo');
      if (ultimo) await this.rayo(v.x + 30 * dir, v.y - 55, ultimo.x, ultimo.y - 45, color);
      await this.golpes(e, color);
    } else if (estilo === 'area') {
      sfx('explosion');
      if (destino) await this.explosion(destino.x, destino.y - 30, (e.radio || 120) * 0.6, color);
      await this.golpes(e, color, 60);
    } else if (estilo === 'heal') {
      sfx('cura');
      for (const gp of e.golpes) this.chispas(this.vistaDe(gp.u), 0x5fcf8a);
      await this.esperar(300);
      await this.golpes(e, color, 80);
    } else if (estilo === 'barrier') {
      sfx('escudo');
      for (const gp of e.golpes) this.cupula(this.vistaDe(gp.u));
      await this.esperar(350);
      await this.golpes(e, color, 60);
    } else if (estilo === 'buff') {
      sfx('cura');
      for (const gp of e.golpes) this.chispas(this.vistaDe(gp.u), 0xe8bd5e);
      await this.golpes(e, color, 50);
    } else if (estilo === 'taunt') {
      sfx('fuerte');
      this.onda(v.x, v.y - 50, 0xee6b6b);
      await this.golpes(e, color);
    } else await this.golpes(e, color);

    // Vuelta a su sitio
    await this.tw({ targets: [v.img, v.sombra], x: v.x, duration: 180 });
    v.img.setY(v.y + 4);
    v.resp.resume();
    this.refrescarUnidades();
    this.refrescarGrupo();
    this.refrescarHUD();
    await this.esperar(160);
  }

  async golpes(e, color, entre = 0) {
    for (const gp of e.golpes) {
      await this.golpe(gp, color);
      if (entre) await this.esperar(entre);
    }
  }

  /** Aplica visualmente un golpe: destello, temblor, número y barras. */
  async golpe(gp, color) {
    const o = gp.u, v = this.vistaDe(o);
    if (!v) return;
    const alto = o.sello ? 60 : v.img.displayHeight;
    if (gp.cura) {
      this.vis.set(o, Math.min(o.vidaMax, this.vis.get(o) + gp.cura));
      this.flotar(v.x, v.y - alto, `+${gp.cura}`, HEX.vida, 26);
    } else if (gp.escudo) {
      this.flotar(v.x, v.y - alto, `Escudo ${gp.escudo}`, HEX.hielo, 18);
    } else if (gp.buff) {
      this.flotar(v.x, v.y - alto, gp.buff, HEX.oro, 18);
    } else if (gp.n !== undefined) {
      this.vis.set(o, Math.max(0, this.vis.get(o) - gp.n));
      const fuerte = gp.esc > 1, flojo = gp.esc < 1;
      sfx(gp.sello ? 'sello' : fuerte || gp.n >= 40 ? 'fuerte' : 'golpe');
      this.destello(v.x, v.y - alto * 0.5, color, 40);
      v.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(90 / this.vel, () => { v.img.clearTint(); v.img.setTintMode(Phaser.TintModes.MULTIPLY); if (v.caido) v.img.setTint(0x777788); });
      const x0 = v.img.x;
      this.tweens.add({ targets: v.img, x: x0 + 7, yoyo: true, repeat: 2, duration: 40 / this.vel, onComplete: () => v.img.setX(x0) });
      if (gp.n >= 40 || gp.sello) this.cameras.main.shake(120 / this.vel, 0.004);
      this.flotar(v.x, v.y - alto, `${gp.n}`, fuerte ? '#ffd35c' : flojo ? '#b8bfd8' : '#ffffff', fuerte ? 32 : 26);
      if (fuerte) this.flotar(v.x, v.y - alto - 28, '¡Eficaz!', '#ffd35c', 15);
      if (flojo) this.flotar(v.x, v.y - alto - 28, 'Poco eficaz', '#b8bfd8', 14);
      if (gp.absorbido) this.flotar(v.x + 40, v.y - alto + 20, `-${gp.absorbido} escudo`, HEX.hielo, 13);
      if (gp.aturde) this.flotar(v.x, v.y - alto - 50, 'Aturdido', '#f6e27a', 15);
    }
    this.refrescarUnidades();
    this.refrescarGrupo();
    if (gp.ko) await this.caer(o);
    else await this.esperar(170);
  }

  async caer(o) {
    const v = this.vista.get(o);
    if (!v) return;
    this.log(`¡${o.carta.nombre} queda fuera de combate!`, HEX.mal);
    v.caido = true;
    sfx('ko');
    v.resp.stop();
    v.img.setTint(0x777788);
    v.aura.setFillStyle(0, 0);
    await this.tw({ targets: v.img, angle: o.equipo === 'L' ? -80 : 80, alpha: 0.35, y: v.y + 10, duration: 420, ease: 'Quad.In' });
    v.sombra.setAlpha(0.15);
    this.refrescarUnidades();
  }

  // ===================== Efectos =====================
  flotar(x, y, s, color, size = 22) {
    const t = texto(this, x, y, s, size, color, { stroke: '#000', strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(40).setScale(0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 120 / this.vel, ease: 'Back.Out' });
    return this.tw({ targets: t, y: y - 36, alpha: 0, duration: 750, delay: 250 }).then(() => t.destroy());
  }

  destello(x, y, color, r) {
    const c = this.add.circle(x, y, r * 0.4, color, 0.8).setDepth(35);
    const w = this.add.circle(x, y, r * 0.2, 0xffffff, 0.9).setDepth(36);
    this.tweens.add({ targets: [c, w], scale: 2.4, alpha: 0, duration: 260 / this.vel, onComplete: () => { c.destroy(); w.destroy(); } });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = this.add.rectangle(x, y, 5, 5, color).setDepth(36);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.7, alpha: 0, duration: 320 / this.vel, onComplete: () => p.destroy() });
    }
  }

  async proyectil(x0, y0, x1, y1, color, r) {
    const p = this.add.circle(x0, y0, r, color).setDepth(34);
    const n = this.add.circle(x0, y0, r * 0.5, 0xffffff).setDepth(35);
    const estela = this.time.addEvent({ delay: 25, loop: true, callback: () => {
      const t = this.add.circle(p.x, p.y, r * 0.8, color, 0.5).setDepth(33);
      this.tweens.add({ targets: t, scale: 0.2, alpha: 0, duration: 220, onComplete: () => t.destroy() });
    } });
    await this.tw({ targets: [p, n], x: x1, y: y1, duration: 320, ease: 'Linear' });
    estela.remove();
    p.destroy(); n.destroy();
  }

  async rayo(x0, y0, x1, y1, color) {
    const g = this.add.graphics().setDepth(34);
    const carga = this.add.circle(x0, y0, 6, color, 0.9).setDepth(35);
    await this.tw({ targets: carga, scale: 3, duration: 220 });
    const o = { k: 0 };
    await this.tw({ targets: o, k: 1, duration: 160, onUpdate: () => {
      g.clear();
      const x = x0 + (x1 - x0) * o.k, y = y0 + (y1 - y0) * o.k;
      g.lineStyle(18, color, 0.35).lineBetween(x0, y0, x, y);
      g.lineStyle(8, color, 0.9).lineBetween(x0, y0, x, y);
      g.lineStyle(3, 0xffffff, 1).lineBetween(x0, y0, x, y);
    } });
    // Pequeña actualización manual por si onUpdate no se llamó
    g.clear();
    g.lineStyle(18, color, 0.35).lineBetween(x0, y0, x1, y1);
    g.lineStyle(8, color, 0.9).lineBetween(x0, y0, x1, y1);
    g.lineStyle(3, 0xffffff, 1).lineBetween(x0, y0, x1, y1);
    this.tweens.add({ targets: [g, carga], alpha: 0, duration: 380 / this.vel, delay: 120 / this.vel, onComplete: () => { g.destroy(); carga.destroy(); } });
  }

  async explosion(x, y, r, color) {
    const marca = this.add.ellipse(x, y + 30, r * 2, r * 0.6).setStrokeStyle(3, color, 0.9).setDepth(4);
    await this.tw({ targets: marca, scale: 1.1, yoyo: true, duration: 180 });
    const c = this.add.circle(x, y, r * 0.3, color, 0.75).setDepth(34);
    const w = this.add.circle(x, y, r * 0.15, 0xffffff, 0.9).setDepth(35);
    this.cameras.main.shake(160 / this.vel, 0.006);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const p = this.add.rectangle(x, y, 6, 6, i % 2 ? color : 0xffffff).setDepth(36);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.5 - 20, alpha: 0, duration: 420 / this.vel, onComplete: () => p.destroy() });
    }
    await this.tw({ targets: [c, w], scale: 3.2, alpha: 0, duration: 340 });
    c.destroy(); w.destroy(); marca.destroy();
  }

  chispas(v, color) {
    if (!v) return;
    for (let i = 0; i < 10; i++) {
      const x = v.x - 30 + Math.random() * 60, y = v.y - 10 - Math.random() * 40;
      const p = this.add.rectangle(x, y, 4, 4, color).setDepth(36);
      this.tweens.add({ targets: p, y: y - 50 - Math.random() * 30, alpha: 0, duration: 600 / this.vel, delay: (i * 30) / this.vel, onComplete: () => p.destroy() });
    }
  }

  cupula(v) {
    if (!v) return;
    const c = this.add.ellipse(v.x, v.y - 45, 100, 120).setStrokeStyle(3, 0x9fd0f0, 1).setFillStyle(0x9fd0f0, 0.15).setDepth(34).setScale(0.3);
    this.tweens.add({ targets: c, scale: 1, duration: 260 / this.vel, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 600 / this.vel, duration: 300 / this.vel, onComplete: () => c.destroy() });
  }

  burbuja(v, color) {
    const c = this.add.ellipse(v.x, v.y - 45, 90, 110).setStrokeStyle(2, color, 0.9).setDepth(34);
    this.tweens.add({ targets: c, scale: 1.3, alpha: 0, duration: 500 / this.vel, onComplete: () => c.destroy() });
  }

  onda(x, y, color) {
    for (let k = 0; k < 3; k++) {
      const c = this.add.circle(x, y, 20).setStrokeStyle(3, color, 0.9).setDepth(34);
      this.tweens.add({ targets: c, scale: 4, alpha: 0, delay: (k * 120) / this.vel, duration: 450 / this.vel, onComplete: () => c.destroy() });
    }
  }

  estela(v, color) {
    for (let k = 0; k < 4; k++) {
      const s = this.add.image(v.img.x - k * 18 * (v.img.flipX ? -1 : 1), v.img.y, v.img.texture.key).setOrigin(0.5, 1).setScale(v.img.scaleX, v.img.scaleY).setFlipX(v.img.flipX).setDepth(v.img.depth - 0.1).setAlpha(0.4 - k * 0.08);
      s.setTint(color).setTintMode(Phaser.TintModes.FILL);
      this.tweens.add({ targets: s, alpha: 0, duration: 260 / this.vel, onComplete: () => s.destroy() });
    }
  }

  /** Corte de cámara para las técnicas firma: banda, retrato grande y nombre. */
  async cutIn(u, nombre) {
    sfx('firma');
    const lado = u.equipo === 'L' ? 1 : -1;
    const velo = this.add.rectangle(640, 300, 1280, 600, 0x000000, 0).setDepth(50);
    const banda = this.add.rectangle(640, 280, 1280, 150, u.equipo === 'L' ? 0x223a7a : 0x7a2230, 0.95).setDepth(51).setScale(1, 0);
    const borde = this.add.graphics().setDepth(52);
    borde.lineStyle(3, COL.oro, 1).lineBetween(0, 205, 1280, 205).lineBetween(0, 355, 1280, 355);
    borde.setAlpha(0);
    const key = texturaDe(this, u.id);
    const img = escalar(this.add.image(640 - 900 * lado, 350, key), 11).setOrigin(0.5, 1).setDepth(53);
    if (u.equipo === 'R' && esPng(key)) img.setFlipX(true);
    const t = texto(this, 640 + 120 * lado, 280, nombre, 46, HEX.oro, { stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(54).setAlpha(0);
    const sub = texto(this, 640 + 120 * lado, 322, `Técnica firma de ${u.carta.nombre}`, 16, HEX.tinta, { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(54).setAlpha(0);
    this.tweens.add({ targets: velo, fillAlpha: 0.55, alpha: 1, duration: 160 / this.vel });
    velo.setFillStyle(0x000000, 0.55);
    await this.tw({ targets: banda, scaleY: 1, duration: 160, ease: 'Quad.Out' });
    borde.setAlpha(1);
    this.tweens.add({ targets: img, x: 640 - 330 * lado, duration: 260 / this.vel, ease: 'Quad.Out' });
    await this.tw({ targets: [t, sub], alpha: 1, x: `-=${20 * lado}`, duration: 260 });
    this.cameras.main.flash(180 / this.vel, 255, 240, 200);
    await this.esperar(700);
    await this.tw({ targets: [velo, banda, borde, img, t, sub], alpha: 0, duration: 220 });
    [velo, banda, borde, img, t, sub].forEach((o) => o.destroy());
  }

  // ===================== Final =====================
  async terminar() {
    this.modo = 'fin';
    const f = this.b.fin;
    if (f.motivo === 'sello') {
      const perdedor = f.ganador === 'L' ? 'R' : 'L';
      const vs = this.vistaSello[perdedor];
      this.cameras.main.shake(400, 0.01);
      sfx('roto');
      this.destello(vs.x, vs.y, 0xffffff, 140);
      await this.tw({ targets: vs.img, scale: 0, alpha: 0, angle: 90, duration: 500 });
    }
    const titulo = f.ganador === 'empate' ? 'Empate' : f.ganador === 'L' ? '¡Victoria!' : 'Derrota';
    musica(null);
    sfx(f.ganador === 'R' ? 'derrota' : 'victoria');
    await this.cartel(`${titulo}\n${f.motivo === 'sello' ? 'Sello roto' : f.motivo === 'ko' ? 'Todos fuera de combate' : 'Fin de las rondas'}`, 1200, f.ganador === 'R' ? HEX.mal : HEX.oro);
    const b = this.b;
    this.scene.start('Result', {
      fin: f, stats: b.stats, nombres: { L: b.equipos.L.nombre, R: b.equipos.R.nombre }, cfg: this.cfg,
      sellos: { L: b.sellos.L.vida / b.sellos.L.max, R: b.sellos.R.vida / b.sellos.R.max }, rondas: Math.min(b.ronda - 1, MAX_RONDAS),
    });
  }
}
