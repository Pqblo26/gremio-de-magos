// Escena de batalla: dibuja el modelo Battle y traduce ratón y teclado en órdenes.
import Phaser from 'phaser';
import { DATA } from '../core/data.js';
import { texturaSello, figuraCombate } from '../core/sprites.js';
import { barra, sinLig, COL, FUENTE_TITULO, nitidez } from '../core/ui.js';
import { Battle, CAMPO, dist } from '../battle/Battle.js';
import { TECNICAS } from '../battle/rules.js';
import { montarCampal, PLANES } from '../interfaz/campal.js';
import { musica, sfx } from '../core/sonido.js';
import { abrirReglas, reglasPrimeraVez } from '../interfaz/guia.js';
import { abrirSonido } from '../interfaz/ventana.js';
import { vista } from '../core/pantalla.js';
import { texturaFondo, cubrir, ambiente, entrada } from '../core/fondos.js';
import { impacto } from '../core/impactos.js';
import { bola, anillo, trazo, rayoPx } from '../core/pixelFx.js';

const ESCALA = 6.4;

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
      R: { nombre: rival.nombre, cartas: rival.titulares, formacion: rival.formacion, banquillo: rival.banquillo || [], mods: rival.mods, bonus: rival.bonus },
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
      L: this.add.image(this.battle.sellos.L.x, this.battle.sellos.L.y, texturaSello(this, 'L')).setScale(2),
      R: this.add.image(this.battle.sellos.R.x, this.battle.sellos.R.y, texturaSello(this, 'R')).setScale(2),
    };
    this.g = this.add.graphics(); // capa dinámica bajo los personajes
    this.sprites = new Map();
    for (const u of this.battle.unidades) {
      const img = figuraCombate(this, u.x, u.y, u.id, ESCALA).setOrigin(0.5, 0.8).setFlipX(u.equipo === 'R');
      this.sprites.set(u, img);
    }
    this.gTop = this.add.graphics(); // capa dinámica sobre los personajes
    this.textosFlotantes = [];
    this.hud = montarCampal(this, {
      battle: this.battle, simular: data.simular, plan: (p) => this.battle.ordenGrupo(p), elegir: (u) => !u?.ko && this.seleccionar(u),
      hechizo: (i) => this.pulsarHabilidad(i), ulti: () => this.pulsarFirma(), pausa: () => this.alternarPausa(),
      velocidad: () => { const v = data.simular ? [4, 8, 16] : [1, 1.5, 2]; this.velocidad = v[(v.indexOf(this.velocidad) + 1) % v.length]; this.hud.rotulo('velocidad', `×${String(this.velocidad).replace('.', ',')}`); },
      auto: () => { this.battle.hechizosAuto = this.battle.hechizosAuto === false; this.hud.rotulo('auto', `Hechizos solos: ${this.battle.hechizosAuto ? 'sí' : 'no'}`); },
      ayuda: () => { this.parar(true); abrirReglas('real', () => this.parar(false)); }, sonido: () => { this.parar(true); abrirSonido(() => this.parar(false)); },
    });
    this.hud.rotulo('velocidad', `×${this.velocidad}`);
    this.events.once('shutdown', () => this.hud.quitar());

    this.configurarEntrada();
    if (!data.simular) this.seleccionar(this.battle.aliados('L')[0]);
    // La primera vez, las reglas con el tiempo parado
    if (!data.simular) this.pausa = reglasPrimeraVez('real', () => { this.pausa = false; });
    this.mostrarAnuncio(data.simular ? 'Simulación' : '¡Que empiece la batalla!');
  }

  // ===== Campo =====
  dibujarCampo() {
    // Vista desde arriba pintada para cada prueba (ver core/fondos.js)
    entrada(this);
    const esc = { bosque: 'bosque', mazmorra: 'mazmorra', plaza: 'plaza', torre: 'mazmorra', santuario: 'santuario' }[this.cfg.escenario] || 'bosque';
    const lugar = this.add.container(0, 0).setDepth(0);
    const img = cubrir(this.add.image(0, 0, texturaFondo(this, `cenital_${esc}`)));
    if (this.cfg.escenario === 'torre') img.setTint(0xb8c4ff);
    lugar.add(img);
    ambiente(this, lugar, { bosque: 'luciernagas', mazmorra: 'brasas', plaza: 'petalos', santuario: 'mana' }[esc], [CAMPO.x, CAMPO.y, CAMPO.w, CAMPO.h]);
    // Tinte de cada bando alrededor de su sello
    const g = this.add.graphics();
    for (const [lado, c] of [['L', 0x5f92e8], ['R', 0xe0605a]]) {
      const s = this.battle.sellos[lado];
      for (const [r, a] of [[92, 0.1], [66, 0.14], [40, 0.18]]) g.fillStyle(c, a).fillEllipse(s.x, s.y + 24, r * 2, r * 1.1);
    }
    lugar.add(g);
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
      if (enemigo) this.marcar(enemigo);
      return;
    }
    if (aliado) {
      this.seleccionar(aliado);
      this.arrastre = { u: aliado, pts: [{ x: aliado.x, y: aliado.y }] };
      return;
    }
    const enemigo = this.unidadEn(punto, 'R', 34);
    if (enemigo) return this.marcar(enemigo);
    if (!this.sel) return;
    if (dist(punto, b.sellos.R) < 50) { if (b.ordenSello(this.sel)) this.marca(b.sellos.R.x, b.sellos.R.y, COL.oro); return; }
    b.ordenMover(this.sel, punto);
    this.marca(punto.x, punto.y, COL.hielo);
  }

  /** Todo el grupo a por ese rival. */
  marcar(u) { if (this.battle.marcarFoco(u)) this.marca(u.x, u.y, COL.mal); sfx('ok'); }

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
      if (n >= 1 && n <= TECNICAS.length) b.elegirDuelo(TECNICAS[n - 1].id);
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
    const plan = PLANES.find((x) => x.tecla === e.key.toUpperCase());
    if (plan) { b.ordenGrupo(plan.id); sfx('ok'); return; }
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

  /** Para el tiempo mientras hay una ventana abierta. */
  parar(si) { this.pausa = si; if (!si) { this.hud.pausado(false); this.hud.rotulo('pausa', 'Pausa'); } }

  alternarPausa() {
    if (this.battle.duelo && !this.cfg.simular) return;
    this.pausa = !this.pausa;
    this.hud.pausado(this.pausa); this.hud.rotulo('pausa', this.pausa ? 'Seguir' : 'Pausa');
  }

  marca(x, y, color) {
    const c = this.add.circle(x, y, 18).setStrokeStyle(3, color).setDepth(15);
    this.tweens.add({ targets: c, scale: 0.3, alpha: 0, duration: 400, onComplete: () => c.destroy() });
  }

  mostrarAnuncio(s, cl = '') {
    this.hud.cinta(s, cl);
    this.quitaCinta?.remove();
    this.quitaCinta = this.time.delayedCall(1500, () => this.hud.cinta(''));
  }

  /** La cámara se acerca a donde se pelea y se abre cuando el grupo se separa. */
  encuadrar(dt) {
    const v = this.battle.unidades.filter((u) => !u.ko), cam = this.cameras.main, c = (this.cam ??= { x: 640, y: 360, z: 1 });
    let [x, y, z] = [640, 360, 1];
    if (v.length && !this.cfg.simular && !this.arrastre) {
      const xs = v.map((u) => u.x), ys = v.map((u) => u.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      z = Math.max(1, Math.min(1.55, vista.w / (x1 - x0 + 300), vista.h / (y1 - y0 + 390)));
      x = (x0 + x1) / 2; y = (y0 + y1) / 2 - 20;
    }
    const k = 1 - Math.exp(-dt * 1.6);
    c.z += (z - c.z) * k; c.x += (x - c.x) * k; c.y += (y - c.y) * k;
    const mw = vista.w / 2 / c.z, mh = vista.h / 2 / c.z, dentro = (n, a, b) => Math.max(a, Math.min(b, n));
    cam.setZoom(vista.k * c.z).centerOn(dentro(c.x, vista.x0 + mw, vista.x1 - mw), dentro(c.y, vista.y0 + mh, vista.y1 - mh));
    this.input.activePointer.updateWorldPoint(cam);
  }

  // ===== Bucle =====
  update(_t, delta) {
    const b = this.battle;
    const dt = Math.min(delta / 1000, 0.05);
    if (!this.pausa && !b.fin) {
      const pasos = Math.ceil(this.velocidad);
      for (let k = 0; k < pasos && !b.fin; k++) b.update(dt * this.velocidad / pasos);
    }
    if (this.sel?.ko) this.seleccionar(b.aliados('L')[0]);
    this.encuadrar(Math.min(delta / 1000, 0.05));
    this.dibujar();
    this.hud.pintar();
    this.mostrarTextos();
    this.mostrarFx();

    if (b.fin) {
      if (this.finT === 0) {
        const g = b.fin.ganador;
        this.mostrarAnuncio(g === 'empate' ? 'Empate' : g === 'L' ? '¡Victoria!' : 'Derrota', g === 'L' ? 'gana10' : 'pierde10');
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
      const cb = ba.equipo === 'L' ? 0x9fd0f0 : 0xffb0b0;
      bola(g, ba.x, ba.y, ba.radio, cb, 0.16); anillo(g, ba.x, ba.y, ba.radio, cb, Math.min(1, ba.t), 4);
    }
    // Áreas a punto de estallar
    for (const a of b.areas) {
      const c = Phaser.Display.Color.HexStringToColor(a.color).color;
      anillo(g, a.x, a.y, a.radio, c, 0.9, 4);
      bola(g, a.x, a.y, a.radio * (1 - a.t / a.t0), c, 0.14 + 0.25 * (1 - a.t / a.t0));
    }
    // Sombras, órdenes y selección
    for (const u of b.unidades) {
      if (!this.sprites.has(u)) this.sprites.set(u, figuraCombate(this, u.x, u.y, u.id, ESCALA).setOrigin(0.5, 0.8).setFlipX(u.equipo === 'R'));
      const img = this.sprites.get(u);
      if (img.gesto !== u.gesto) {
        img.gesto = u.gesto;
        // El golpe ya ha salido: la animación arranca justo antes del impacto
        if (img.atacar) { img.corre = false; img.atacando = b.t + img.atacar(this.velocidad).total / 1000; }
      }
      // Quien pelea cuerpo a cuerpo corre mientras se mueve
      if (img.correr && !u.ko && !(img.atacando > b.t)) {
        if (Math.hypot(u.x - (img.xa ?? u.x), u.y - (img.ya ?? u.y)) > 0.3) img.movido = b.t;
        const corre = b.t - (img.movido ?? -1) < 0.12;
        if (corre !== !!img.corre) { img.corre = corre; if (corre) img.correr(this.velocidad); else img.quieto(); }
      }
      img.xa = u.x; img.ya = u.y;
      if (img.anims.isPlaying) img.anims.timeScale = this.pausa || u.ko ? 0 : this.velocidad;
      if (u.ko) { img.setVisible(false); continue; }
      bola(g, u.x, u.y + 8, 26, 0x2a2042, 0.4, 7);
      anillo(g, u.x, u.y + 8, 30, u.equipo === 'L' ? 0x5f9cf5 : 0xf0605a, 0.95, 4, 11);
      if (u === this.sel) { anillo(g, u.x, u.y + 8, 37, 0x2a2042, 0.8, 6, 15); anillo(g, u.x, u.y + 8, 37, 0xffc93c, 1, 4, 13); }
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
    // El rival al que van todos
    const foco = b.grupos.L.fijo || b.grupos.L.foco;
    if (foco && !foco.ko && !this.cfg.simular) {
      const f = b.grupos.L.fijo ? 1 : 0.6, y = foco.y - 130 + Math.sin(this.time.now / 160) * 4, c = b.grupos.L.fijo ? 0xffc93c : 0xffffff;
      gt.fillStyle(0x2a2042, f).fillTriangle(foco.x - 13, y - 3, foco.x + 13, y - 3, foco.x, y + 16).fillStyle(c, f).fillTriangle(foco.x - 8, y, foco.x + 8, y, foco.x, y + 11);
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
      const c = Phaser.Display.Color.HexStringToColor(pr.color).color;
      bola(gt, pr.x, pr.y, pr.radio * 1.9, c, 0.25); bola(gt, pr.x, pr.y, pr.radio * 1.1, c, 1); bola(gt, pr.x, pr.y, pr.radio * 0.6, 0xffffff, 0.95);
    }
    // Barras de vida y maná, cargas y estados
    for (const u of b.unidades) {
      if (u.ko) continue;
      const x = u.x - 29, y = u.y - 104;
      gt.fillStyle(0x2a2042, 1).fillRect(x - 2, y - 2, 62, 16);
      barra(gt, x, y, 58, 8, u.vida / u.vidaMax, u.equipo === 'L' ? COL.vida : COL.mal);
      const verMana = u.equipo === 'L' || !u.oculto;
      if (verMana) barra(gt, x, y + 9, 58, 3, u.mana / u.manaMax, u.oculto ? 0x7a6aa8 : COL.mana);
      if (u.oculto) {
        anillo(gt, u.x, u.y - 14, 26, 0xb79aff, 0.5 + 0.3 * Math.sin(this.time.now / 200), 2);
        if (u.equipo === 'L') for (let k = 0; k < u.cargas; k++) gt.fillStyle(COL.hielo, 1).fillRect(x + k * 9, y - 7, 7, 4);
      }
      if (u.aturdido > 0) gt.fillStyle(0xffffff, 1).fillCircle(u.x - 8 + Math.sin(this.time.now / 100) * 6, y - 10, 2.5);
      if (u.provocadoPor) gt.fillStyle(COL.oro, 1).fillTriangle(u.x - 4, y - 12, u.x + 4, y - 12, u.x, y - 4);
    }
  }

  mostrarFx() {
    const b = this.battle, gt = this.gTop, g2 = this.g;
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
          rayoPx(gt, f.x1, f.y1, f.x2, f.y2, f.ancho * a, c);
          break;
        }
        case 'estela': {
          const c = Phaser.Display.Color.HexStringToColor(f.color).color;
          trazo(gt, f.x1, f.y1, f.x2, f.y2, 10 * a, c, 0.6);
          break;
        }
        case 'explosion': case 'onda': {
          const c = Phaser.Display.Color.HexStringToColor(f.color).color;
          if (f.tipo === 'explosion') { bola(gt, f.x, f.y, f.radio, c, 0.35 * a); bola(gt, f.x, f.y, f.radio * 0.55 * a, 0xffffff, 0.5 * a); }
          if (f.tipo === 'onda') anillo(g2, f.x, f.y, f.radio * (1.2 - a * 0.4), c, a * 0.45, 4); else anillo(gt, f.x, f.y, f.radio * (1.2 - a * 0.4), c, a, 6);
          break;
        }
        case 'tajo': case 'impacto':
          if (!f.hecho) { f.hecho = true; if (!this.cfg.simular) impacto(this, f.x, f.y - 34, { clase: f.tipo === 'tajo' ? 'tajo' : 'magia', color: 0xffd35c, dir: Math.random() < 0.5 ? 1 : -1, vel: this.velocidad * 1.5 }); }
          break;
        case 'bloqueo': bola(gt, f.x, f.y, 10, 0x9fd0f0, a); break;
        case 'cura': anillo(gt, f.x, f.y - 14, 24 * (1.5 - a), 0x7be3a0, a, 4); break;
        case 'ko': bola(gt, f.x, f.y - 14, 30 * (1.4 - a), 0xef5a66, a * 0.6); break;
        case 'firma':
          if (!f.anunciada) { f.anunciada = true; this.mostrarAnuncio(f.nombre, 'corta10'); this.cameras.main.shake(250, 0.006); }
          break;
        default: break;
      }
    }
  }

  mostrarTextos() {
    const b = this.battle;
    while (b.textos.length) {
      const t = b.textos.shift();
      if (t.n && this.cfg.simular) continue;
      const junto = t.n && this.textosFlotantes.find((o) => o.de === t.de && this.time.now - o.nace < 420);
      if (junto) { junto.n += t.n; junto.setText(String(junto.n)); if (t.color === '#ffd166') junto.setColor(t.color); junto.setScale(1.15); continue; }
      if (this.textosFlotantes.length > 24) continue;
      const obj = this.add.text(t.x, t.y - 34, sinLig(t.s), { fontFamily: FUENTE_TITULO, fontSize: t.n ? '30px' : '20px', color: t.color, stroke: '#2a2042', strokeThickness: 6, resolution: nitidez() }).setOrigin(0.5).setDepth(30);
      Object.assign(obj, { de: t.de, n: t.n, nace: this.time.now });
      this.textosFlotantes.push(obj);
      this.tweens.add({
        targets: obj, y: t.y - 74, alpha: 0, duration: 900,
        onComplete: () => { obj.destroy(); this.textosFlotantes.splice(this.textosFlotantes.indexOf(obj), 1); },
      });
    }
  }
}
