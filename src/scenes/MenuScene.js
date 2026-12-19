// Menú del prototipo: elegir inicial, elegir alineación y formación, y lanzar la batalla.
import Phaser from 'phaser';
import { DATA, media } from '../core/data.js';
import { texturaDe } from '../core/sprites.js';
import { texto, boton, COL, HEX } from '../core/ui.js';

const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
const TEXTO_INICIAL = {
  frieren_inicio: 'Maga de largo alcance. Domina el arte de ocultar su maná.',
  fern_inicio: 'La más rápida. Dispara sin parar y barato.',
  stark_inicio: 'Guerrero de vanguardia. Aguanta, provoca y golpea fuerte.',
};
const ROL = { vanguardia: 'Vanguardia', media: 'Media', retaguardia: 'Retaguardia' };

function guardar(estado) {
  try { localStorage.setItem('gremio_menu', JSON.stringify(estado)); } catch { /* sin almacenamiento */ }
}
function cargar() {
  try { return JSON.parse(localStorage.getItem('gremio_menu')) || null; } catch { return null; }
}

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create(data) {
    const previo = cargar();
    this.estado = previo && !data?.reiniciar ? previo : { inicial: null, titulares: [], formacion: '2-2-1' };
    this.fondo();
    if (this.estado.inicial && data?.paso !== 'inicial') this.pasoAlineacion();
    else this.pasoInicial();
  }

  fondo() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x141a38, 0x141a38, 0x25305f, 0x25305f, 1).fillRect(0, 0, 1280, 720);
    g.fillStyle(0xffffff, 0.5);
    for (let i = 0; i < 70; i++) g.fillRect((i * 197) % 1280, (i * 71) % 420, 2, 2);
    g.fillStyle(0x1d2547, 1).beginPath();
    g.moveTo(0, 600);
    for (let x = 0; x <= 1280; x += 80) g.lineTo(x, 540 - ((x * 37) % 120));
    g.lineTo(1280, 720); g.lineTo(0, 720); g.closePath(); g.fillPath();
    this.capa = this.add.container(0, 0);
  }

  limpiar() {
    this.capa.removeAll(true);
  }

  tarjeta(x, y, w, h, id, opciones = {}) {
    const carta = DATA.personajes[id];
    const c = this.add.container(x, y);
    const r = this.add.rectangle(0, 0, w, h, COL.panel2, 0.95).setStrokeStyle(3, opciones.marcada ? COL.oro : COL.borde);
    const escala = opciones.escala || 4;
    const img = this.add.image(-w / 2 + 14 + 6 * escala, 0, texturaDe(this, id)).setScale(escala);
    const tx = -w / 2 + 28 + 12 * escala;
    const esc = DATA.escuelas.escuelas[carta.escuela];
    const lineas = [
      texto(this, tx, -h / 2 + 10, carta.nombre, 20, HEX.oro),
      texto(this, tx, -h / 2 + 34, carta.variante, 13, HEX.tenue),
      texto(this, tx, -h / 2 + 54, `Media ${media(carta.stats)} · ${ROL[carta.rol]}`, 14),
      texto(this, tx, -h / 2 + 74, esc.nombre, 14, esc.color),
    ];
    c.add([r, img, ...lineas]);
    if (opciones.numero) c.add(texto(this, w / 2 - 12, -h / 2 + 8, String(opciones.numero), 18, HEX.oro).setOrigin(1, 0));
    r.setInteractive({ useHandCursor: true });
    r.on('pointerover', () => r.setStrokeStyle(3, COL.oro));
    r.on('pointerout', () => r.setStrokeStyle(3, opciones.marcada ? COL.oro : COL.borde));
    if (opciones.onClick) r.on('pointerdown', opciones.onClick);
    this.capa.add(c);
    return c;
  }

  // ===== Paso 1: elegir inicial =====
  pasoInicial() {
    this.limpiar();
    this.capa.add(texto(this, 640, 60, 'Gremio de magos', 52, HEX.oro).setOrigin(0.5));
    this.capa.add(texto(this, 640, 112, 'Prototipo de batalla · Elige tu inicial', 22).setOrigin(0.5));
    INICIALES.forEach((id, i) => {
      const x = 260 + i * 380;
      const c = this.tarjeta(x, 330, 340, 260, id, { escala: 8, onClick: () => this.elegirInicial(id) });
      c.add(texto(this, 0, 92, TEXTO_INICIAL[id], 15, HEX.tenue, { align: 'center', wordWrap: { width: 300 } }).setOrigin(0.5, 0));
      // En la tarjeta grande la imagen va arriba y el texto debajo.
      const [, img, ...ls] = c.list;
      img.setPosition(-90, -40);
      ls.slice(0, 4).forEach((t, k) => t.setPosition(10, -100 + k * 26));
    });
    this.capa.add(texto(this, 640, 560, 'Empieza en versión débil (media ~60) y crecerá contigo. Los otros dos se pueden conseguir más adelante.', 16, HEX.tenue).setOrigin(0.5));
  }

  elegirInicial(id) {
    const plantel = [id, ...DATA.equipos.plantillaInicial];
    this.estado = { inicial: id, titulares: plantel.slice(0, 5), formacion: '2-2-1' };
    // Alineación por defecto: inicial + 2 vanguardias + 1 media + 1 retaguardia.
    const porRol = (rol) => DATA.equipos.plantillaInicial.filter((x) => DATA.personajes[x].rol === rol);
    const tit = [id];
    const pedir = { vanguardia: 2, media: 2, retaguardia: 1 };
    pedir[DATA.personajes[id].rol]--;
    for (const [rol, n] of Object.entries(pedir)) tit.push(...porRol(rol).slice(0, n));
    this.estado.titulares = tit.slice(0, 5);
    guardar(this.estado);
    this.pasoAlineacion();
  }

  // ===== Paso 2: alineación y formación =====
  pasoAlineacion() {
    this.limpiar();
    const e = this.estado;
    const plantel = [e.inicial, ...DATA.equipos.plantillaInicial];
    this.capa.add(texto(this, 40, 24, 'Tu gremio', 36, HEX.oro));
    this.capa.add(texto(this, 40, 70, `Elige 5 titulares (${e.titulares.length}/5). Los otros 3 son el banquillo: entran como relevo si alguien cae.`, 17, HEX.tenue));

    plantel.forEach((id, i) => {
      const col = i % 2, fila = Math.floor(i / 2);
      const pos = e.titulares.indexOf(id);
      this.tarjeta(40 + 165 + col * 345, 150 + fila * 120, 330, 108, id, {
        marcada: pos >= 0, numero: pos >= 0 ? pos + 1 : null, onClick: () => this.alternar(id),
      });
    });

    // Panel derecho
    const px = 760;
    this.capa.add(this.add.rectangle(px + 240, 380, 490, 640, COL.panel, 0.92).setStrokeStyle(2, COL.borde));
    this.capa.add(texto(this, px + 20, 72, 'Formación', 22, HEX.oro));
    Object.keys(DATA.formaciones).forEach((f, i) => {
      const b = boton(this, px + 75 + i * 112, 122, 100, 42, f, () => { e.formacion = f; guardar(e); this.pasoAlineacion(); });
      if (f === e.formacion) b.setBorde(COL.oro);
      this.capa.add(b);
    });
    this.dibujarFormacion(px + 20, 160, 450, 170);

    // Vínculos activos
    const bases = e.titulares.map((id) => DATA.personajes[id].base);
    const activos = DATA.vinculos.filter((v) => bases.includes(v.a) && bases.includes(v.b));
    this.capa.add(texto(this, px + 20, 346, 'Vínculos activos (+6 % cada uno)', 18, HEX.oro));
    const txt = activos.length ? activos.map((v) => `· ${v.nombre}: ${this.nombreBase(v.a)} y ${this.nombreBase(v.b)}`).join('\n') : 'Ninguno. Prueba a juntar personajes que se conocen.';
    this.capa.add(texto(this, px + 20, 374, txt, 15, HEX.tenue, { wordWrap: { width: 450 } }));

    // Rival
    const rival = DATA.equipos.rivales.halcon_gris;
    const mediaR = Math.round(rival.titulares.reduce((s, id) => s + media(DATA.personajes[id].stats), 0) / 5);
    const mediaL = Math.round(e.titulares.reduce((s, id) => s + media(DATA.personajes[id].stats), 0) / Math.max(1, e.titulares.length));
    this.capa.add(texto(this, px + 20, 470, `Rival: ${rival.nombre} (media ${mediaR})  ·  Tu media: ${mediaL}`, 17));

    const listo = e.titulares.length === 5;
    this.capa.add(boton(this, px + 130, 548, 210, 56, '¡A la batalla!', () => this.empezar(false), { fill: 0x3a3218, size: 22 }).setActivo(listo));
    this.capa.add(boton(this, px + 360, 548, 210, 56, 'Simular', () => this.empezar(true), { size: 20 }).setActivo(listo));
    this.capa.add(boton(this, px + 130, 620, 210, 44, 'Cambiar inicial', () => this.pasoInicial(), { size: 16 }));
    this.capa.add(boton(this, px + 360, 620, 210, 44, 'Cómo se juega', () => this.ayuda(), { size: 16 }));
  }

  nombreBase(base) {
    const c = Object.values(DATA.personajes).find((p) => p.base === base);
    return c ? c.nombre : base;
  }

  dibujarFormacion(x, y, w, h) {
    const g = this.add.graphics();
    g.fillStyle(0x2b4a45, 1).fillRect(x, y, w, h);
    g.lineStyle(2, 0xffffff, 0.3).strokeRect(x, y, w, h).lineBetween(x + w, y, x + w, y + h);
    this.capa.add(g);
    const slots = DATA.formaciones[this.estado.formacion];
    const libres = [...this.estado.titulares];
    slots.forEach((s) => {
      let i = libres.findIndex((id) => DATA.personajes[id].rol === s.rol);
      const fuera = i < 0;
      if (i < 0) i = 0;
      const id = libres.splice(i, 1)[0];
      const sx = x + s.x * 2 * w * 0.95, sy = y + s.y * h;
      g.fillStyle(fuera ? COL.mal : COL.azul, 0.35).fillCircle(sx, sy, 20);
      if (id) {
        this.capa.add(this.add.image(sx, sy, texturaDe(this, id)).setScale(2.2));
        if (fuera) this.capa.add(texto(this, sx, sy + 22, 'fuera de rol', 11, HEX.mal).setOrigin(0.5, 0));
      }
    });
  }

  alternar(id) {
    const t = this.estado.titulares;
    const i = t.indexOf(id);
    if (i >= 0) t.splice(i, 1);
    else if (t.length < 5) t.push(id);
    guardar(this.estado);
    this.pasoAlineacion();
  }

  empezar(simular) {
    guardar(this.estado);
    const plantel = [this.estado.inicial, ...DATA.equipos.plantillaInicial];
    const banquillo = plantel.filter((id) => !this.estado.titulares.includes(id)).slice(0, 3);
    this.scene.start('Battle', { simular, titulares: [...this.estado.titulares], formacion: this.estado.formacion, banquillo });
  }

  ayuda() {
    const c = this.add.container(0, 0);
    const fondo = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7).setInteractive();
    const panel = this.add.rectangle(640, 360, 860, 560, COL.panel, 1).setStrokeStyle(3, COL.oro);
    const lineas = [
      'Gana quien rompa el sello (el cristal) del rival o deje fuera de combate a todo su grupo.',
      'Si se acaba el tiempo (3 min), gana quien tenga el sello más entero (desempate: KOs). Cada aliado caído deja tu sello más expuesto.',
      '',
      'Clic en un aliado: seleccionarlo.  Arrastrar desde él: dibujar su camino.',
      'Clic en el suelo: moverlo allí.  Clic en un enemigo: presionarlo (los cercanos ayudan).',
      'Clic en el sello rival: ir a atacarlo.',
      '1, 2, 3: hechizos del seleccionado (luego clic para apuntar).',
      'H: ocultar maná. Los rivales no lo ven, carga cargas y su siguiente hechizo pega +50 % por carga.',
      'R: técnica firma cuando la Resonancia está llena (sube ganando duelos y con KO).',
      'Espacio: pausa táctica.  Tab: cambiar de personaje.',
      '',
      'Duelos: cuando dos personajes chocan, eliges técnica. Dos triángulos:',
      'Zoltraak > Análisis > Barrera > Zoltraak  ·  Liberar maná > Ilusión > Cuerpo a cuerpo > Liberar.',
      'Entre triángulos distintos gana el más fuerte. Cada compañero cerca suma +22 %.',
    ];
    const t = texto(this, 240, 120, lineas.join('\n'), 17, HEX.tinta, { lineSpacing: 6, wordWrap: { width: 800 } });
    const cerrar = boton(this, 640, 600, 200, 48, 'Entendido', () => c.destroy());
    c.add([fondo, panel, t, cerrar]);
  }
}
