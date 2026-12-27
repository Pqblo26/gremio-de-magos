// Combate 5v5 por turnos con menús (liga, historia y batalla rápida).
// Cada ronda eliges la acción de tus cinco magos; luego todo se resuelve por velocidad
// y la escena lo anima: pasos al frente, rayos, proyectiles, números de daño y KO.
import Phaser from 'phaser';
import { SOBRA, vista } from '../core/pantalla.js';
import { DATA } from '../core/data.js';
import { texturaDe, texturaSello, escalar, esPng, figuraCombate } from '../core/sprites.js';
import { texto, barra, COL, HEX, FUENTE, FUENTE_TITULO } from '../core/ui.js';
import { TurnBattle, MAX_RONDAS } from '../battle/TurnBattle.js';
import { multEscuela } from '../battle/rules.js';
import { musica, sfx } from '../core/sonido.js';
import { abrirReglas, reglasPrimeraVez } from '../interfaz/guia.js';
import { abrirSonido } from '../interfaz/ventana.js';
import { abrirAuto } from '../interfaz/auto.js';
import { montarTurnos } from '../interfaz/turnos.js';
import { ico, icoHechizo, t as limpio } from '../interfaz/capa.js';
import { verEscena, bajarEscena, rutaEscena, ultisEnteras } from '../interfaz/escena.js';
import { leerAuto } from '../core/auto.js';
import { texturaFondo, cubrir, ambiente, entrada } from '../core/fondos.js';
import { campoDe } from '../core/hudCombate.js';
import { discoPx, aroPx, orbePx, rayoPx, anillo } from '../core/pixelFx.js';
import { impacto, claseDe, tonoDe } from '../core/impactos.js';
import { texturaCirculoMagico } from '../core/circuloMagico.js';

const COLUMNAS = { L: [486, 336, 180], R: [794, 944, 1100] }; // x por fila (vanguardia, media, retaguardia)
const ALTO_PERSONAJE = 10.6; // escala de placeholder (14 px -> ~148 px)
const PIES = 408; // línea media de los pies
// En ventanas anchas los bandos se separan un poco para ocupar el campo
const abrir = (x) => 640 + (x - 640) * Math.min(1.1, vista.w / 1280);

/** Flecha de píxeles que apunta hacia abajo, con la punta en (x, y). */
function flecha(scene, x, y, w, color) {
  const g = scene.add.graphics({ x, y }), p = 4, n = Math.round(w / p / 2);
  for (let i = 0; i <= n; i++) g.fillStyle(0x2a2042, 1).fillRect(-(i + 1) * p, -(i + 1) * p - (i === n ? p : 0), (i + 1) * 2 * p, p + (i === n ? p : 0));
  for (let i = 1; i <= n; i++) g.fillStyle(color, 1).fillRect(-i * p, -(i + 1) * p, i * 2 * p, p);
  return g;
}

export class TurnBattleScene extends Phaser.Scene {
  constructor() { super('TurnBattle'); }

