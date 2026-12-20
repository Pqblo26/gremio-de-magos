// Escena de batalla: dibuja el modelo Battle y traduce ratón y teclado en órdenes.
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { texturaDe, texturaSello, escalar } from '../core/sprites.js';
import { texto, boton, barra, sinLig, COL, HEX, FUENTE, RES } from '../core/ui.js';
import { Battle, CAMPO, dist } from '../battle/Battle.js';
import { TECNICAS } from '../battle/rules.js';
import { musica, sfx } from '../core/sonido.js';

const ESCALA = 3;

const SONIDO_FX = { rayo: 'rayo', explosion: 'explosion', estela: 'magia', tajo: 'golpe', impacto: 'fuerte', bloqueo: 'escudo', cura: 'cura', ko: 'ko', firma: 'firma' };

export class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  create(data) {
    this.cfg = data;
    musica(data.simular ? null : 'examen');
    this.ultSonido = {};
    const rival = data.rival || DATA.equipos.rivales.halcon_gris;
    this.battle = new Battle({
      simular: data.simular,
      L: { nombre: data.nombre || 'Tu gremio', cartas: data.titulares, formacion: data.formacion, banquillo: data.banquillo || [], mods: data.mods, bonus: data.bonus },
      R: { nombre: rival.nombre, cartas: rival.titulares, formacion: rival.formacion, banquillo: rival.banquillo || [], mods: rival.mods },
    });
    window.__battle = this.battle;
    this.velocidad = data.simular ? 4 : 1;
    this.pausa = false;
    this.sel = null;
    this.apuntando = null;
    this.arrastre = null;
    this.finT = 0;

