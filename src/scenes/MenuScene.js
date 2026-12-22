// Menú del prototipo: elegir inicial, elegir alineación y formación, y lanzar la batalla.
import Phaser from 'phaser';
import { DATA, media, usaCartasRetiradas } from '../core/data.js';
import { tarjeta as tarjetaComun } from '../core/tarjeta.js';
import { texturaDe, escalar } from '../core/sprites.js';
import { texto, boton, COL, HEX, panel, zona } from '../core/ui.js';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { elegirDuelo } from '../core/duelo.js';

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
    musica('gremio');
    const previo = usaCartasRetiradas(cargar()) ? null : cargar();
    this.estado = previo && !data?.reiniciar ? previo : { inicial: null, titulares: [], formacion: '2-2-1' };
    this.fondo();
    if (data?.duelo) return elegirDuelo(this,...data.duelo,data.local);
    if (this.estado.inicial && data?.paso !== 'inicial') this.pasoAlineacion();
    else this.pasoInicial();
  }

  fondo() {
    entrada(this);
    fondo(this, 'patio', { velo: 0.15 });
    this.capa = this.add.container(0, 0);
  }

  limpiar() {
    this.capa.removeAll(true);
  }

  tarjeta(x, y, w, h, id, opciones = {}) {
    const c = tarjetaComun(this, x, y, w, h, id, opciones);
    this.capa.add(c);
    return c;
  }

  // ===== Paso 1: elegir inicial =====
  accesos() {
    this.capa.add(boton(this,920,30,224,40,'Duelo local o IA',() => elegirDuelo(this),{size:16,fill:0x3a3218}));
    this.capa.add(boton(this,1150,30,186,40,'Portada',() => this.scene.start('Title'),{size:16}));
  }

  pasoInicial() {
    this.limpiar();
    this.accesos();
    this.capa.add(texto(this, 640, 96, 'Batalla rápida', 48, HEX.oro).setOrigin(0.5));
    this.capa.add(texto(this, 640, 152, 'Elige tu inicial', 22).setOrigin(0.5));
    INICIALES.forEach((id, i) => {
      const x = 260 + i * 380;
      const c = this.tarjeta(x, 330, 340, 260, id, { onClick: () => this.elegirInicial(id) });
      c.add(texto(this, 0, 36, TEXTO_INICIAL[id], 15, HEX.tenue, { align: 'center', wordWrap: { width: 300 } }).setOrigin(0.5, 0));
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
    this.accesos();
    const e = this.estado;
    const plantel = [e.inicial, ...DATA.equipos.plantillaInicial];
    this.capa.add(texto(this, 40, 24, 'Tu gremio', 36, HEX.oro));
    this.capa.add(texto(this, 40, 70, `Elige 5 titulares (${e.titulares.length}/5). Elige la formación y el rival de práctica en Duelo local o IA.`, 17, HEX.tenue));

    plantel.forEach((id, i) => {
      const col = i % 2, fila = Math.floor(i / 2);
      const pos = e.titulares.indexOf(id);
      this.tarjeta(40 + 165 + col * 345, 150 + fila * 120, 330, 108, id, {
        marcada: pos >= 0, numero: pos >= 0 ? pos + 1 : null, onClick: () => this.alternar(id),
      });
    });

    // Panel derecho
    const px = 760;
    this.capa.add(panel(this, px + 240, 380, 490, 640, COL.panel, COL.borde, 0.92));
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
    g.fillStyle(0x24130c, 1).fillRect(x, y, w, h).fillStyle(0xb98a4a, 1).fillRect(x + 2, y + 2, w - 4, h - 4).fillStyle(0xcfae74, 1).fillRect(x + 4, y + 4, w - 8, h - 8);
    for (let i = 1; i < 3; i++) g.fillStyle(0xa88450, 0.7).fillRect(x + (w / 3) * i, y + 10, 2, h - 20);
    g.lineStyle(4, 0x3f74c8, 0.8).strokeCircle(x + 34, y + h / 2, 20);
    zona(g, x, y, w, h, 0xcfae74);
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
        this.capa.add(escalar(this.add.image(sx, sy, texturaDe(this, id)), 2.2));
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
    this.scene.start('TurnBattle', { simular, titulares: [...this.estado.titulares], formacion: this.estado.formacion, banquillo });
  }

  ayuda() {
    const c = this.add.container(0, 0);
    const fondo = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7).setInteractive();
    const pnl = panel(this, 640, 360, 860, 560, COL.panel, COL.oro, 1);
    const lineas = [
      'Combate por turnos. Gana quien rompa el sello (el cristal) del rival o deje fuera de combate a todo su grupo.',
      'El sello solo se puede atacar cuando ha caído toda la vanguardia rival. Si pasan 30 rondas, gana quien esté más entero.',
      '',
      'Cada ronda eliges qué hace cada uno de tus cinco magos y después actúan todos por orden de velocidad.',
      'Atacar: los de cuerpo a cuerpo solo llegan a la primera fila; los magos, a cualquiera.',
      'Hechizos: gastan maná y tienen recarga en rondas. Las escuelas de magia tienen ventajas entre sí.',
      'Ocultar maná: recuperas maná más rápido y tu siguiente hechizo pega +50 % por cada ronda oculto.',
      'Defender: recibes mucho menos daño esa ronda.',
      'Firma: técnica especial cuando la Resonancia del gremio está llena (una por ronda).',
      '',
      'Teclado: flechas para moverte, Intro para elegir, Esc para volver. También puedes usar el ratón.',
      'Turno automático: la IA elige por los que te queden.',
    ];
    const t = texto(this, 240, 120, lineas.join('\n'), 17, HEX.tinta, { lineSpacing: 6, wordWrap: { width: 800 } });
    const cerrar = boton(this, 640, 600, 200, 48, 'Entendido', () => c.destroy());
    c.add([fondo, pnl, t, cerrar]);
  }
}