  create(data) {
    this.cfg = { ...data, escena: 'TurnBattle' };
    musica(data.musica || 'combate');
    const rival = data.rival || DATA.equipos.rivales.halcon_gris;
    this.b = new TurnBattle({
      simular: data.simular,
      L: { nombre: data.nombre || 'Tu gremio', cartas: data.titulares, formacion: data.formacion, mods: data.mods, bonus: data.bonus },
      R: { nombre: rival.nombre, cartas: rival.titulares, formacion: rival.formacion, mods: rival.mods, bonus: rival.bonus },
    });
    this.leerOrdenes();
    window.__tb = this.b;
    this.vel = data.simular ? 5 : Number(localStorage.getItem('gremio_vel_turnos')) || 1;
    this.auto = !data.simular && !(data.modo === 'duelo' && data.local) && localStorage.getItem('gremio_auto_si') === '1';
    this.vivo = true;
    this.events.once('shutdown', () => { this.vivo = false; this.hud?.quitar(); });
    this.modo = 'inicio'; this.rendido = null;
    this.dueloLocal = data.modo === 'duelo' && data.local;
    this.lado = 'L'; this.ordenesUno = null;
    this.acciones = new Map();
    this.vis = new Map(); // vida mostrada (se anima golpe a golpe)

    this.dibujarEscenario(rival);
    this.crearUnidades();
    this.crearHUD();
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

  async cartel(s, ms = 900, cl = '') {
    const [a, sub] = s.split('\n');
    this.hud.cinta(a, sub, cl);
    await this.esperar(ms + 260);
    this.hud.cinta('');
    await this.esperar(120);
  }

  // ===================== Escenario =====================
  dibujarEscenario(rival) {
    // Campo pintado (640×260, se ve al doble) según el modo, la era o el gremio rival
    entrada(this);
    const lugar = campoDe({ ...this.cfg, rival });
    const c = this.add.container(0, 0).setDepth(0);
    this.campo = cubrir(this.add.image(0, 0, texturaFondo(this, `campo_${lugar}`, 640, 260)));
    c.add(this.campo);
    ambiente(this, c, { aldea: 'petalos', patio: 'hojas', coliseo: 'hojas', capital: 'petalos', sur: 'petalos', bosque: 'luciernagas', paramo: 'cenizas', nieve: 'nieve', examen: 'hojas', torre: 'chispas', semanal: 'mana' }[lugar], [vista.x0, 60, vista.w, 620]);
  }

  // ===================== Unidades =====================
  posiciones() {
    const pos = new Map();
    for (const lado of ['L', 'R']) {
      for (let fila = 0; fila < 3; fila++) {
        const grupo = this.b.unidades.filter((u) => u.equipo === lado && u.fila === fila).sort((a, b) => a.y - b.y);
        const n = grupo.length;
        grupo.forEach((u, i) => {
          const y = [[PIES], [PIES - 68, PIES + 78], [PIES - 108, PIES + 6, PIES + 118]][Math.min(n, 3) - 1][i] ?? PIES;
          // Con tres en la misma fila, el del centro se adelanta un poco para que no se tapen.
          const dx = (lado === 'L' ? -1 : 1) * ((y - PIES) * 0.12 + (n === 3 && i === 1 ? -36 : 0));
          pos.set(u, { x: abrir(COLUMNAS[lado][fila] + dx), y });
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
      const sombra = discoPx(this, p.x, p.y, 52, 0x2a2042, 0.45, 11).setDepth(p.y / 100 + 2);
      const aura = this.add.image(p.x, p.y + 2, texturaCirculoMagico(this)).setTint(0xffc93c).setAlpha(0).setDepth(p.y / 100 + 2);
      const img = figuraCombate(this, p.x, p.y + 4, u.id, ALTO_PERSONAJE).setOrigin(0.5, 1).setDepth(p.y / 100 + 3);
      if (u.equipo === 'R' && esPng(key)) img.setFlipX(true);
      img.setInteractive({ useHandCursor: true, pixelPerfect: false });
      img.on('pointerdown', () => this.clicUnidad(u));
      img.on('pointerover', () => this.info(u));
      img.on('pointerout', () => this.info(null));
      const barras = this.add.graphics().setDepth(9); // por delante de las cabezas de la fila de abajo
      const estado = texto(this, p.x, p.y + 22, '', 12, HEX.tenue, { stroke: '#000', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(9);
      // Respiración: pequeño balanceo en reposo
      const escala = img.scaleY;
      const alto = img.displayHeight;
      const resp = this.tweens.add({ targets: img, scaleY: escala * 1.025, yoyo: true, repeat: -1, duration: 900 + (u.uid % 5) * 90, ease: 'Sine.InOut' });
      this.vista.set(u, { img, sombra, aura, barras, estado, x: p.x, y: p.y, resp, escala, get alto() { return img.altura ? img.altura * escala : alto; } });
      this.vis.set(u, u.vida);
    }
    // Sellos: cristales flotando al fondo de cada bando
    this.vistaSello = {};
    for (const lado of ['L', 'R']) {
      const s = this.b.sellos[lado];
      const x = abrir(lado === 'L' ? 62 : 1218), y = 376;
      const glow = discoPx(this, x, y + 88, 58, lado === 'L' ? 0x6f9cff : 0xef5a66, 0.35, 11).setDepth(5);
      const img = this.add.image(x, y, texturaSello(this, lado)).setScale(4.2).setDepth(5);
      this.tweens.add({ targets: img, y: y - 10, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.InOut' });
      const barras = this.add.graphics().setDepth(6);
      const etiqueta = texto(this, x, y + 108, '', 16, '#ffffff', { stroke: '#2a2042', strokeThickness: 6, sinPlaca: true, align: 'center' }).setOrigin(0.5, 0).setDepth(6);
      img.setInteractive({ useHandCursor: true });
      img.on('pointerdown', () => this.clicUnidad(s));
      img.on('pointerover', () => this.info(s));
      img.on('pointerout', () => this.info(null));
      this.vistaSello[lado] = { img, glow, barras, etiqueta, x, y };
      this.vis.set(s, s.vida);
    }
    this.flechaTurno = flecha(this, 0, 0, 24, 0xffc93c).setDepth(25).setVisible(false);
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
      const w = 92, x = v.x - w / 2, y = v.y + 12;
      v.barras.fillStyle(0x2a2042, 0.9).fillRect(x - 3, y - 3, w + 6, 15);
      barra(v.barras, x, y, w, 9, vida / u.vidaMax, u.equipo === 'L' ? COL.vida : 0xe07a5f);
      if (u.escudo > 0) v.barras.fillStyle(0x9fd0f0, 1).fillRect(x, y - 3, Math.min(w, (u.escudo / u.vidaMax) * w), 2);
      // El motor ya ha resuelto la ronda entera: los estados no se adelantan a lo que se ve
      if (this.modo === 'animando') continue;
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
      barra(v.barras, v.x - 48, v.y + 94, 96, 10, this.vis.get(s) / s.max, lado === 'L' ? 0x6f9cff : 0xef5a66);
      const exp = this.b.selloExpuesto(lado);
      v.etiqueta.setText(exp ? '¡Expuesto!' : 'Sello').setColor(exp ? '#ff8f9c' : '#ffffff');
    }
  }

  // ===================== HUD superior =====================
  crearHUD() {
    this.hechos = new Set();
    const mios = () => this.b.unidades.filter((u) => u.equipo === 'L').map((u) => u.id);
    this.hud = montarTurnos(this, {
      auto: () => this.alternarAuto(), ayuda: () => abrirReglas('turnos'), sonido: () => abrirSonido(), rendirse: () => this.rendirse(),
      ordenes: () => abrirAuto(mios(), { mods: this.cfg.mods || {}, ordenes: this.b.bonus.L.ordenes || {} }, () => this.leerOrdenes()),
      velocidad: () => { this.vel = { 1: 2, 2: 3, 3: 5 }[this.vel] || 1; if (!this.cfg.simular) localStorage.setItem('gremio_vel_turnos', String(this.vel)); this.hud.pintar(); },
      carta: (i) => { this.cursor = i; this.confirmar(); }, mirar: (i) => { if (this.modo === 'menu' && this.items?.[i]) { this.cursor = i; this.pintarMano(); } },
      unidad: (uid) => { const u = this.b.unidades.find((x) => x.uid === uid); if (this.modo === 'objetivo') this.clicUnidad(u); else this.volverA(u); },
    });
    if (this.cfg.simular || this.dueloLocal) this.hud.apagar('ordenes');
    if (this.cfg.simular) { this.hud.apagar('auto'); this.hud.apagar('rendirse'); }
    this.refrescarHUD();
  }

  refrescarHUD() { this.hud?.pintar(); }

  refrescarGrupo() { this.hud?.pintar(); }

  log(s, cl = '') { this.hud.aviso(s, cl); }

  // ===================== Cartas de acción =====================
  /** items: [{ nombre, icono, sub, ok, desc, run }] */
  lista(items) {
    this.items = items;
    this.hud.mano(items.length ? items : null);
    this.cursor = Math.max(0, items.findIndex((it) => it.ok !== false));
    if (items.length) this.pintarMano();
  }

  pintarMano() {
    const it = this.items?.[this.cursor];
    this.hud.elegida(this.cursor);
    this.hud.explicar(it && `<b class="t">${limpio(it.titulo || it.nombre)}</b><p>${limpio(it.desc || '')}</p>${it.extra || ''}`);
  }

  confirmar() {
    if (this.modo === 'objetivo') { const it = this.items?.[this.cursor]; if (it?.volver) this.volver(); else this.elegirObjetivo(this.objetivos[this.cursorObj]); return; }
    const it = this.items?.[this.cursor];
    if (!it || this.modo !== 'menu') return;
    this.pintarMano();
    if (it.ok === false) { sfx('atras'); return; }
    sfx('ok');
    it.run();
  }

  tecla(k) {
    if (document.querySelector('.ventana7')) return;
    if (this.modo === 'objetivo') {
      if (['ArrowLeft', 'ArrowUp'].includes(k)) this.moverObjetivo(-1);
      else if (['ArrowRight', 'ArrowDown'].includes(k)) this.moverObjetivo(1);
      else if (k === 'Enter' || k === ' ') this.elegirObjetivo(this.objetivos[this.cursorObj]);
      else if (k === 'Escape' || k === 'Backspace') this.volver();
      return;
    }
    if (this.modo !== 'menu' || !this.items?.length) return;
    if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(k)) {
      this.cursor = (this.cursor + (['ArrowLeft', 'ArrowUp'].includes(k) ? -1 : 1) + this.items.length) % this.items.length;
      sfx('menu');
      this.pintarMano();
    } else if (k === 'Enter' || k === ' ') this.confirmar();
    else if (k === 'Escape' || k === 'Backspace') this.volver();
    else if (/^[1-9]$/.test(k) && this.items[k - 1]) { this.cursor = k - 1; this.confirmar(); }
  }

  // ===================== Flujo de la ronda =====================
  // Solo cambia la recogida de órdenes. El motor recibe las mismas acciones
  // simultáneas que en un combate contra la IA.
  cambiarJugador(lado) {
    this.modo = 'relevo';
    this.lado = lado;
    this.actual = null;
    this.lista([]);
    this.marcarActual();
    this.log('');
    this.hud.relevo(lado, () => {
      this.pendientes = this.b.aliados(lado);
      this.idx = 0;
      this.siguienteEleccion();
    });
  }

  completarOrdenes() {
    if (this.dueloLocal && this.lado === 'L') {
      this.ordenesUno = this.acciones;
      this.acciones = new Map();
      this.cambiarJugador('R');
      return;
    }
    if (this.dueloLocal) {
      this.acciones = new Map([...this.ordenesUno,...this.acciones]);
      this.ordenesUno = null;
    }
    this.resolver();
  }

  /** Rendirse cuenta como derrota. En el duelo local se rinde quien está dando las órdenes. */
  rendirse() {
    if (this.modo === 'fin' || this.rendido) return;
    this.rendido = this.dueloLocal ? this.lado : 'L';
    if (['menu', 'objetivo'].includes(this.modo)) this.cerrarRendicion();
  }

  cerrarRendicion() {
    this.b.fin = { ganador: this.rendido === 'L' ? 'R' : 'L', motivo: 'rendicion' };
    this.terminar();
  }

  empezarRonda() {
    if (!this.vivo || this.modo === 'fin') return;
    if (this.rendido) { this.cerrarRendicion(); return; }
    this.rondaActual = this.b.ronda;
    this.acciones = new Map(); this.hechos.clear(); this.turnoDe = null;
    for (const u of this.b.unidades) this.vis.set(u, u.vida);
    for (const s of Object.values(this.b.sellos)) this.vis.set(s, s.vida);
    this.refrescarHUD();
    this.refrescarUnidades();
    if (this.cfg.simular) { this.resolver(); return; }
    if (this.dueloLocal) return this.cambiarJugador('L');
    if (this.b.ronda === 1 && !this.auto) reglasPrimeraVez('turnos');
    this.pendientes = this.b.aliados('L');
    this.idx = 0;
    if (this.auto) { this.modo = 'menu'; this.turnoAuto(); return; }
    this.siguienteEleccion();
  }

  siguienteEleccion() {
    while (this.idx < this.pendientes.length && this.pendientes[this.idx].aturdido > 0) {
      this.acciones.set(this.pendientes[this.idx].uid, { tipo: 'defender' });
      this.idx++;
    }
    if (this.idx >= this.pendientes.length) { this.completarOrdenes(); return; }
    this.actual = this.pendientes[this.idx];
    this.menuPrincipal();
  }

  marcarActual() {
    const u = this.actual;
    for (const [w, v] of this.vista) v.aura.setAlpha(w === u ? 0.85 : 0);
    if (u) {
      const v = this.vista.get(u);
      this.flechaTurno.setPosition(v.x, v.y - v.alto - 4).setVisible(true);
    } else this.flechaTurno.setVisible(false);
    this.refrescarGrupo();
  }

  menuPrincipal() {
    this.modo = 'menu';
    const u = this.actual, b = this.b;
    this.marcarActual();
    this.log(`¿Qué hace ${u.carta.nombre}?`, u.equipo);
    const firma = u.carta.firma && DATA.habilidades[u.carta.firma], res = b.resonancia[u.equipo];
    const firmaYa = [...this.acciones.values()].some((a) => a.tipo === 'firma');
    const melee = u.carta.basico === 'melee';
    const hechizos = u.carta.habilidades.map((id, i) => {
      const h = DATA.habilidades[id], acc = { tipo: 'hab', i }, coste = b.coste(u, h), rec = Math.floor(h.cd / 3), espera = u.cds[i];
      return { nombre: h.nombre, icono: icoHechizo(id), cl: 'hechizo10', ok: b.puedeUsar(u, acc), sub: espera > 0 ? `${ico('temporada', 2)}${espera}` : `${ico('pocion', 2)}${coste}`, desc: h.desc || '',
        extra: `<p class="nota10">${espera > 0 ? `Se está recargando: ${espera} ${espera === 1 ? 'ronda' : 'rondas'}.` : u.mana < coste ? `Le falta maná: tiene ${Math.round(u.mana)} y cuesta ${coste}.` : rec ? `Después descansa ${rec} ${rec === 1 ? 'ronda' : 'rondas'}.` : 'Se puede usar cada ronda.'}</p>${this.eficaces(u, h)}`, run: () => this.pedirObjetivo(acc) };
    });
    this.lista([
      { nombre: 'Atacar', icono: melee ? 'espadas' : 'baston', cl: 'ataque10', sub: 'Gratis', desc: melee ? 'Golpe cuerpo a cuerpo. Solo alcanza a la primera fila.' : 'Disparo mágico. Alcanza a cualquiera que se vea.', extra: this.eficaces(u, { tipo: 'bolt' }), run: () => this.pedirObjetivo({ tipo: 'basico' }) },
      ...hechizos,
      ...(firma ? [{ nombre: firma.nombre, titulo: `Ulti: ${firma.nombre}`, icono: 'corona', cl: `ulti9 ${res >= 100 && !firmaYa ? 'lista' : ''}`, lleno: Math.min(1, res / 100), sub: res >= 100 ? (firmaYa ? 'Ya hay una' : '¡Lista!') : `${Math.floor(res)} %`, ok: b.puedeUsar(u, { tipo: 'firma' }) && !firmaYa,
        desc: firma.desc || '', extra: '<p class="nota10">Necesita la resonancia llena. Una por ronda.</p>', run: () => this.pedirObjetivo({ tipo: 'firma' }) }] : []),
      { nombre: u.oculto ? 'Ya oculto' : 'Ocultar', titulo: 'Ocultar maná', icono: 'farolillo', cl: 'mini10', chica: 1, ok: !u.oculto, desc: 'Recupera maná más rápido y su próximo hechizo hace un 50 % más por cada ronda oculto (máximo 3). Si le golpean, se rompe.', run: () => this.fijar({ tipo: 'ocultar' }) },
      { nombre: 'Defender', icono: 'murallas', cl: 'mini10', chica: 1, desc: 'Recibe mucho menos daño esta ronda y recupera 10 de maná.', run: () => this.fijar({ tipo: 'defender' }) },
    ]);
  }

  /** Caras de los rivales a los que este hechizo les hace más o menos daño. */
  eficaces(u, h) {
    if (!['beam', 'bolt', 'area', 'dash', 'strike'].includes(h.tipo)) return '';
    const de = (f) => this.b.enemigos(u.equipo).filter((e) => f(multEscuela(u.carta.escuela, e.carta.escuela))).map((e) => this.hud.cara(e, 3.6)).join('');
    const mas = de((x) => x > 1), menos = de((x) => x < 1);
    return mas || menos ? `<div class="contra10">${mas ? `<span class="mas"><b>Más daño</b>${mas}</span>` : ''}${menos ? `<span class="menos"><b>Menos daño</b>${menos}</span>` : ''}</div>` : '';
  }

  pedirObjetivo(acc) {
    const u = this.actual, b = this.b;
    const tipo = b.apunta(u, acc);
    if (tipo === 'nadie') { this.fijar(acc); return; }
    this.accPendiente = acc;
    this.objetivos = tipo === 'aliado' ? b.aliados(u.equipo) : b.objetivosValidos(u, acc);
    if (!this.objetivos.length) { this.fijar(acc); return; }
    this.modo = 'objetivo';
    // Por defecto, el mejor objetivo según la IA (o el aliado más herido).
    const sugerido = tipo === 'aliado' ? this.objetivos.slice().sort((a, c) => a.vida / a.vidaMax - c.vida / c.vidaMax)[0] : b.mejorObjetivo(u, acc);
    this.cursorObj = Math.max(0, this.objetivos.indexOf(sugerido));
    this.log(tipo === 'aliado' ? 'Elige a quién ayuda' : 'Elige a quién ataca', u.equipo);
    this.lista([{ nombre: 'Cancelar', cl: 'mini10 cancela10', chica: 1, volver: true }]);
    this.pintarObjetivos();
  }

  pintarObjetivos() {
    for (const m of this.marcasObjetivo) m.destroy();
    this.marcasObjetivo = [];
    if (this.modo !== 'objetivo') return;
    this.objetivos.forEach((o, i) => {
      const v = this.vistaDe(o);
      const alto = o.sello ? 60 : v.alto, mult = o.sello || o.equipo === this.actual.equipo ? 1 : multEscuela(this.actual.carta.escuela, o.carta.escuela);
      const sel = i === this.cursorObj;
      const m = flecha(this, v.x, v.y - alto - (sel ? 6 : 2), sel ? 32 : 24, sel ? (o.equipo === 'L' ? 0x63d14f : 0xef5a66) : 0xfff6e0).setDepth(26);
      if (sel) this.tweens.add({ targets: m, y: m.y - 8, yoyo: true, repeat: -1, duration: 300 });
      this.marcasObjetivo.push(m);
      if (mult !== 1) this.marcasObjetivo.push(texto(this, v.x, v.y - alto - 34, mult > 1 ? '¡Eficaz!' : 'Poco eficaz', 17, mult > 1 ? '#ffd35c' : '#c9cfe6', { stroke: '#2a2042', strokeThickness: 6, sinPlaca: true, fontFamily: FUENTE, fontStyle: '800' }).setOrigin(0.5, 1).setDepth(26));
    });
    const o = this.objetivos[this.cursorObj];
    this.info(o);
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
    if (this.modo === 'objetivo') { sfx('atras'); this.modo = 'menu'; this.pintarObjetivos(); this.menuPrincipal(); return; }
    // Al mago anterior (saltando aturdidos)
    let j = this.idx - 1;
    while (j >= 0 && this.pendientes[j].aturdido > 0) j--;
    if (j >= 0) this.volverA(this.pendientes[j]);
  }

  /** Vuelve a elegir desde un mago que ya tenía orden. */
  volverA(u) {
    const j = this.pendientes?.indexOf(u) ?? -1;
    if (this.modo !== 'menu' || j < 0 || j >= this.idx || u.aturdido > 0) return;
    sfx('atras');
    for (let k = j; k < this.pendientes.length; k++) this.acciones.delete(this.pendientes[k].uid);
    this.idx = j;
    this.siguienteEleccion();
  }

  /** Relee lo que hace cada personaje en Auto. En el duelo local no cuenta. */
  leerOrdenes() {
    if (this.dueloLocal || (this.cfg.modo === 'duelo' && this.cfg.local)) return;
    this.b.bonus.L = { ...this.b.bonus.L, auto: leerAuto() };
  }

  /** Auto: juega todo el combate hasta que se vuelve a pulsar. En el duelo local solo da las órdenes de este turno. */
  alternarAuto() {
    if (this.dueloLocal) return this.turnoAuto();
    this.auto = !this.auto;
    localStorage.setItem('gremio_auto_si', this.auto ? '1' : '0');
    this.hud.pintar();
    if (this.auto) this.turnoAuto();
    return undefined;
  }

  turnoAuto() {
    if (!['menu', 'objetivo'].includes(this.modo)) return;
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
    if (o && !['menu', 'objetivo'].includes(this.modo)) return;
    if (o) this.hud.explicar(this.hud.persona(o, this.vis.get(o)));
    else if (this.modo === 'menu' && this.items?.length) this.pintarMano();
    else if (this.modo !== 'objetivo') this.hud.explicar('');
  }

  // ===================== Resolución animada =====================
  async resolver() {
    this.modo = 'animando';
    this.actual = null;
    this.marcarActual();
    this.lista([]);
    this.log('');
    if (!this.dueloLocal) this.b.accionesIA('R', this.acciones);
    if (this.cfg.simular) this.b.accionesIA('L', this.acciones);
    this.refrescarGrupo();
    const eventos = this.b.resolverRonda(this.acciones);
    if (ultisEnteras() && !this.cfg.simular) for (const e of eventos) if (e.firma && !this.ultis?.has(e.u.id)) bajarEscena(e.u.id);
    for (const e of eventos) {
      if (!this.vivo) return;
      if (this.rendido) break;
      await this.animarEvento(e);
    }
    if (!this.vivo) return;
    this.turnoDe = null;
    // Fin de ronda: sincronizar con el modelo (regeneración, estados, etc.)
    this.modo = 'cierre';
    this.acciones = new Map();
    for (const u of this.b.unidades) this.vis.set(u, u.vida);
    this.refrescarUnidades();
    this.refrescarGrupo();
    this.refrescarHUD();
    if (this.rendido) { this.cerrarRendicion(); return; }
    if (this.b.fin) { await this.terminar(); return; }
    await this.esperar(250);
    this.empezarRonda();
  }

  async animarEvento(e) {
    const u = e.u, v = this.vista.get(u);
    this.calmar(v);
    if (this.turnoDe && this.turnoDe !== u) this.hechos.add(this.turnoDe);
    this.turnoDe = u;
    this.hud.pintar();
    if (e.tipo === 'aturdido') { this.hud.jugada(u, 'Pierde el turno', 'temporada'); await this.flotar(v.x, v.y - v.alto, '✦ Aturdido ✦', '#f6e27a'); return; }
    if (e.tipo === 'ocultar') {
      this.hud.jugada(u, 'Oculta su maná', 'farolillo');
      sfx('ocultar');
      this.burbuja(v, 0x8a6fd0);
      await this.tw({ targets: v.img, alpha: 0.55, duration: 400 });
      this.refrescarUnidades();
      return;
    }
    if (e.tipo === 'defender') { this.hud.jugada(u, 'Se defiende', 'murallas'); sfx('escudo'); this.burbuja(v, 0x6f9cff); await this.flotar(v.x, v.y - v.alto, 'Defensa', HEX.hielo); return; }
    if (e.tipo === 'liberar') {
      this.hud.jugada(u, `¡Libera su maná! ×${e.m}`, 'farolillo');
      v.img.setAlpha(1);
      sfx('magia');
      this.destello(v.x, v.y - 62, 0xffc93c, 100);
      await this.esperar(300);
      return;
    }
    if (e.tipo !== 'accion') return;
    if (u.ko && this.vis.get(u) <= 0) return; // cayó antes de actuar (no debería pasar)
    const dir = u.equipo === 'L' ? 1 : -1;
    const destino = e.obj ? this.vistaDe(e.obj) : null;
    const tocados = [...new Set(e.golpes.map((g) => g.u))].filter((o) => o !== u);
    this.hud.jugada(u, e.nombre, e.firma ? 'corona' : this.iconoDe(u, e), tocados.length ? tocados : destino && e.obj !== u ? [e.obj] : [], e.firma);
    if (e.estilo !== 'golpe' && e.estilo !== 'proyectil') this.enfocar([u, e.obj, ...tocados]);
    if (e.firma) await this.ulti(u, e.nombre);
    this.clase = claseDe(e.nombre, e.estilo);
    const color = tonoDe(this.clase, Phaser.Display.Color.HexStringToColor(e.color || '#ffffff').color);
    // Paso al frente
    v.resp.pause();
    await this.tw({ targets: [v.img, v.sombra], x: `+=${24 * dir}`, duration: 160, ease: 'Quad.Out' });

    const estilo = e.estilo;
    const melee = estilo === 'golpe' || estilo === 'strike' || estilo === 'dash';
    let fin = 0; // cuándo termina la animación, en el reloj de la escena
    const animar = async () => {
      const t = v.img.atacar(this.vel);
      fin = this.time.now + t.total / this.vel;
      await this.esperar(t.impacto);
    };
    if (!melee) {
      this.conjurar(v, color, e.firma, !!v.img.atacar);
      if (v.img.atacar) await animar();
    }
    if (melee && destino && v.img.atacar) {
      // Corre hasta el rival, le pega con su propia animación y vuelve corriendo
      const x1 = destino.x - 72 * dir;
      v.img.correr?.(this.vel);
      if (estilo === 'dash') this.estela(v, color);
      await this.tw({ targets: v.img, x: x1, y: destino.y + 4, duration: estilo === 'dash' ? 220 : 380, ease: 'Sine.InOut', onUpdate: () => v.sombra.setPosition(v.img.x, v.img.y - 4) });
      v.img.setDepth(destino.y / 100 + 3.05);
      await animar();
      await this.golpes(e, color);
      if (fin > this.time.now) await this.esperar((fin - this.time.now) * this.vel);
      if (v.img.correr) v.img.setFlipX(!v.img.flipX).correr(this.vel);
      await this.tw({ targets: v.img, x: v.x, y: v.y + 4, duration: 320, ease: 'Sine.InOut', onUpdate: () => v.sombra.setPosition(v.img.x, v.img.y - 4) });
      if (v.img.correr) { v.img.setFlipX(u.equipo === 'R'); v.img.quieto(); }
      v.img.setDepth(v.y / 100 + 3);
      v.sombra.setPosition(v.x, v.y);
    } else if (melee) {
      if (destino) {
        const dx = destino.x - 60 * dir - (v.x + 24 * dir);
        this.tweens.add({ targets: v.img, angle: 8 * dir, duration: 120 / this.vel });
        await this.tw({ targets: [v.img, v.sombra], x: `+=${dx}`, y: destino.y + 4, duration: estilo === 'dash' ? 160 : 240, ease: 'Quad.In' });
        this.tweens.add({ targets: v.img, angle: 0, duration: 160 / this.vel });
        if (estilo === 'dash') this.estela(v, color);
        await this.golpes(e, color);
        await this.tw({ targets: v.img, x: v.x, y: v.y + 4, duration: 260, ease: 'Quad.Out' });
        v.sombra.setPosition(v.x, v.y);
      } else await this.golpes(e, color);
    } else if (estilo === 'proyectil' || estilo === 'bolt') {
      for (const gp of e.golpes) {
        const d = this.vistaDe(gp.u);
        sfx(estilo === 'bolt' ? 'rayo' : 'magia');
        await this.proyectil(v.x + 30 * dir, v.y - 66, d.x, d.y - 58, color, estilo === 'bolt' ? 8 : 6);
        await this.golpe(gp, color);
      }
    } else if (estilo === 'beam') {
      const ultimo = e.golpes.length ? this.vistaDe(e.golpes[e.golpes.length - 1].u) : destino;
      sfx('rayo');
      if (ultimo) await this.rayo(v.x + 30 * dir, v.y - 66, ultimo.x, ultimo.y - 58, color);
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
      for (const gp of e.golpes) this.chispas(this.vistaDe(gp.u), 0xffc93c);
      await this.golpes(e, color, 50);
    } else if (estilo === 'taunt') {
      sfx('fuerte');
      this.onda(v.x, v.y - 62, 0xef5a66);
      await this.golpes(e, color);
    } else await this.golpes(e, color);

    this.enfocar(null);
    // Vuelta a su sitio
    if (!melee && fin > this.time.now) await this.esperar((fin - this.time.now) * this.vel);
    await this.tw({ targets: [v.img, v.sombra], x: v.x, duration: 180 });
    v.img.setY(v.y + 4);
    v.resp.resume();
    this.refrescarUnidades();
    this.refrescarGrupo();
    this.refrescarHUD();
    await this.esperar(160);
  }

  iconoDe(u, e) {
    const id = u.carta.habilidades.find((k) => DATA.habilidades[k].nombre === e.nombre);
    return id ? icoHechizo(id) : e.estilo;
  }

  /** Oscurece el campo y a quien no participa en el hechizo. null lo deja como estaba. */
  enfocar(l) {
    this.campo.setTint(l ? 0x8a86b0 : 0xffffff);
    for (const [u, v] of this.vista) if (!v.caido) { if (l && !l.includes(u)) v.img.setTint(0x8a86b0); else v.img.clearTint(); }
  }

  /** Quien lanza un hechizo: círculo mágico a sus pies, un saltito y un destello de su color. */
  conjurar(v, color, firma = false, animado = false) {
    const circ = this.add.image(v.x, v.y + 2, texturaCirculoMagico(this)).setScale(firma ? 2.5 : 1.75).setTint(color)
      .setDepth(v.img.depth - 0.5).setAlpha(0);
    this.tweens.add({ targets: circ, alpha: 0.9, duration: 120 / this.vel, yoyo: true, hold: 380 / this.vel, onComplete: () => circ.destroy() });
    this.tweens.add({ targets: circ, scaleX: circ.scaleX * 1.25, duration: 600 / this.vel });
    if (animado) return;
    const y0 = v.img.y;
    this.tweens.add({ targets: v.img, y: y0 - 10, yoyo: true, duration: 140 / this.vel, ease: 'Quad.Out', onComplete: () => v.img.setY(y0) });
    v.img.setTint(color);
    this.time.delayedCall(160 / this.vel, () => { if (v.caido) v.img.setTint(0x777788); else v.img.clearTint(); });
  }

  /** Corta el temblor de un golpe anterior para que nadie se quede fuera de su sitio. */
  calmar(v) { if (v?.sacude?.isPlaying?.()) { v.sacude.stop(); v.img.setX(v.x); } }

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
    const alto = o.sello ? 60 : v.alto;
    if (gp.cura) {
      this.vis.set(o, Math.min(o.vidaMax, this.vis.get(o) + gp.cura));
      this.flotar(v.x, v.y - alto, `+${gp.cura}`, '#8df07c', 38, true);
    } else if (gp.escudo) {
      this.flotar(v.x, v.y - alto, `Escudo ${gp.escudo}`, HEX.hielo, 18);
    } else if (gp.buff) {
      this.flotar(v.x, v.y - alto, gp.buff, HEX.oro, 18);
    } else if (gp.n !== undefined) {
      this.vis.set(o, Math.max(0, this.vis.get(o) - gp.n));
      const fuerte = gp.esc > 1, flojo = gp.esc < 1;
      sfx(gp.sello ? 'sello' : fuerte || gp.n >= 40 ? 'fuerte' : 'golpe');
      impacto(this, v.x, v.y - alto * 0.5, { clase: this.clase, color, fuerte: fuerte || gp.n >= 40, dir: o.equipo === 'R' ? 1 : -1, vel: this.vel });
      v.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(90 / this.vel, () => { v.img.clearTint(); v.img.setTintMode(Phaser.TintModes.MULTIPLY); if (v.caido) v.img.setTint(0x777788); });
      this.calmar(v);
      v.sacude = this.tweens.add({ targets: v.img, x: v.x + 7, yoyo: true, repeat: 2, duration: 40 / this.vel, onComplete: () => v.img.setX(v.x) });
      if (gp.n >= 40 || gp.sello) this.cameras.main.shake(120 / this.vel, 0.004);
      this.flotar(v.x, v.y - alto, `${gp.n}`, fuerte ? '#ffd35c' : flojo ? '#c9cfe6' : '#ffffff', fuerte || gp.n >= 40 ? 50 : 38, true);
      if (!o.sello) { const lado = o.equipo === 'L' ? -1 : 1; this.tweens.add({ targets: v.img, angle: 6 * lado, yoyo: true, duration: 110 / this.vel, onComplete: () => { if (!v.caido) v.img.setAngle(0); } }); }
      if (fuerte) this.flotar(v.x, v.y - alto - 44, '¡Eficaz!', '#ffd35c', 19);
      if (flojo) this.flotar(v.x, v.y - alto - 40, 'Poco eficaz', '#c9cfe6', 17);
      if (gp.absorbido) this.flotar(v.x + 40, v.y - alto + 20, `-${gp.absorbido} escudo`, HEX.hielo, 13);
      if (gp.descubre) { v.img.setAlpha(1); this.flotar(v.x, v.y - alto - 60, 'Descubierto', '#c9b6ff', 15); }
      if (gp.drenado) { const w = this.vistaDe(gp.autor); this.vis.set(gp.autor, Math.min(gp.autor.vidaMax, this.vis.get(gp.autor) + gp.drenado)); this.flotar(w.x, w.y - w.alto, `+${gp.drenado}`, '#8df07c', 30, true); }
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
    this.log(`¡${o.carta.nombre} queda fuera de combate!`, 'mal10');
    this.time.delayedCall(1100 / this.vel, () => { if (this.modo === 'animando') this.log(''); });
    v.caido = true;
    v.img.sinMovimiento = true; v.img.stop();
    sfx('ko');
    v.resp.stop();
    v.img.setTint(0x777788);
    v.aura.setAlpha(0);
    await this.tw({ targets: v.img, angle: o.equipo === 'L' ? -80 : 80, alpha: 0.35, y: v.y + 10, duration: 420, ease: 'Quad.In' });
    v.sombra.setAlpha(0.15);
    this.refrescarUnidades();
  }

  // ===================== Efectos =====================
  flotar(x, y, s, color, size = 22, cifra = false) {
    // Si sale otro texto en el mismo sitio, los siguientes se apartan a los lados en vez de taparse
    const ya = (this.flotando ??= []).filter((o) => o.activo && Math.abs(o.x - x) < 40 && Math.abs(o.y - y) < 40), marca = { x, y, activo: true };
    this.flotando = this.flotando.filter((o) => o.activo).concat(marca);
    if (ya.length) { x += (ya.length % 2 ? 1 : -1) * 62; y -= Math.floor((ya.length + 1) / 2) * 26 - 10; }
    const t = texto(this, x, y, s, size, color, { stroke: '#2a2042', strokeThickness: cifra ? 9 : 6, sinPlaca: true, ...(cifra ? { fontFamily: FUENTE_TITULO } : { fontFamily: FUENTE, fontStyle: '800' }) }).setOrigin(0.5, 1).setDepth(40).setScale(cifra ? 1.5 : 0.6);
    this.tweens.add({ targets: t, scale: 1, duration: 120 / this.vel, ease: 'Back.Out' });
    return this.tw({ targets: t, y: y - 36, alpha: 0, duration: 750, delay: 250 }).then(() => { marca.activo = false; t.destroy(); });
  }

  destello(x, y, color, r) {
    const c = discoPx(this, x, y, r * 0.4, color, 0.8).setDepth(35);
    const w = discoPx(this, x, y, r * 0.2, 0xffffff, 0.9).setDepth(36);
    this.tweens.add({ targets: [c, w], scale: 2.4, alpha: 0, duration: 260 / this.vel, onComplete: () => { c.destroy(); w.destroy(); } });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = this.add.rectangle(x, y, i % 2 ? 4 : 6, i % 2 ? 4 : 6, i % 3 ? color : 0xffffff).setDepth(36);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.7, alpha: 0, duration: 320 / this.vel, onComplete: () => p.destroy() });
    }
  }

  async proyectil(x0, y0, x1, y1, color, r) {
    const p = orbePx(this, x0, y0, r, color).setDepth(34);
    this.tweens.add({ targets: p, scale: 1.18, yoyo: true, repeat: -1, duration: 70 });
    const estela = this.time.addEvent({ delay: 25, loop: true, callback: () => {
      const lado = 4 + Math.round(Math.random() * 3) * 2;
      const t = this.add.rectangle(p.x + (Math.random() - 0.5) * r, p.y + (Math.random() - 0.5) * r * 1.6, lado, lado, Math.random() < 0.25 ? 0xffffff : color, 0.75).setDepth(33);
      this.tweens.add({ targets: t, scale: 0.2, alpha: 0, duration: 220, onComplete: () => t.destroy() });
    } });
    await this.tw({ targets: p, x: x1, y: y1, duration: 320, ease: 'Linear' });
    estela.remove();
    this.tweens.killTweensOf(p);
    p.destroy();
  }

  async rayo(x0, y0, x1, y1, color) {
    const g = this.add.graphics().setDepth(34);
    const carga = orbePx(this, x0, y0, 6, color).setDepth(35);
    await this.tw({ targets: carga, scale: 3, duration: 220 });
    const o = { k: 0 };
    await this.tw({ targets: o, k: 1, duration: 160, onUpdate: () => {
      g.clear();
      const x = x0 + (x1 - x0) * o.k, y = y0 + (y1 - y0) * o.k;
      rayoPx(g, x0, y0, x, y, 10, color);
    } });
    // Pequeña actualización manual por si onUpdate no se llamó
    g.clear();
    rayoPx(g, x0, y0, x1, y1, 12, color);
    // Chispas a lo largo del rayo
    for (let i = 0; i < 12; i++) {
      const k = Math.random(), px = x0 + (x1 - x0) * k, py = y0 + (y1 - y0) * k;
      const c = this.add.rectangle(px, py, 4, 4, i % 3 ? color : 0xffffff).setDepth(35);
      this.tweens.add({ targets: c, x: px + (Math.random() - 0.5) * 40, y: py + (Math.random() - 0.5) * 70, alpha: 0, duration: 420 / this.vel, onComplete: () => c.destroy() });
    }
    this.tweens.add({ targets: [g, carga], alpha: 0, duration: 380 / this.vel, delay: 120 / this.vel, onComplete: () => { g.destroy(); carga.destroy(); } });
  }

  async explosion(x, y, r, color) {
    const marca = aroPx(this, x, y + 30, r, color, 0.9, 4, r * 0.3).setDepth(4);
    await this.tw({ targets: marca, scale: 1.1, yoyo: true, duration: 180 });
    const c = discoPx(this, x, y, r * 0.3, color, 0.75).setDepth(34);
    const w = discoPx(this, x, y, r * 0.15, 0xffffff, 0.9).setDepth(35);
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
    const c = discoPx(this, v.x, v.y - 58, 62, 0x9fd0f0, 0.2, 74).setDepth(34).setScale(0.3);
    anillo(c, 0, 0, 52, 0x9fd0f0, 1, 4, 62); anillo(c, 0, 0, 44, 0xe8f6ff, 0.35, 2, 54);
    this.tweens.add({ targets: c, scale: 1, duration: 260 / this.vel, ease: 'Back.Out' });
    this.tweens.add({ targets: c, alpha: 0, delay: 600 / this.vel, duration: 300 / this.vel, onComplete: () => c.destroy() });
  }

  burbuja(v, color) {
    const c = aroPx(this, v.x, v.y - 58, 56, color, 0.9, 4, 68).setDepth(34);
    this.tweens.add({ targets: c, scale: 1.3, alpha: 0, duration: 500 / this.vel, onComplete: () => c.destroy() });
  }

  onda(x, y, color) {
    for (let k = 0; k < 3; k++) {
      const c = aroPx(this, x, y, 20, color, 0.9, 2).setDepth(34);
      this.tweens.add({ targets: c, scale: 4, alpha: 0, delay: (k * 120) / this.vel, duration: 450 / this.vel, onComplete: () => c.destroy() });
    }
  }

  estela(v, color) {
    for (let k = 0; k < 4; k++) {
      const s = this.add.image(v.img.x - k * 18 * (v.img.flipX ? -1 : 1), v.img.y, v.img.texture.key).setFrame(v.img.frame.name).setOrigin(0.5, v.img.originY).setScale(v.img.scaleX, v.img.scaleY).setFlipX(v.img.flipX).setDepth(v.img.depth - 0.1).setAlpha(0.4 - k * 0.08);
      s.setTint(color).setTintMode(Phaser.TintModes.FILL);
      this.tweens.add({ targets: s, alpha: 0, duration: 260 / this.vel, onComplete: () => s.destroy() });
    }
  }

  /** La Ulti: la primera vez de cada uno se ve su animación entera; después, solo el corte de cámara. */
  async ulti(u, nombre) {
    this.hud.esconder(true);
    try { await this.ensenarUlti(u, nombre); } finally { this.hud.esconder(false); }
  }

  async ensenarUlti(u, nombre) {
    const vistas = (this.ultis ??= new Set());
    if (ultisEnteras() && !this.cfg.simular && !vistas.has(u.id) && rutaEscena(u.id)) {
      vistas.add(u.id);
      sfx('firma');
      if (await verEscena(u.id, { velocidad: () => this.vel, espejo: u.equipo === 'R', titulo: nombre, viva: () => this.vivo })) return;
    }
    await this.cutIn(u, nombre);
  }

  /** Corte de cámara para las técnicas firma: banda, retrato grande y nombre. */
  async cutIn(u, nombre) {
    sfx('firma');
    const lado = u.equipo === 'L' ? 1 : -1;
    const velo = this.add.rectangle(640, 360, SOBRA.w, SOBRA.h, 0x2a2042, 0).setDepth(50);
    const banda = this.add.rectangle(640, 280, SOBRA.w, 150, u.equipo === 'L' ? COL.esmalte : COL.granate, 1).setDepth(51).setScale(1, 0);
    const borde = this.add.graphics().setDepth(52);
    for (const y of [202, 350]) borde.fillStyle(0x2a2042, 1).fillRect(SOBRA.x, y - 2, SOBRA.w, 12).fillStyle(0xffc93c, 1).fillRect(SOBRA.x, y, SOBRA.w, 4).fillStyle(0xffc93c, 1).fillRect(SOBRA.x, y + 4, SOBRA.w, 4);
    borde.setAlpha(0);
    const key = texturaDe(this, u.id);
    const img = escalar(this.add.image(640 - 900 * lado, 350, key), 11).setOrigin(0.5, 1).setDepth(53);
    if (u.equipo === 'R' && esPng(key)) img.setFlipX(true);
    const t = texto(this, 640 + 120 * lado, 280, nombre, 46, HEX.oro, { stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(54).setAlpha(0);
    const sub = texto(this, 640 + 120 * lado, 322, `Ulti de ${u.carta.nombre}`, 16, HEX.tinta, { stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(54).setAlpha(0);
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
    this.hud.mano(null); this.log('');
    if (f.motivo === 'sello') {
      const perdedor = f.ganador === 'L' ? 'R' : 'L';
      const vs = this.vistaSello[perdedor];
      this.cameras.main.shake(400, 0.01);
      sfx('roto');
      this.destello(vs.x, vs.y, 0xffffff, 140);
      await this.tw({ targets: vs.img, scale: 0, alpha: 0, angle: 90, duration: 500 });
    }
    // Los ganadores lo celebran dando saltitos
    if (f.ganador === 'L' || f.ganador === 'R') {
      for (const [u, v] of this.vista) {
        if (u.equipo !== f.ganador || u.ko) continue;
        v.resp?.stop();
        this.tweens.add({ targets: v.img, y: v.img.y - 16, yoyo: true, repeat: 3, duration: 180, ease: 'Quad.Out', delay: (u.uid % 5) * 60 });
      }
    }
    const titulo = f.ganador === 'empate' ? 'Empate' : this.dueloLocal ? 'Gana ' + this.b.equipos[f.ganador].nombre : f.ganador === 'L' ? '¡Victoria!' : 'Derrota';
    musica(null);
    sfx(f.ganador === 'R' ? 'derrota' : 'victoria');
    await this.cartel(`${titulo}\n${f.motivo === 'sello' ? 'Sello roto' : f.motivo === 'ko' ? 'Todos fuera de combate' : f.motivo === 'rendicion' ? 'Rendición' : 'Fin de las rondas'}`, 1300, f.ganador === 'R' && !this.dueloLocal ? 'pierde10' : 'gana10');
    const b = this.b;
    this.scene.start('Result', {
      fin: f, stats: b.stats, nombres: { L: b.equipos.L.nombre, R: b.equipos.R.nombre }, cfg: this.cfg,
      sellos: { L: b.sellos.L.vida / b.sellos.L.max, R: b.sellos.R.vida / b.sellos.R.max }, rondas: Math.min(b.ronda - 1, MAX_RONDAS),
    });
  }
}