    this.dibujarCampo();
    this.sellos = {
      L: this.add.image(this.battle.sellos.L.x, this.battle.sellos.L.y, texturaSello(this, 'L')).setScale(5),
      R: this.add.image(this.battle.sellos.R.x, this.battle.sellos.R.y, texturaSello(this, 'R')).setScale(5),
    };
    this.g = this.add.graphics(); // capa dinámica bajo los personajes
    this.sprites = new Map();
    for (const u of this.battle.unidades) {
      const img = escalar(this.add.image(u.x, u.y, texturaDe(this, u.id)), ESCALA).setOrigin(0.5, 0.8).setFlipX(u.equipo === 'R');
      this.sprites.set(u, img);
    }
    this.gTop = this.add.graphics(); // capa dinámica sobre los personajes
    this.textosFlotantes = [];
    this.crearHUD();
    this.crearPanel();
    this.crearDuelo();
    this.textoPausa = texto(this, 640, 360, 'PAUSA TÁCTICA\nda órdenes y pulsa Espacio para seguir', 30, HEX.oro, { align: 'center' }).setOrigin(0.5).setVisible(false).setDepth(50);
    this.anuncio = texto(this, 640, 300, '', 40, HEX.oro, { align: 'center', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(60).setAlpha(0);

    this.configurarEntrada();
    if (!data.simular) this.seleccionar(this.battle.aliados('L')[0]);
    this.mostrarAnuncio(data.simular ? 'Simulación' : '¡Que empiece la batalla!');
  }

  // ===== Campo =====
  dibujarCampo() {
    // Arena de piedra: losas, muro con antorchas y un gran círculo rúnico en el centro.
    const g = this.add.graphics();
    g.fillStyle(0x14121c, 1).fillRect(0, 0, 1280, 720);
    const { x, y, w, h } = CAMPO;
    const cx = x + w / 2, cy = y + h / 2;
    // Muro exterior
    g.fillStyle(0x2c2836, 1).fillRoundedRect(x - 22, y - 22, w + 44, h + 44, 60);
    g.fillStyle(0x3a3546, 1).fillRoundedRect(x - 14, y - 14, w + 28, h + 28, 54);
    // Suelo de losas
    g.fillStyle(0x5b5666, 1).fillRoundedRect(x, y, w, h, 46);
    const lw = 60, lh = 40;
    for (let fy = 0; fy < h; fy += lh) {
      const off = (fy / lh) % 2 ? lw / 2 : 0;
      for (let fx = -off; fx < w; fx += lw) {
        const k = ((fx * 7 + fy * 13) >>> 0) % 5;
        const col = [0x575262, 0x5f5a6b, 0x54505e, 0x625d6e, 0x5a5565][k];
        const x0 = Math.max(x + 2, x + fx + 2), x1 = Math.min(x + w - 2, x + fx + lw - 2);
        if (x1 - x0 < 6) continue;
        // Evita pintar fuera de las esquinas redondeadas.
        const esq = (px, py) => {
          const r = 46, dx = Math.max(x + r - px, 0, px - (x + w - r)), dy = Math.max(y + r - py, 0, py - (y + h - r));
          return dx * dx + dy * dy > r * r;
        };
        if (esq(x0, y + fy) || esq(x1, y + fy) || esq(x0, y + fy + lh) || esq(x1, y + fy + lh)) continue;
        g.fillStyle(col, 1).fillRect(x0, y + fy + 2, x1 - x0, lh - 4);
      }
    }
    // Arena gastada en el centro
    g.fillStyle(0x6e6573, 0.35).fillEllipse(cx, cy, 520, 300);
    // Círculo rúnico central
    g.lineStyle(3, 0xe8bd5e, 0.35).strokeCircle(cx, cy, 110);
    g.lineStyle(2, 0xe8bd5e, 0.25).strokeCircle(cx, cy, 90);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillStyle(0xe8bd5e, 0.3).fillRect(cx + Math.cos(a) * 100 - 3, cy + Math.sin(a) * 100 - 3, 6, 6);
    }
    g.lineStyle(2, 0xe8bd5e, 0.2);
    for (let i = 0; i < 6; i++) {
      const a1 = (i / 6) * Math.PI * 2, a2 = ((i + 2) / 6) * Math.PI * 2;
      g.lineBetween(cx + Math.cos(a1) * 90, cy + Math.sin(a1) * 90, cx + Math.cos(a2) * 90, cy + Math.sin(a2) * 90);
    }
    // Círculos de los sellos
    for (const [sx, col] of [[x + 46, 0x6f9cff], [x + w - 46, 0xee6b6b]]) {
      g.fillStyle(col, 0.12).fillCircle(sx, cy, 70);
      g.lineStyle(2, col, 0.6).strokeCircle(sx, cy, 70);
      g.lineStyle(1, col, 0.4).strokeCircle(sx, cy, 56);
    }
    // Antorchas en el muro
    // (solo en los muros laterales: arriba está el marcador y abajo el panel)
    for (const ty of [y + 60, y + h - 60]) {
      for (const tx of [x - 12, x + w + 12]) {
        g.fillStyle(0xffa040, 0.12).fillCircle(tx, ty, 26);
        g.fillStyle(0x1e1b26, 1).fillRect(tx - 5, ty - 5, 10, 10);
        g.fillStyle(0xffb050, 1).fillRect(tx - 3, ty - 9, 6, 6);
        g.fillStyle(0xfff0a0, 1).fillRect(tx - 1, ty - 8, 2, 3);
      }
    }
    // Hierbajos entre las losas (Frieren aprobaría las flores)
    for (let i = 0; i < 40; i++) {
      const fx = x + 50 + ((i * 233) % (w - 100)), fy = y + 30 + ((i * 151) % (h - 60));
      g.fillStyle([0x7aa86a, 0xf2a6c8, 0xf6e27a][i % 3], 0.7).fillRect(fx, fy, 3, 3);
    }
  }

  // ===== HUD superior =====
  crearHUD() {
    this.hud = this.add.graphics().setDepth(20);
    const b = this.battle;
    this.tNombreL = texto(this, 40, 10, b.equipos.L.nombre, 20, '#9fc4ff').setDepth(21);
    this.tNombreR = texto(this, 1240, 10, b.equipos.R.nombre, 20, '#ff9c9c').setOrigin(1, 0).setDepth(21);
    this.tReloj = texto(this, 640, 8, '3:00', 30, HEX.oro).setOrigin(0.5, 0).setDepth(21);
    this.tAyuda = texto(this, 640, 80, 'Arrastra desde un aliado: camino · Clic: mover / presionar / sello · 1-3 hechizos · H ocultar · R firma · Espacio pausa', 13, HEX.tenue).setOrigin(0.5).setDepth(21);
    texto(this, 40, 38, 'Sello', 12, HEX.tenue).setDepth(21);
    texto(this, 40, 58, 'Resonancia', 12, HEX.tenue).setDepth(21);
    texto(this, 1240, 38, 'Sello', 12, HEX.tenue).setOrigin(1, 0).setDepth(21);
    texto(this, 1240, 58, 'Resonancia', 12, HEX.tenue).setOrigin(1, 0).setDepth(21);
    this.tMarcador = texto(this, 640, 44, '', 14, HEX.tenue).setOrigin(0.5, 0).setDepth(21);
  }

  dibujarHUD() {
    const b = this.battle, g = this.hud;
    g.clear();
    barra(g, 120, 40, 360, 12, b.sellos.L.vida / b.sellos.L.max, 0x6f9cff);
    barra(g, 800, 40, 360, 12, b.sellos.R.vida / b.sellos.R.max, 0xee6b6b);
    barra(g, 120, 60, 360, 10, b.resonancia.L / 100, b.resonancia.L >= 100 ? COL.oro : 0xb59a5a);
    barra(g, 800, 60, 360, 10, b.resonancia.R / 100, b.resonancia.R >= 100 ? COL.oro : 0xb59a5a);
    const s = Math.ceil(b.restante);
    this.tReloj.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.tMarcador.setText(`KO ${b.stats.L.kos} - ${b.stats.R.kos} · Duelos ${b.stats.L.duelos} - ${b.stats.R.duelos}`);
  }

  // ===== Panel inferior del personaje seleccionado =====
  crearPanel() {
    const y = 672;
    this.add.rectangle(640, y, 1280, 96, COL.panel, 1).setStrokeStyle(2, COL.borde).setDepth(20);
    this.pRetrato = this.add.image(54, y, '__DEFAULT').setScale(3.2).setDepth(21);
    this.pNombre = texto(this, 92, y - 38, '', 18, HEX.oro).setDepth(21);
    this.pInfo = texto(this, 92, y - 14, '', 13, HEX.tenue).setDepth(21);
    this.pBarras = this.add.graphics().setDepth(21);
    this.botonesHab = [0, 1, 2].map((i) => {
      const bt = boton(this, 420 + i * 186, y, 176, 72, '', () => this.pulsarHabilidad(i), { size: 14 }).setDepth(21);
      bt.cd = this.add.graphics().setDepth(22);
      return bt;
    });
    this.bOcultar = boton(this, 1000, y - 18, 150, 34, 'Ocultar (H)', () => this.sel && this.battle.alternarOculto(this.sel), { size: 14 }).setDepth(21);
    this.bFirma = boton(this, 1000, y + 20, 150, 34, 'Firma (R)', () => this.pulsarFirma(), { size: 14 }).setDepth(21);
    this.bAuto = boton(this, 1170, y - 18, 170, 34, 'Hechizos auto: sí', () => {
      this.battle.hechizosAuto = this.battle.hechizosAuto === false;
      this.bAuto.label.setText(`Hechizos auto: ${this.battle.hechizosAuto === false ? 'no' : 'sí'}`);
    }, { size: 13 }).setDepth(21);
    this.bPausa = boton(this, 1170, y + 20, 170, 34, 'Pausa (Espacio)', () => this.alternarPausa(), { size: 13 }).setDepth(21);
    if (this.cfg.simular) {
      [...this.botonesHab, this.bOcultar, this.bFirma, this.bAuto].forEach((b) => b.setActivo(false));
      this.bPausa.label.setText('Velocidad ×4');
    }
  }

  actualizarPanel() {
    const u = this.sel;
    const g = this.pBarras;
    g.clear();
    if (!u) {
      this.pNombre.setText(this.cfg.simular ? 'Simulación en curso' : 'Selecciona un aliado');
      this.pInfo.setText('');
      this.pRetrato.setVisible(false);
      this.botonesHab.forEach((b) => { b.label.setText(''); b.cd.clear(); });
      return;
    }
    escalar(this.pRetrato.setVisible(true).setTexture(texturaDe(this, u.id)), 3.2);
    const esc = DATA.escuelas.escuelas[u.carta.escuela];
    this.pNombre.setText(`${u.carta.nombre} · media ${u.media}${u.nivel ? ` · nv ${u.nivel}` : ''}`);
    this.pInfo.setText(`${esc.nombre} · ${u.rol}${u.fueraDeRol ? ' (fuera de rol)' : ''}${u.oculto ? ` · oculto ${u.cargas} cargas` : ''}`);
    barra(g, 92, 676, 190, 9, u.vida / u.vidaMax, COL.vida);
    barra(g, 92, 690, 190, 7, u.mana / u.manaMax, u.oculto ? 0x45507f : COL.mana);
    this.botonesHab.forEach((bt, i) => {
      const id = u.carta.habilidades[i];
      const h = DATA.habilidades[id];
      bt.label.setText(`${i + 1}. ${h.nombre}\n${Math.round(this.battle.coste(u, h))} maná · ${h.cd} s`);
      bt.setActivo(!u.ko && !this.cfg.simular);
      bt.cd.clear();
      const frac = u.cds[i] / h.cd;
      if (frac > 0) bt.cd.fillStyle(0x000000, 0.55).fillRect(bt.x - 88, bt.y - 36, 176 * frac, 72);
      else if (u.mana < this.battle.coste(u, h)) bt.cd.fillStyle(0x203060, 0.5).fillRect(bt.x - 88, bt.y - 36, 176, 72);
      if (this.apuntando?.i === i) bt.setBorde(COL.oro); else bt.setBorde(COL.borde);
    });
    this.bOcultar.label.setText(u.oculto ? `Oculto ×${1 + 0.5 * u.cargas} (H)` : 'Ocultar (H)');
    const firma = u.carta.firma && DATA.habilidades[u.carta.firma];
    this.bFirma.label.setText(firma ? `${firma.nombre} (R)` : 'Sin técnica firma');
    this.bFirma.setActivo(!this.cfg.simular && this.battle.puedeFirma(u));
  }

  // ===== Panel de duelo =====
  crearDuelo() {
    const c = this.add.container(640, 360).setDepth(40).setVisible(false);
    const fondo = this.add.rectangle(0, 0, 820, 330, 0x0d1124, 0.95).setStrokeStyle(3, COL.oro);
    this.dTitulo = texto(this, 0, -140, '¡Duelo de hechizos!', 28, HEX.oro).setOrigin(0.5);
    this.dL = texto(this, -390, -100, '', 16, '#9fc4ff', { wordWrap: { width: 360 } });
    this.dR = texto(this, 390, -100, '', 16, '#ff9c9c', { align: 'right', wordWrap: { width: 360 } }).setOrigin(1, 0);
    this.dBarra = this.add.graphics();
    this.dResultado = texto(this, 0, 10, '', 26, HEX.oro, { align: 'center' }).setOrigin(0.5);
    c.add([fondo, this.dTitulo, this.dL, this.dR, this.dBarra, this.dResultado]);
    this.dBotones = TECNICAS.map((t, i) => {
      const x = -270 + (i % 3) * 270, y = 40 + Math.floor(i / 3) * 70;
      const ganaA = TECNICAS.find((o) => o.id === t.gana).nombre;
      const b = boton(this, x, y, 250, 60, `${i + 1}. ${t.nombre}\ngana a ${ganaA}`, () => this.battle.elegirDuelo(t.id), { size: 15 });
      c.add(b);
      return b;
    });
    this.panelDuelo = c;
  }

  actualizarDuelo() {
    const d = this.battle.duelo;
    this.panelDuelo.setVisible(!!d && !this.cfg.simular);
    if (!d || this.cfg.simular) return;
    const desc = (lado) => lado.map((u, i) => `${i === 0 ? '' : '+ '}${u.carta.nombre}${i === 0 ? ` (${DATA.escuelas.escuelas[u.carta.escuela].nombre}${u.oculto ? `, oculto ×${1 + 0.5 * u.cargas}` : ''})` : ''}`).join('\n');
    this.dL.setText(`Tu lado\n${desc(d.L)}`);
    this.dR.setText(`Rival\n${desc(d.R)}`);
    this.dBarra.clear();
    if (!d.resultado) {
      barra(this.dBarra, -300, -20, 600, 8, d.tiempo / 6, COL.oro);
      this.dResultado.setText('');
      this.dBotones.forEach((b) => b.setVisible(true));
    } else {
      this.dBotones.forEach((b) => b.setVisible(false));
      const nom = (id) => TECNICAS.find((t) => t.id === id).nombre;
      const txt = d.resultado === 'empate' ? '¡Empate!' : d.resultado === 'L' ? '¡Duelo ganado!' : 'Duelo perdido...';
      this.dResultado.setText(`${nom(d.elegidaL)}  contra  ${nom(d.elegidaR)}\n${txt}`);
    }
  }

  // ===== Entrada =====
  configurarEntrada() {
    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (p, sobre) => this.alPulsar(p, sobre));
    this.input.on('pointermove', (p) => this.alMover(p));
    this.input.on('pointerup', (p) => this.alSoltar(p));
    this.input.keyboard.on('keydown', (e) => this.alTecla(e));
  }

  unidadEn(p, equipo, radio = 26) {
    let mejor = null, md = radio;
    for (const u of this.battle.unidades) {
      if (u.ko || (equipo && u.equipo !== equipo)) continue;
      const d = Math.hypot(u.x - p.x, u.y - 12 - p.y);
      if (d < md) { md = d; mejor = u; }
    }
    return mejor;
  }

  alPulsar(p, sobre) {
    const b = this.battle;
    if (sobre.length || b.fin || this.cfg.simular) return;
    if (b.duelo) return;
    const punto = { x: p.worldX, y: p.worldY };
    if (punto.y > CAMPO.y + CAMPO.h + 6 || punto.y < CAMPO.y - 6) return;

    if (this.apuntando) {
      const { u, i, firma } = this.apuntando;
      const destino = { ...punto, unidad: this.unidadEn(punto, null, 40) };
      if (firma) b.lanzarFirma(u, destino); else b.lanzar(u, i, destino);
      this.apuntando = null;
      return;
    }
    const aliado = this.unidadEn(punto, 'L');
    if (p.rightButtonDown()) {
      const enemigo = this.unidadEn(punto, 'R', 34);
      if (this.sel && enemigo) b.ordenPresionar(this.sel, enemigo);
      return;
    }
    if (aliado) {
      this.seleccionar(aliado);
      this.arrastre = { u: aliado, pts: [{ x: aliado.x, y: aliado.y }] };
      return;
    }
    if (!this.sel) return;
    const enemigo = this.unidadEn(punto, 'R', 34);
    if (enemigo) { b.ordenPresionar(this.sel, enemigo); this.marca(enemigo.x, enemigo.y, COL.mal); return; }
    if (dist(punto, b.sellos.R) < 50) { b.ordenSello(this.sel); this.marca(b.sellos.R.x, b.sellos.R.y, COL.oro); return; }
    b.ordenMover(this.sel, punto);
    this.marca(punto.x, punto.y, COL.hielo);
  }

  alMover(p) {
    if (!this.arrastre) return;
    const pts = this.arrastre.pts;
    const ult = pts[pts.length - 1];
    if (Math.hypot(p.worldX - ult.x, p.worldY - ult.y) > 12 && pts.length < 80) pts.push({ x: p.worldX, y: p.worldY });
  }

  alSoltar() {
    if (!this.arrastre) return;
    const { u, pts } = this.arrastre;
    this.arrastre = null;
    let largo = 0;
    for (let i = 1; i < pts.length; i++) largo += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (largo > 24) this.battle.ordenCamino(u, pts.slice(1));
  }

  alTecla(e) {
    const b = this.battle;
    if (b.fin) return;
    if (this.cfg.simular) {
      if (e.code === 'Space') this.alternarPausa();
      return;
    }
    if (b.duelo && !b.duelo.resultado) {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) b.elegirDuelo(TECNICAS[n - 1].id);
      return;
    }
    if (e.code === 'Space') { e.preventDefault?.(); this.alternarPausa(); return; }
    if (e.code === 'Tab') {
      e.preventDefault?.();
      const vivos = b.aliados('L');
      const i = vivos.indexOf(this.sel);
      this.seleccionar(vivos[(i + 1) % vivos.length]);
      return;
    }
    if (e.code === 'Escape') { this.apuntando = null; return; }
    if (!this.sel) return;
    if (['1', '2', '3'].includes(e.key)) this.pulsarHabilidad(Number(e.key) - 1);
    else if (e.key === 'h' || e.key === 'H') b.alternarOculto(this.sel);
    else if (e.key === 'r' || e.key === 'R') this.pulsarFirma();
  }

  pulsarHabilidad(i) {
    const u = this.sel;
    if (!u || this.cfg.simular) return;
    const h = DATA.habilidades[u.carta.habilidades[i]];
    if (!this.battle.puedeLanzar(u, i)) {
      this.battle.texto(u.x, u.y - 40, u.cds[i] > 0 ? 'En recarga' : 'Sin maná', '#9aa3c0');
      return;
    }
    if (h.objetivo === 'yo') { this.battle.lanzar(u, i, null); return; }
    this.apuntando = { u, i };
  }

  pulsarFirma() {
    const u = this.sel;
    if (!u || !this.battle.puedeFirma(u)) return;
    if (DATA.habilidades[u.carta.firma].objetivo === 'yo') { this.battle.lanzarFirma(u, null); return; }
    this.apuntando = { u, firma: true };
  }

  seleccionar(u) {
    this.sel = u || null;
    this.battle.seleccion = this.sel;
    this.apuntando = null;
  }

  alternarPausa() {
    if (this.cfg.simular) {
      this.velocidad = this.velocidad === 4 ? 12 : 4;
      this.bPausa.label.setText(`Velocidad ×${this.velocidad}`);
      return;
    }
    if (this.battle.duelo) return;
    this.pausa = !this.pausa;
    this.textoPausa.setVisible(this.pausa);
  }

  marca(x, y, color) {
    const c = this.add.circle(x, y, 18).setStrokeStyle(3, color).setDepth(15);
    this.tweens.add({ targets: c, scale: 0.3, alpha: 0, duration: 400, onComplete: () => c.destroy() });
  }

  mostrarAnuncio(s) {
    this.anuncio.setText(s).setAlpha(1).setScale(0.8);
    this.tweens.killTweensOf(this.anuncio);
    this.tweens.add({ targets: this.anuncio, scale: 1, duration: 250 });
    this.tweens.add({ targets: this.anuncio, alpha: 0, delay: 1300, duration: 500 });
  }

  // ===== Bucle =====
  update(_t, delta) {
    const b = this.battle;
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.pausa && !b.fin) {
      const pasos = this.velocidad;
      for (let k = 0; k < pasos && !b.fin; k++) b.update(dt);
    }
    if (this.sel?.ko) this.seleccionar(b.aliados('L')[0]);
    this.dibujar();
    this.dibujarHUD();
    this.actualizarPanel();
    this.actualizarDuelo();
    this.mostrarTextos();
    this.mostrarFx();

    if (b.fin) {
      if (this.finT === 0) {
        const g = b.fin.ganador;
        this.mostrarAnuncio(g === 'empate' ? 'Empate' : g === 'L' ? '¡Victoria!' : 'Derrota');
        if (!this.cfg.simular) { musica(null); sfx(g === 'R' ? 'derrota' : 'victoria'); }
      }
      this.finT += delta / 1000;
      if (this.finT > 2.2) {
        this.scene.start('Result', { fin: b.fin, stats: b.stats, nombres: { L: b.equipos.L.nombre, R: b.equipos.R.nombre }, cfg: this.cfg, sellos: { L: b.sellos.L.vida / b.sellos.L.max, R: b.sellos.R.vida / b.sellos.R.max }, tiempo: b.t });
      }
    }
  }

  dibujar() {
    const b = this.battle, g = this.g, gt = this.gTop;
    g.clear();
    gt.clear();
    // Sellos
    for (const lado of ['L', 'R']) {
      const s = b.sellos[lado];
      this.sellos[lado].setAlpha(0.4 + 0.6 * (s.vida / s.max)).setTint(s.golpeT > 0 ? 0xffffff : 0xffffff);
      this.sellos[lado].y = s.y + Math.sin(this.time.now / 400) * 3;
    }
    // Barreras
    for (const ba of b.barreras) {
      g.fillStyle(ba.equipo === 'L' ? 0x9fd0f0 : 0xffb0b0, 0.14).fillCircle(ba.x, ba.y, ba.radio);
      g.lineStyle(2, ba.equipo === 'L' ? 0x9fd0f0 : 0xffb0b0, Math.min(1, ba.t)).strokeCircle(ba.x, ba.y, ba.radio);
    }
    // Áreas a punto de estallar
    for (const a of b.areas) {
      const c = Phaser.Display.Color.HexStringToColor(a.color).color;
      g.lineStyle(2, c, 0.8).strokeCircle(a.x, a.y, a.radio);
      g.fillStyle(c, 0.12 + 0.25 * (1 - a.t / a.t0)).fillCircle(a.x, a.y, a.radio * (1 - a.t / a.t0));
    }
    // Sombras, órdenes y selección
    for (const u of b.unidades) {
      if (!this.sprites.has(u)) this.sprites.set(u, escalar(this.add.image(u.x, u.y, texturaDe(this, u.id)), ESCALA).setOrigin(0.5, 0.8).setFlipX(u.equipo === 'R'));
      const img = this.sprites.get(u);
      if (u.ko) { img.setVisible(false); continue; }
      g.fillStyle(0x000000, 0.3).fillEllipse(u.x, u.y + 6, 30, 10);
      if (u === this.sel) g.lineStyle(3, COL.oro, 1).strokeEllipse(u.x, u.y + 6, 40, 16);
      if (u.equipo === 'L' && u.orden && !this.cfg.simular) {
        g.lineStyle(2, COL.hielo, 0.6);
        if (u.orden.tipo === 'camino') {
          g.beginPath(); g.moveTo(u.x, u.y);
          for (let i = u.orden.i; i < u.orden.pts.length; i++) g.lineTo(u.orden.pts[i].x, u.orden.pts[i].y);
          g.strokePath();
        } else if (u.orden.tipo === 'presion' && u.orden.objetivo) g.lineBetween(u.x, u.y, u.orden.objetivo.x, u.orden.objetivo.y);
      }
      img.setVisible(true).setPosition(u.x, u.y).setFlipX(u.mirando < 0);
      img.setAlpha(u.oculto ? 0.55 : 1);
      if (u.golpeT > 0) img.setTint(0xff8080); else if (u.aturdido > 0) img.setTint(0xb0b0ff); else img.clearTint();
      img.setDepth(5 + u.y / 1000);
    }
    // Camino que se está dibujando
    if (this.arrastre) {
      g.lineStyle(3, COL.oro, 0.9).beginPath();
      this.arrastre.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.strokePath();
    }
    // Apuntando un hechizo
    if (this.apuntando) {
      const { u, i, firma } = this.apuntando;
      const h = DATA.habilidades[firma ? u.carta.firma : u.carta.habilidades[i]];
      const p = this.input.activePointer;
      gt.lineStyle(2, COL.oro, 0.5).strokeCircle(u.x, u.y, Math.min(h.alcance || 200, 700));
      gt.lineStyle(2, COL.oro, 0.9).lineBetween(u.x, u.y, p.worldX, p.worldY);
      if (h.radio && h.tipo !== 'buff' && h.tipo !== 'taunt') gt.strokeCircle(p.worldX, p.worldY, h.radio);
    }
    // Proyectiles
    for (const pr of b.proyectiles) {
      gt.fillStyle(Phaser.Display.Color.HexStringToColor(pr.color).color, 1).fillCircle(pr.x, pr.y, pr.radio);
      gt.fillStyle(0xffffff, 0.8).fillCircle(pr.x, pr.y, pr.radio * 0.45);
    }
    // Barras de vida y maná, cargas y estados
    for (const u of b.unidades) {
      if (u.ko) continue;
      const x = u.x - 18, y = u.y - 52;
      barra(gt, x, y, 36, 5, u.vida / u.vidaMax, u.equipo === 'L' ? COL.vida : COL.mal);
      const verMana = u.equipo === 'L' || !u.oculto;
      if (verMana) barra(gt, x, y + 6, 36, 3, u.mana / u.manaMax, u.oculto ? 0x45507f : COL.mana);
      if (u.oculto) {
        gt.lineStyle(2, COL.hielo, 0.5 + 0.3 * Math.sin(this.time.now / 200)).strokeCircle(u.x, u.y - 14, 26);
        if (u.equipo === 'L') for (let k = 0; k < u.cargas; k++) gt.fillStyle(COL.hielo, 1).fillRect(x + k * 9, y - 7, 7, 4);
      }
      if (u.aturdido > 0) gt.fillStyle(0xffffff, 1).fillCircle(u.x - 8 + Math.sin(this.time.now / 100) * 6, y - 10, 2.5);
      if (u.provocadoPor) gt.fillStyle(COL.oro, 1).fillTriangle(u.x - 4, y - 12, u.x + 4, y - 12, u.x, y - 4);
    }
  }

  mostrarFx() {
    const b = this.battle, gt = this.gTop;
    const ahora = this.time.now;
    for (const f of b.fx) {
      if (!f.sonado && !this.cfg.simular) {
        f.sonado = true;
        const nom = SONIDO_FX[f.tipo];
        // Sin saturar: cada tipo de sonido como mucho cada 90 ms
        if (nom && ahora - (this.ultSonido[nom] || 0) > 90) { this.ultSonido[nom] = ahora; sfx(nom); }
      }
      const a = f.t0 ? f.t / f.t0 : Math.min(1, f.t * 3);
      switch (f.tipo) {
        case 'rayo': {
          const c = Phaser.Display.Color.HexStringToColor(f.color).color;
          gt.lineStyle(f.ancho * a, c, 0.9).lineBetween(f.x1, f.y1, f.x2, f.y2);
          gt.lineStyle(f.ancho * 0.35 * a, 0xffffff, 1).lineBetween(f.x1, f.y1, f.x2, f.y2);
          break;
        }
        case 'estela': {
          const c = Phaser.Display.Color.HexStringToColor(f.color).color;
          gt.lineStyle(10 * a, c, 0.6).lineBetween(f.x1, f.y1, f.x2, f.y2);
          break;
        }
        case 'explosion': case 'onda': {
          const c = Phaser.Display.Color.HexStringToColor(f.color).color;
          gt.lineStyle(4, c, a).strokeCircle(f.x, f.y, f.radio * (1.2 - a * 0.4));
          if (f.tipo === 'explosion') gt.fillStyle(c, 0.35 * a).fillCircle(f.x, f.y, f.radio);
          break;
        }
        case 'tajo': gt.lineStyle(3, 0xffffff, a).lineBetween(f.x - 12, f.y - 22, f.x + 12, f.y - 2); break;
        case 'impacto': gt.fillStyle(0xffffff, a).fillCircle(f.x, f.y - 14, 18 * a); break;
        case 'bloqueo': gt.fillStyle(0x9fd0f0, a).fillCircle(f.x, f.y, 10); break;
        case 'cura': gt.lineStyle(3, 0x7be3a0, a).strokeCircle(f.x, f.y - 14, 24 * (1.5 - a)); break;
        case 'ko': gt.fillStyle(0xee6b6b, a * 0.6).fillCircle(f.x, f.y - 14, 30 * (1.4 - a)); break;
        case 'firma':
          if (!f.anunciada) { f.anunciada = true; this.mostrarAnuncio(f.nombre); this.cameras.main.shake(250, 0.006); }
          break;
        default: break;
      }
    }
  }

  mostrarTextos() {
    const b = this.battle;
    while (b.textos.length) {
      const t = b.textos.shift();
      if (this.textosFlotantes.length > 40) continue;
      const obj = this.add.text(t.x, t.y, sinLig(t.s), { fontFamily: FUENTE, fontStyle: '800', fontSize: '17px', color: t.color, stroke: '#000', strokeThickness: 4, resolution: RES }).setOrigin(0.5).setDepth(30);
      this.textosFlotantes.push(obj);
      this.tweens.add({
        targets: obj, y: t.y - 30, alpha: 0, duration: 900,
        onComplete: () => { obj.destroy(); this.textosFlotantes.splice(this.textosFlotantes.indexOf(obj), 1); },
      });
    }
  }
}
