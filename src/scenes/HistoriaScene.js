import { disponible, novedad } from '../core/descubrimiento.js';
// Modo Historia, parte 1: tu gremio, la plantilla, el carruaje de viajeros, la despensa,
// el entrenamiento de cada jornada y la Liga de la Asociación (16 gremios, 30 jornadas).
// Parte 2: la aldea, que crece de ruinas a capital y da bonos (src/core/aldea.js).
import Phaser from 'phaser';
import { SOBRA } from '../core/pantalla.js';
import { DATA, esDeLaObra, usaCartasRetiradas } from '../core/data.js';
import { texto, boton, COL, HEX, panel, marco, barra, barraMarco, cinta, separador, zona, mezcla, cantoneras, FILA } from '../core/ui.js';
import { tarjeta, vitrina, hornacina, mediaCon, resumenHabilidades, RAREZA } from '../core/tarjeta.js';
import {
  EDIFICIOS, FASES, aldeaNueva, asegurarAldea, nivel, nivelMaximo, costeMejora, puedeMejorar, comprobarFase, faltaParaFase,
  ingresosJornada, puntosEntreno, vidaEntreno, descuentoComida, probCarruaje, efecto, sumaNiveles,
} from '../core/aldea.js';
import { pintarAldea } from '../core/dibujoAldea.js';
import { fondo, entrada, ambiente } from '../core/fondos.js';
import { icono } from '../core/iconos.js';
import { musica, sfx } from '../core/sonido.js';
import { cristales, ganarCristales, gastarCristales, CRISTALES } from '../core/cristales.js';
import { GACHA, bannersActivos, tirar, faltanGarantia, textoProbabilidades } from '../core/gacha.js';
import { texturaDe, escalar, ilustrar, busto } from '../core/sprites.js';
import { abrirFicha } from '../core/ficha.js';
import { escudo, COLOR_PROPIO } from '../core/escudos.js';
import { consejo } from '../core/consejos.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';
import { ausente, avanzarEncargo } from '../core/encargos.js';
import { mostrarTablon } from '../core/tablon.js';
import { mostrarEstrategia } from '../core/estrategia.js';
import { mostrarTemporada } from '../core/palmares.js';
import { altas, cerrarAnio, experiencia } from '../core/trayectorias.js';
import { mostrarEscuela } from '../core/escuela.js';
import { mostrarBlason } from '../core/heraldica.js';
import { mostrarCopa } from '../core/cuadro.js';
import { mostrarAgenda } from '../core/agendaVista.js';
import { mostrarOrdenes } from '../core/tacticas.js';
import { mostrarLideres } from '../core/lideres.js';
import { mostrarEquipos } from '../core/misEquipos.js';
import { mostrarVinculos } from '../core/album.js';
import { contarVinculos } from '../core/vinculos.js';
import { mostrarBusqueda } from '../core/posada.js';
import { candidatos, avanzarBusqueda, revisarBusqueda } from '../core/busqueda.js';
import { mostrarCalendario } from '../core/calendario.js';
import { registrarCruce } from '../core/actas.js';
import { cerrarCopa } from '../core/copa.js';
import { rendimiento, terminarObra } from '../core/obras.js';
import { mostrarObras } from '../core/obrasPublicas.js';
import { archivar, objetivo, progreso } from '../core/temporada.js';
import { prepararPartido, planActual } from '../core/planes.js';
import { resolverBatalla } from '../battle/TurnBattle.js';

const CLAVE = 'gremio_historia';
const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
const HORAS_CARRUAJE = 6;
const MAX_CARRUAJES = 2;
const NOMBRES = ['Gremio de la Aldea', 'Gremio del Alba', 'Gremio de la Flor Azul', 'Gremio del Viejo Puente', 'Gremio de Mil Años', 'Gremio del Campo de Flores'];
const PRECIO_DESPIDO = { bronce: 50, plata: 120, oro: 300, leyenda: 800 };
const ROLES = { vanguardia: 'Vanguardia', media: 'Media', retaguardia: 'Retaguardia' };
const STATS = { poder: 'Poder', defensa: 'Defensa', velocidad: 'Velocidad', control: 'Control', vida: 'Vida' };

const guardar = (e) => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } };
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
const barajar = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function pool(rarezas, excluirBases = []) {
  return Object.entries(DATA.personajes)
    .filter(([id, c]) => !INICIALES.includes(id) && esDeLaObra(c) && rarezas.includes(c.rareza) && !excluirBases.includes(c.base))
    .map(([id]) => id);
}

/** Rareza al azar para el carruaje. */
function rarezaCarruaje(aldea) {
  const p = probCarruaje(aldea);
  const r = Math.random();
  return r < p.leyenda ? 'leyenda' : r < p.leyenda + p.oro ? 'oro' : r < p.leyenda + p.oro + p.plata ? 'plata' : 'bronce';
}

/** Calendario de ida y vuelta por el método del círculo: 30 jornadas de 8 partidos. */
function calendario(n = 16) {
  const eq = [...Array(n).keys()];
  const ida = [];
  for (let r = 0; r < n - 1; r++) {
    const j = [];
    for (let i = 0; i < n / 2; i++) {
      const a = eq[i], b = eq[n - 1 - i];
      j.push(r % 2 ? [b, a] : [a, b]);
    }
    ida.push(j);
    eq.splice(1, 0, eq.pop());
  }
  // En la ida, tu gremio empieza contra los rivales más flojos y acaba contra los más fuertes.
  const rivalDe = (j) => { const [a, b] = j.find(([x, y]) => x === 0 || y === 0); return a === 0 ? b : a; };
  // Elegir el desempate una sola vez: el comparador debe ser estable al ordenar.
  const fuerza = ida.map(j => [rivalDe(j), fuerzaGremio(rivalDe(j))]);
  const porRival = new Map(fuerza);
  ida.sort((p, q) => porRival.get(rivalDe(p)) - porRival.get(rivalDe(q)));
  return [...ida, ...ida.map((j) => j.map(([a, b]) => [b, a]))];
}

function fuerzaGremio(i) {
  const g = DATA.liga.gremios[i - 1];
  if (!g) return 0;
  const R = { bronce: 0, plata: 1, oro: 2, leyenda: 3 };
  return g.nivel * 2 + g.rarezas.reduce((s, r) => s + R[r], 0) / g.rarezas.length + Math.random() * 0.5;
}

const tonoOscuro = (c) => mezclaCol(c, 0x0b0e1c, 0.55);
function mezclaCol(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}
const filaVacia = () => ({ pj: 0, g: 0, e: 0, p: 0, kf: 0, kc: 0, pts: 0 });

export class HistoriaScene extends Phaser.Scene {
  constructor() { super('Historia'); }

  create(data) {
    this.input.mouse?.disableContextMenu();
    data = recogerPendiente('copa', recogerPendiente('historia', data));
    this.e = cargar();
    if (this.e) asegurarAldea(this.e);
    entrada(this);
    this.escenario = this.add.container(0, 0);
    this.lugar = null;
    this.capa = this.add.container(0, 0);
    this.tab = 'sede';
    this.aviso = null;
    this.paginas = {};
    this.expedicion = []; this.contrato = null;
    this.filtroRol = 'todos';
    this.cambio = null;
    this.premiosGacha = null;
    this.comida = null;
    if (this.e) {
      this.migrarCartas();
      revisarBusqueda(this.e);
      altas(this.e);
      if (this.e.mentor && !this.e.plantel.includes(this.e.mentor)) delete this.e.mentor;
      this.revisarOferta();
    }
    if (this.e && data?.resultado && this.e.enJuego) this.cerrarJornada(data.resultado, data.stats);
    else if (this.e?.enJuego) {
      if (combateAbandonado(this.e)) this.cerrarJornada('R');
      else {
        this.e.enJuego = false;
        this.aviso = 'Batalla interrumpida. Puedes repetirla, pero si se interrumpe otra vez contará como derrota.';
        guardar(this.e);
      }
    }
    if (this.e && data?.amistoso && this.e.calendario[data.fecha]) {
      this.tab = 'calendario'; this.fecha = data.fecha;
      this.aviso = 'Amistoso terminado. Tu jornada y tu plan siguen disponibles.';
    }
    if (this.e?.copa?.enJuego) {
      this.rondaCopa = null; this.tab = 'copa';
      if (data?.eliminatoria === this.e.copa.enJuego) {
        this.aviso = cerrarCopa(this.e, data.eliminatoria, data.copa);
      } else if (combateAbandonado(this.e.copa)) {
        this.aviso = cerrarCopa(this.e, this.e.copa.enJuego, 'R');
      } else {
        delete this.e.copa.enJuego;
        this.aviso = 'Copa interrumpida. Puedes repetir la eliminatoria, pero otra interrupción contará como derrota.';
      }
      guardar(this.e);
    }
    this.mostrar();
  }

  add2(...objs) { objs.forEach((o) => this.capa.add(o)); return objs[0]; }

  /** Cada sección ocurre en un sitio distinto del gremio. */
  ponerEscenario() {
    const LUGAR = {
      sede: 'sede', agenda: 'sede', blason: 'sede', estrategia: 'biblioteca', ordenes: 'biblioteca',
      alineacion: 'patio', equipos: 'patio', vinculos: 'posada', despensa: 'cocina', escuela: 'aula',
      liga: 'liga', calendario: 'liga', copa: 'liga', lideres: 'liga', temporada: 'liga',
      aldea: 'sur', obras: 'sur', encargos: 'posada', carruaje: 'posada', busqueda: 'posada', banners: 'santuario', coleccion: 'biblioteca',
    };
    const lugar = !this.e ? 'titulo' : this.e.finTemporada ? 'liga' : LUGAR[this.tab] || 'sede';
    if (this.lugar === lugar && this.escenario.list.length) return;
    const viejo = this.escenario.list.length ? this.escenario.list[0] : null;
    this.lugar = lugar;
    const nuevo = fondo(this, lugar, { velo: ['sede', 'santuario', 'titulo'].includes(lugar) ? 0 : 0.18 });
    this.escenario.add(nuevo);
    if (viejo) {
      nuevo.setAlpha(0);
      this.tweens.add({ targets: nuevo, alpha: 1, duration: 260, onComplete: () => viejo.destroy() });
    }
  }

  mostrar() {
    musica(this.e && ['aldea', 'banners'].includes(this.tab) ? this.tab : 'gremio');
    this.ponerEscenario();
    (this.animSede || []).forEach((t) => t.remove());
    this.animSede = [];
    this.capa.removeAll(true);
    if (!this.e) return this.pantallaNueva();
    if (this.e.finTemporada) return this.pantallaFinTemporada();
    if (!disponible(this.e,this.tab)) this.tab = 'sede';
    this.actualizarCarruajes();
    this.barraSuperior();
    this.menuLateral();
    ({ sede: () => this.pSede(), aldea: () => this.pAldea(), alineacion: () => this.pAlineacion(), liga: () => this.pLiga(), carruaje: () => this.pCarruaje(), banners: () => this.pBanners(), coleccion: () => this.pColeccion(), despensa: () => this.pDespensa(), encargos: () => mostrarTablon(this, guardar), estrategia: () => mostrarEstrategia(this, guardar), temporada: () => mostrarTemporada(this, guardar), escuela: () => mostrarEscuela(this, guardar), blason: () => mostrarBlason(this, guardar), copa: () => mostrarCopa(this, guardar), agenda: () => mostrarAgenda(this), ordenes: () => mostrarOrdenes(this, guardar), lideres: () => mostrarLideres(this), equipos: () => mostrarEquipos(this, guardar), vinculos: () => mostrarVinculos(this, guardar), busqueda: () => mostrarBusqueda(this, guardar), calendario: () => mostrarCalendario(this), obras: () => mostrarObras(this, guardar) })[this.tab]();
    if (this.aviso && this.tab === 'sede') {
      this.add2(panel(this, 750, 690, 1000, 40, 0x2a3a2a, COL.vida, 0.95));
      const aviso = texto(this, 750, 690, this.aviso, 16, HEX.vida, { wordWrap: { width: 970 }, align: 'center' }).setOrigin(0.5);
      if (aviso.height > 36) aviso.setScale(36 / aviso.height);
      this.add2(aviso);
    }
    const k = consejo(this, this.tab, this.e.inicial);
    if (k) this.add2(k);
  }

  // ===== Partida nueva =====
  pantallaNueva(paso = 'inicial') {
    (this.animSede || []).forEach((t) => t.remove());
    this.animSede = [];
    this.capa.removeAll(true);
    this.nombre = this.nombre || NOMBRES[0];
    this.add2(panel(this, 20, 12, 1240, 200, COL.panel, COL.borde, 0.92, 0));
    this.add2(this.add.image(100, 112, escudo(this, this.nombre, COLOR_PROPIO, { propio: true })).setScale(6));
    this.add2(texto(this, 180, 30, 'Nuevo gremio', 36, HEX.oro));
    this.add2(texto(this, 180, 80, 'Tu aldea quedó arrasada por los demonios. Fundas un gremio para reconstruirla\ny competir en la Liga de la Asociación.', 17, HEX.tenue));
    this.add2(boton(this, 1180, 50, 130, 40, 'Menú', () => this.scene.start('Title'), { size: 16 }));
    this.add2(texto(this, 180, 140, 'Nombre:', 20));
    const nombre = this.add2(texto(this, 270, 140, this.nombre, 20, HEX.oro));
    if (nombre.width > 270) nombre.setScale(270 / nombre.width);
    this.add2(boton(this, 640, 152, 170, 36, 'Cambiar nombre', () => {
      this.nombre = NOMBRES[(NOMBRES.indexOf(this.nombre) + 1) % NOMBRES.length];
      this.pantallaNueva();
    }, { size: 14 }));
    this.add2(texto(this, 1230, 140, 'Elige a quien fundará el gremio contigo.', 20, HEX.oro).setOrigin(1, 0));
    INICIALES.forEach((id, i) => {
      this.add2(vitrina(this, 240 + i * 400, id, { cy: 478, onClick: () => this.fundar(id), onFicha: () => abrirFicha(this, id, { tiene: true }) }));
    });
    this.add2(texto(this, 640, 672, 'Después llegan 3 carruajes de bienvenida: 9 aventureros para empezar. Haz clic en un personaje para ver su ficha.', 16, HEX.tinta, { stroke: '#0b0e1c', strokeThickness: 4 }).setOrigin(0.5));
  }

  fundar(inicial) {
    const bases = [DATA.personajes[inicial].base];
    const plantel = [inicial];
    // 3 carruajes de bienvenida: 9 aventureros de rango bajo, con al menos 3 vanguardias y 2 retaguardias.
    const pedir = ['vanguardia', 'vanguardia', 'vanguardia', 'media', 'media', 'media', 'retaguardia', 'retaguardia', 'media'];
    for (const rol of pedir) {
      const rz = Math.random() < 0.3 ? ['plata'] : ['bronce'];
      const op = barajar(pool(rz, bases).filter((id) => DATA.personajes[id].rol === rol));
      const id = op[0] || barajar(pool(['bronce', 'plata'], bases))[0];
      if (!id) continue;
      plantel.push(id);
      bases.push(DATA.personajes[id].base);
    }
    const gremios = DATA.liga.gremios.map((g) => this.crearRival(g));
    this.e = {
      version: 1, descubrimiento: true, nombre: this.nombre, inicial, temporada: 1, jornada: 0, oro: 500,
      plantel, titulares: [], formacion: '2-2-1', mods: {},
      gremios, calendario: calendario(), tabla: Array.from({ length: 16 }, filaVacia),
      aldea: aldeaNueva(), carruajes: { listos: 0, ultimo: Date.now() }, oferta: null, entrenado: false, ultimos: [], enJuego: false,
    };
    altas(this.e);
    this.alinearAuto();
    guardar(this.e);
    this.tab = 'sede';
    this.aviso = `¡${this.nombre} fundado! Han llegado 9 aventureros en los carruajes de bienvenida.`;
    this.mostrar();
  }

  /** Partidas guardadas con cartas que ya no existen: se quitan y se rellena la plantilla. */
  migrarCartas() {
    const e = this.e;
    if (!usaCartasRetiradas(e)) return;
    const vale = (id) => !!DATA.personajes[id];
    e.plantel = e.plantel.filter(vale);
    e.titulares = e.titulares.filter(vale);
    for (const id of Object.keys(e.mods)) if (!vale(id)) delete e.mods[id];
    const bases = e.plantel.map((id) => DATA.personajes[id].base);
    while (e.plantel.length < 10) {
      const id = barajar(pool(['bronce', 'plata'], bases))[0];
      if (!id) break;
      e.plantel.push(id); bases.push(DATA.personajes[id].base);
    }
    e.gremios = e.gremios.map((g, i) => (g.titulares.every(vale) && (g.banquillo || []).every(vale) ? g : this.crearRival(DATA.liga.gremios[i])));
    if (Array.isArray(e.oferta) && !e.oferta.every(vale)) e.oferta = null;
    this.alinearAuto();
    guardar(e);
    this.aviso = 'Los aventureros inventados se han ido del gremio: en su lugar han llegado personajes de la obra.';
  }

  crearRival(g) {
    if (g.fijo) {
      const f = DATA.equipos.rivales[g.fijo];
      return { nombre: g.nombre, color: g.color, titulares: f.titulares, banquillo: f.banquillo || [], formacion: f.formacion, mods: Object.fromEntries(f.titulares.map((id) => [id, { nivel: g.nivel }])) };
    }
    const usadas = [];
    const formacion = barajar(Object.keys(DATA.formaciones))[0];
    const roles = DATA.formaciones[formacion].map(s => s.rol);
    const tit = roles.map((rol) => {
      const op = barajar(pool(g.rarezas, usadas).filter((id) => DATA.personajes[id].rol === rol));
      const id = op[0] || barajar(pool(g.rarezas, usadas))[0] || barajar(pool(['bronce', 'plata'], usadas))[0];
      usadas.push(DATA.personajes[id].base);
      return id;
    });
    return { nombre: g.nombre, color: g.color, titulares: tit, banquillo: [], formacion, mods: Object.fromEntries(tit.map((id) => [id, { nivel: g.nivel }])) };
  }

  /** Alineación automática: la mejor media por rol para la formación actual. */
  alinearAuto() {
    const e = this.e;
    const slots = DATA.formaciones[e.formacion];
    const libres = e.plantel.filter(id => !ausente(e, id)).sort((a, b) => this.mediaDe(b) - this.mediaDe(a));
    e.titulares = slots.map((s) => {
      let i = libres.findIndex((id) => DATA.personajes[id].rol === s.rol);
      if (i < 0) i = 0;
      return libres.splice(i, 1)[0];
    }).filter(Boolean);
  }

  mediaDe(id) { const m = this.e.mods[id]; return mediaCon(id, m?.nivel, m?.extra); }
  mediaEquipo(ids, mods) { return ids.reduce((s, id) => s + mediaCon(id, mods[id]?.nivel, mods[id]?.extra), 0) / Math.max(1, ids.length); }

  // ===== Marco =====
  barraSuperior() {
    const e = this.e;
    // Barra de cuero con filo de oro y huecos para los recursos
    const g = this.add2(this.add.graphics());
    const { x: X, y: Y, w: W } = SOBRA;
    g.fillStyle(0x24130c, 1).fillRect(X, Y, W, 70 - Y).fillStyle(COL.cuero, 1).fillRect(X, Y, W, 62 - Y);
    g.fillStyle(0x6f4a30, 1).fillRect(X, 0, W, 2).fillStyle(0x4a2e1e, 1).fillRect(X, 56, W, 6);
    g.fillStyle(0xe2b04a, 1).fillRect(X, 64, W, 2).fillStyle(0xa8702a, 1).fillRect(X, 66, W, 2);
    g.fillStyle(0x120a06, 0.3).fillRect(X, 70, W, 4);
    zona(g, X, Y, W, 70 - Y, COL.cuero);
    const hueco = (hx, w) => {
      g.fillStyle(0x24130c, 1).fillRect(hx, 14, w, 38).fillStyle(0x8a6038, 1).fillRect(hx + 2, 16, w - 4, 34).fillStyle(0x2c1b12, 1).fillRect(hx + 4, 18, w - 8, 30);
      zona(g, hx, 14, w, 38, 0x2c1b12);
    };
    const mensaje = this.aviso && this.tab !== 'sede' && this.tab !== 'alineacion';
    if (!mensaje) this.add2(this.add.image(34, 33, escudo(this, e.nombre, e.blason?.color || COLOR_PROPIO, { propio: true, simbolo: e.blason?.simbolo })).setScale(2.5));
    const nombre = this.add2(texto(this, mensaje ? 24 : 66, 33, mensaje ? this.aviso : e.nombre,
      mensaje ? 15 : 25, mensaje ? HEX.vida : HEX.oro, mensaje ? {wordWrap:{width:480}} : {}).setOrigin(0,0.5));
    nombre.setScale(Math.min(1,(mensaje ? 480 : 420)/nombre.width,54/nombre.height));
    hueco(520, 290);
    this.add2(texto(this, 665, 33, `Temporada ${e.temporada} · Jornada ${Math.min(e.jornada + 1, 30)}/30`, 18).setOrigin(0.5));
    hueco(826, 130);
    this.add2(this.add.image(848, 33, icono(this, 'oro')));
    const oro = this.add2(texto(this,872,33,e.oro.toLocaleString('es-ES'),19,HEX.oro).setOrigin(0,0.5));
    if (oro.width > 78) oro.setScale(78 / oro.width);
    hueco(970, 130);
    this.add2(this.add.image(992, 33, icono(this, 'cristal')));
    const saldo = this.add2(texto(this,1014,33,cristales().toLocaleString('es-ES'),19,'#8ad0f0').setOrigin(0,0.5));
    if (saldo.width > 80) saldo.setScale(80 / saldo.width);
    this.add2(boton(this, 1190, 33, 140, 40, 'Menú', () => this.scene.start('Title'), { size: 16 }));
  }

  navegar(tab) {
    Object.assign(this, { tab, aviso: null, expedicion: [], contrato: null, cambio: null,
      muestra: null, propuesta: null, sobrescribir: null, cancelarBusqueda: false,
      rondaCopa: null, pareja: null, fecha: this.e.jornada, filtroVinculo: 'todos' });
    if (['vinculos','escuela','lideres'].includes(tab)) this.paginas[tab] = 0;
    if (tab === 'lideres') { this.categoria = 'kos'; this.propios = false; }
    this.mostrar();
  }

  menuLateral() {
    const e = this.e;
    const grupos = [
      ['Sede', { sede:'Resumen', agenda:'Agenda', blason:'Escudo', estrategia:'Estrategia', ordenes:'Órdenes automáticas' }],
      ['Equipo', { alineacion:'Alineación', equipos:'Mis equipos', vinculos:'Vínculos', despensa:'Despensa', escuela:'Trayectorias' }],
      ['Liga', { liga:'Clasificación', calendario:'Calendario', copa:'Copa', lideres:'Líderes', temporada:'Temporada' }],
      ['Aldea', { aldea:'Edificios', obras:'Obras públicas', encargos:'Encargos' }],
      ['Viajeros', { carruaje:'Carruaje', busqueda:'Buscar viajeros', banners:'Banners' }],
      ['Colección', { coleccion:'Colección' }],
    ];
    this.add2(panel(this, 8, 78, 224, 634, COL.cueroOscuro, 0xa87646, 1, 0));
    const acceso = (id, nombre, y, activo, principal) => {
      const b = boton(this,120,y,principal ? 204 : 188,principal ? 46 : 38,nombre,
        () => this.navegar(id), {size:principal ? 18 : 15, fill:activo ? COL.esmalte : principal ? COL.cuero : 0x4a2f20,
          icono:principal ? icono(this,id) : undefined});
      if (activo) b.setBorde(COL.oro);
      this.add2(b);
    };
    const abiertos = grupos.filter(([,tabs]) => disponible(e,Object.keys(tabs)[0]));
    const yLista = 107 + abiertos.length * 49;
    abiertos.forEach(([nombre, tabs], i) => {
      const activo = Object.hasOwn(tabs,this.tab);
      acceso(Object.keys(tabs)[0],nombre,109+i*49,activo,true);
      const visibles = Object.entries(tabs).filter(([id]) => disponible(e,id));
      if (activo && visibles.length > 1) {
        this.add2(separador(this,28,yLista-14,184,0xc08a4a));
        visibles.forEach(([id,t],j) => acceso(id,t,yLista+20+j*42,this.tab === id,false));
      }
    });
    const avisos = [];
    if (e.oferta || (e.carruajes.listos && candidatos(e).length)) avisos.push(e.oferta ? 'Viajeros esperando' : 'Carruaje listo');
    if (e.regresoReciente) avisos.push('Encargo de vuelta');
    if (e.obraReciente) avisos.push('Obra terminada');
    if (e.busqueda?.restantes === 0) avisos.push('Viajero en la posada');
    avisos.forEach((v,i) => this.add2(texto(this,120,694-(avisos.length-1-i)*20,v,14,HEX.vida).setOrigin(0.5)));
  }

  rivalDeJornada() {
    const e = this.e;
    const j = e.calendario[e.jornada];
    const par = j.find(([a, b]) => a === 0 || b === 0);
    const otro = par[0] === 0 ? par[1] : par[0];
    return { idx: otro, g: e.gremios[otro - 1], local: par[0] === 0 };
  }

  // ===== Sede =====
  pSede() {
    const e = this.e;
    const x = 250;
    this.add2(texto(this, x, 90, 'Sede del gremio', 30, HEX.oro));

    const pos = this.clasificacion().findIndex((f) => f.i === 0) + 1;
    const medL = Math.round(this.mediaEquipo(e.titulares, e.mods));
    this.add2(texto(this, x, 140, `Posición en la liga: ${pos}.º  ·  Media de tus titulares: ${medL}  ·  Plantilla: ${e.plantel.length}  ·  ${FASES[e.aldea.fase].nombre}: ${e.aldea.habitantes.toLocaleString('es-ES')} hab.`, 18));

    // Próxima batalla: escudo contra escudo
    const nuevo = novedad(e);
    if (nuevo) this.add2(texto(this,x+990,108,nuevo,16,HEX.vida,{wordWrap:{width:670},align:'right'}).setOrigin(1,0.5));
    else if (disponible(e,'estrategia')) this.add2(texto(this, x + 990, 108, 'Plan · ' + planActual(e).nombre, 18, HEX.hielo).setOrigin(1,0.5));

    const { g, local } = this.rivalDeJornada();
    const medR = Math.round(this.mediaEquipo(g.titulares, g.mods));
    this.add2(panel(this, x + 250, 300, 500, 240, COL.panel, COL.borde, 0.92));
    this.add2(texto(this, x + 24, 192, `Próxima batalla · Jornada ${Math.min(e.jornada + 1, 30)}`, 20, HEX.oro));
    const lado = (cx, nombre, color, propio, media) => {
      this.add2(this.add.image(cx, 256, escudo(this, nombre, color, { propio, simbolo: propio ? e.blason?.simbolo : undefined })).setScale(4));
      const rotulo = this.add2(texto(this, cx, 298, nombre, 15, propio ? HEX.oro : '#ff9c9c', { align: 'center', wordWrap: { width: 154 } }).setOrigin(0.5, 0));
      rotulo.setScale(Math.min(1, 154 / rotulo.width, 36 / rotulo.height));
      this.add2(texto(this, cx, 334, `Media ${media}`, 14, HEX.tenue).setOrigin(0.5, 0));
    };
    lado(x + 110, e.nombre, e.blason?.color || COLOR_PROPIO, true, medL);
    lado(x + 390, g.nombre, g.color, false, medR);
    this.add2(texto(this, x + 250, 236, 'VS', 34, HEX.tinta).setOrigin(0.5));
    this.add2(texto(this, x + 250, 272, local ? 'En casa' : 'Fuera', 15, local ? HEX.vida : HEX.hielo).setOrigin(0.5));
    this.add2(texto(this, x + 250, 292, `Formación ${g.formacion}`, 13, HEX.tenue).setOrigin(0.5));
    if (local && nivel(e.aldea, 'murallas')) this.add2(texto(this, x + 250, 310, `Sello +${8 * nivel(e.aldea, 'murallas')} %`, 13, HEX.vida).setOrigin(0.5));
    this.add2(boton(this, x + 90, 384, 150, 46, 'Jugar', () => this.jugar(false), { fill: 0x3a3218, size: 20 }).setActivo(e.titulares.length === 5));
    this.add2(boton(this, x + 250, 384, 150, 46, 'Ver simulación', () => this.jugar(true), { size: 15 }).setActivo(e.titulares.length === 5));
    this.add2(boton(this, x + 410, 384, 150, 46, 'Resultado rápido', () => this.rapido(), { size: 15 }).setActivo(e.titulares.length === 5));

    // Entrenamiento
    const ex = x + 540;
    this.add2(panel(this, ex + 230, 300, 460, 240, COL.panel, COL.borde, 0.92));
    const entrenar = disponible(e,'entreno');
    this.add2(texto(this, ex + 24, 198, entrenar ? 'Entrenamiento de la jornada' : 'Tu primera jornada', 20, HEX.oro));
    if (e.titulares.length !== 5) {
      this.add2(texto(this, ex + 20, 236, 'Completa los cinco puestos en Alineación para entrenar y jugar la jornada.', 16, HEX.tenue, { wordWrap: { width: 410 } }));
      this.add2(boton(this, ex + 230, 340, 230, 46, 'Completar equipo', () => { this.tab = 'alineacion'; this.mostrar(); }));
    } else if (!entrenar) {
      this.add2(texto(this,ex+20,237,'Revisa tus cinco titulares en Equipo. Pulsa Jugar para dirigir la batalla, Ver simulación para observarla o Resultado rápido para ir al marcador.',17,HEX.tinta,{wordWrap:{width:415}}));
    } else if (e.entrenado) {
      this.add2(texto(this, ex + 20, 232, 'Ya habéis entrenado esta jornada. Vuelve tras la próxima batalla.', 16, HEX.tenue, { wordWrap: { width: 420 } }));
    } else {
      const pts = puntosEntreno(e.aldea).toLocaleString('es-ES');
      const vida = vidaEntreno(e.aldea);
      const extra = vida ? ' y +' + vida.toLocaleString('es-ES') + ' de vida' : '';
      this.add2(texto(this, ex + 20, 226, `Los cinco titulares ganan +${pts} en el atributo elegido${extra}.`, 15, HEX.tenue, { wordWrap: { width: 420 } }));
      const focos = [['poder', 'Puntería de Zoltraak'], ['defensa', 'Aguantar la barrera'], ['control', 'Meditar ocultando maná'], ['velocidad', 'Esquivar como Stark']];
      focos.forEach(([st, t], i) => {
        this.add2(boton(this, ex + 120 + (i % 2) * 220, 300 + Math.floor(i / 2) * 58, 210, 48, `${t}\n+${pts} ${STATS[st]}`, () => {
          this.entrenar(st);
          guardar(e);
          this.aviso = `Tus titulares ganan +${pts} de ${STATS[st].toLowerCase()}${extra}.`;
          this.mostrar();
        }, { size: 13 }));
      });
    }

    // Últimos resultados, con una ficha de color por resultado
    this.add2(panel(this, x + 250, 496, 500, 128, COL.panel, COL.borde, 0.92));
    this.add2(texto(this, x + 24, 446, 'Últimos resultados', 18, HEX.oro));

    if (!e.ultimos.length) this.add2(texto(this, x + 20, 474, 'Aún no habéis jugado ninguna batalla esta temporada.', 15, HEX.tenue));
    e.ultimos.slice(0, 3).forEach((t, i) => {
      const y = 482 + i * 26;
      const tipo = /Victoria/.test(t) ? ['V', COL.vida] : /Empate/.test(t) ? ['E', COL.oro] : ['D', COL.mal];
      this.add2(this.add.rectangle(x + 32, y, 20, 20, tipo[1]));
      this.add2(texto(this, x + 32, y, tipo[0], 13, '#10131f').setOrigin(0.5));
      this.add2(texto(this, x + 50, y, t.replace(/^(J\d+): (Victoria|Empate|Derrota) /, '$1 · '), 14, HEX.tinta).setOrigin(0, 0.5));
    });
    // Carruaje
    this.add2(panel(this, x + 770, 496, 460, 128, COL.panel, COL.borde, 0.92));
    this.add2(this.add.image(x + 580, 496, icono(this, 'carruaje')).setScale(1.5));
    this.add2(texto(this, x + 620, 448, 'Carruaje de viajeros', 18, HEX.oro));
    this.add2(texto(this, x + 620, 474, this.textoCarruaje(), 14, HEX.tinta, { wordWrap: { width: 370 } }));
    if (e.oferta || (e.carruajes.listos && candidatos(e).length)) this.add2(boton(this, x + 900, 534, 150, 34, 'Abrir carruaje', () => { this.tab = 'carruaje'; this.mostrar(); }, { size: 14, fill: 0x3a3218 }));

    // Tus titulares, de pie en la sala
    const n = e.titulares.length;
    e.titulares.forEach((id, i) => {
      const cx = x + 500 + (i - (n - 1) / 2) * 180;
      this.add2(this.add.ellipse(cx, 676, 116, 16, 0x000000, 0.4));
      const img = escalar(this.add.image(cx, 680, texturaDe(this, id)).setOrigin(0.5, 1), 8.8);
      this.add2(img);
      this.animSede.push(this.tweens.add({ targets: img, y: 677, duration: 900 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: i * 140 }));
      this.add2(texto(this, cx, 688, DATA.personajes[id].nombre, 14, HEX.tinta).setOrigin(0.5, 0));
      img.setInteractive({ useHandCursor: true }).on('pointerdown', () => abrirFicha(this, id, { mods: e.mods[id], tiene: true }));
    });
  }

  precioComida(c) { return Math.round(c.precio * descuentoComida(this.e.aldea)); }

  // ===== Aldea =====
  pAldea() {
    const e = this.e, a = e.aldea;
    const x = 250;
    const fase = FASES[a.fase];
    this.add2(texto(this, x, 84, fase.nombre, 30, HEX.oro));
    this.add2(texto(this, x + 200, 94, `${a.habitantes.toLocaleString('es-ES')} habitantes · ${sumaNiveles(a)} niveles de edificios · máximo nivel ${nivelMaximo(a)} por edificio`, 16, HEX.tenue));
    // La aldea pintada, con su marco; un clic la abre a pantalla completa
    this.add2(panel(this, x - 8, 122, 616, 344, COL.cueroOscuro, 0xd9a441, 1, 0));
    this.add2(pintarAldea(this, a, { x: x - 20, y: 130 }));
    const mg = this.add.graphics();
    // Tapa lo que sobresale del cuadro por los lados y vuelve a dibujar el marco
    mg.fillStyle(0x24130c, 1).fillRect(x - 22, 128, 22, 332).fillRect(x + 600, 128, 22, 332);
    this.add2(mg);
    this.add2(this.marcoCuadro(x - 8, 122, 616, 344));
    this.add2(cinta(this, x + 300, 140, 300, 34, COL.esmalte));
    const rotulo = this.add2(texto(this, x + 300, 140, e.nombre, 17, HEX.tinta).setOrigin(0.5));
    rotulo.setScale(Math.min(1, 270 / rotulo.width));
    this.add2(boton(this, x + 524, 436, 136, 34, 'Ver en grande', () => this.verAldea(), { size: 14 }));
    // Progreso a la siguiente fase
    const falta = faltaParaFase(a);
    const py = 492;
    if (falta) {
      const sig = FASES[a.fase + 1];
      this.add2(texto(this, x, py, `Para ser ${sig.nombre}: ${sig.habitantes.toLocaleString('es-ES')} habitantes y ${sig.niveles} niveles de edificios`, 16, HEX.oro));
      const gb = this.add.graphics();
      const f1 = Math.min(1, a.habitantes / sig.habitantes), f2 = Math.min(1, sumaNiveles(a) / sig.niveles);
      barraMarco(gb, x + 16, py + 32, 268, 12, f1, COL.vida);
      barraMarco(gb, x + 316, py + 32, 268, 12, f2, 0xd9a441);
      this.add2(gb);
      this.add2(texto(this, x, py + 46, falta.habitantes ? `Faltan ${falta.habitantes.toLocaleString('es-ES')} habitantes` : 'Habitantes: ¡listo!', 13, HEX.tenue));
      this.add2(texto(this, x + 310, py + 46, falta.niveles ? `Faltan ${falta.niveles} niveles` : 'Edificios: ¡listo!', 13, HEX.tenue));
    } else {
      this.add2(texto(this, x, py, 'Tu aldea ya es la capital del reino. Has alcanzado la última fase.', 16, HEX.oro));
    }
    this.add2(panel(this, x - 12, py + 70, 624, 62, COL.panel, COL.borde, 0.9, 0));
    if (disponible(e,'obras')) this.add2(texto(this,x+10,py+87,a.construccion ? 'Obra en curso · ' + a.construccion.restantes + ' jornadas' : 'Sin obras en curso',15,HEX.hielo));

    this.add2(texto(this,x+257,py+82,'Cada jornada atrae habitantes. En casa también cobras taquilla. Sube de fase para mejorar los edificios.',13,HEX.tenue,{wordWrap:{width:348}}));
    // Edificios
    const bx = x + 620;
    EDIFICIOS.filter(b => disponible(e,b.id)).forEach((b, i) => {
      const y = 128 + i * 94;
      const n = nivel(a, b.id);
      this.add2(panel(this, bx + 190, y + 44, 380, 88, COL.panel, n ? COL.borde : 0x2a3160, 0.95));
      this.add2(this.add.image(bx + 30, y + 26, icono(this, b.id)).setAlpha(n ? 1 : 0.55));
      this.add2(texto(this, bx + 52, y + 13, b.nombre, 17, n ? HEX.oro : HEX.tinta));
      this.add2(texto(this, bx + 366, y + 15, n ? `${'★'.repeat(n)}${'☆'.repeat(Math.max(0, nivelMaximo(a) - n))}` : 'En ruinas', 13, n ? HEX.oro : HEX.tenue).setOrigin(1, 0));
      this.add2(texto(this, bx + 14, y + 42, n ? efecto(b.id, n) : b.desc, 13, n ? HEX.tinta : HEX.tenue, { wordWrap: { width: 232 } }));
      const max = n >= nivelMaximo(a);
      const coste = costeMejora(a, b.id);
      const bt = boton(this, bx + 310, y + 62, 124, 32, max ? (n >= 6 ? 'Al máximo' : 'Sube de fase') : `${n ? 'Mejorar' : 'Construir'} · ${coste}`, () => {
        if (!puedeMejorar(a, b.id, e.oro)) return;
        e.oro -= coste;
        a.edificios[b.id]++;
        const nueva = comprobarFase(a);
        sfx(nueva ? 'victoria' : 'construir');
        this.aviso = nueva ? `¡${b.nombre} al nivel ${a.edificios[b.id]}! Tu aldea ya es ${nueva === 'Pueblo' ? 'un' : 'una'} ${nueva}.` : `${b.nombre}: ahora ${efecto(b.id, a.edificios[b.id]).toLowerCase()}.`;
        guardar(e); this.mostrar();
      }, { size: 12, fill: max ? COL.panel2 : 0x2a3a2a, sonido: 'moneda' }).setActivo(puedeMejorar(a, b.id, e.oro));
      this.add2(bt);
      if (n && !max) this.add2(texto(this, bx + 14, y + 64, `→ ${efecto(b.id, n + 1)}`, 12, '#9aa2c8'));
    });
  }

  /** Marco de cuadro: cuero, oro y cantoneras, con el centro hueco. */
  marcoCuadro(x, y, w, h) {
    const g = this.add.graphics();
    const lado = (m, t, c) => g.fillStyle(c, 1).fillRect(x + m, y + m, w - 2 * m, t).fillRect(x + m, y + h - m - t, w - 2 * m, t).fillRect(x + m, y + m, t, h - 2 * m).fillRect(x + w - m - t, y + m, t, h - 2 * m);
    lado(0, 2, 0x24130c); lado(2, 4, 0x8a5a34); lado(2, 2, 0xb98250); lado(6, 2, 0xe2b04a); lado(8, 2, 0x24130c);
    return cantoneras(g, x, y, w, h);
  }

  /** La aldea a pantalla completa. */
  verAldea() {
    sfx('ok');
    const c = this.add.container(0, 0).setDepth(950);
    c.add(this.add.rectangle(640, 360, 4000, 3120, 0x24130c, 1).setInteractive());
    c.add(pintarAldea(this, this.e.aldea, { x: 0, y: 0, escala: 2 }));
    const g = this.add.graphics();
    g.fillStyle(0x24130c, 1).fillRect(SOBRA.x, 656, SOBRA.w, 1300).fillStyle(0xe2b04a, 1).fillRect(SOBRA.x, 656, SOBRA.w, 2).fillStyle(0x5b3a26, 1).fillRect(SOBRA.x, 660, SOBRA.w, 1300);
    zona(g, SOBRA.x, 656, SOBRA.w, 1300, 0x5b3a26);
    c.add(g);
    c.add(texto(this, 30, 688, `${this.e.nombre} · ${FASES[this.e.aldea.fase].nombre} · ${this.e.aldea.habitantes.toLocaleString('es-ES')} habitantes`, 22, HEX.oro).setOrigin(0, 0.5));
    c.add(boton(this, 1160, 688, 180, 42, 'Volver', () => c.destroy(), { size: 17 }));
  }

  // ===== Alineación =====
  pAlineacion() {
    const e = this.e;
    const x = 250;
    this.add2(texto(this, x, 90, `Alineación (${e.titulares.length}/5)`, 26, HEX.oro));

    const indicar = this.cambio ? 'Elige a quién sustituir en el tablero o pulsa Cancelar.' :
      'Clic para alinear. Clic derecho para ver la ficha.';
    this.add2(texto(this, x, 137, indicar, 14, this.cambio ? HEX.oro : HEX.tenue));
    if (this.cambio) {
      this.add2(boton(this, x + 308, 108, 116, 34, 'Cancelar', () => {
        this.cambio = null; this.mostrar();
      }, { size: 14 }));
    }
    const cambiar = sale => {
      const i = e.titulares.indexOf(sale);
      if (i < 0 || !this.cambio || e.titulares.includes(this.cambio)) return;
      e.titulares[i] = this.cambio;
      this.cambio = null;
      guardar(e);
      this.mostrar();
    };
    [['todos', 'Todos'], ...Object.entries(ROLES), ['especial', 'Promos']].forEach(([rol, titulo], i) => {
      const activo = this.filtroRol === rol;
      const b = boton(this, 694 + i * 126, 149, 120, 30, titulo, () => {
        this.filtroRol = rol;
        this.paginas.alineacion = 0;
        this.mostrar();
      }, { size: 13, fill: activo ? 0x3a3218 : COL.panel2 });
      if (activo) b.setBorde(COL.oro);
      this.add2(b);
    });
    Object.keys(DATA.formaciones).forEach((f, i) => {
      const b = boton(this, x + 470 + i * 104, 110, 96, 38, f, () => { e.formacion = f; guardar(e); this.mostrar(); }, { size: 15 });
      if (f === e.formacion) b.setBorde(COL.oro);
      this.add2(b);
    });
    this.add2(boton(this, x + 930, 110, 140, 38, 'Automática', () => { this.alinearAuto(); this.cambio = null; this.filtroRol = 'todos'; this.paginas.alineacion = 0; guardar(e); this.mostrar(); }, { size: 15 }));

    // Tablero: la formación vista desde arriba, la vanguardia delante
    const bx = x - 6, by = 166, bw = 366, bh = 506;
    this.add2(panel(this, bx, by, bw, bh, 0x1c2a3a, COL.borde, 0.95, 0));
    const tab = this.add2(this.add.graphics());
    tab.lineStyle(2, 0xa88450, 0.8);
    [['Vanguardia', 0.312], ['Media', 0.561], ['Retaguardia', 0.782]].forEach(([t, f]) => {
      const yy = by + bh * f;
      tab.lineBetween(bx + 14, yy + 34, bx + bw - 14, yy + 34);
      this.add2(texto(this, bx + 16, yy - 48, t, 12, '#6a86aa'));
    });
    tab.strokeCircle(bx + bw / 2, by + bh - 44, 26);
    this.add2(texto(this, bx + bw / 2, by + bh - 44, 'Tu sello', 12, '#6a86aa').setOrigin(0.5));
    // Mismo reparto que en la batalla: cada hueco se queda con el primer titular de su rol.
    const slots = DATA.formaciones[e.formacion];
    const libres = [...e.titulares];
    slots.forEach((sl) => {
      const sx = bx + 30 + sl.y * (bw - 60);
      const sy = by + 50 + ((0.42 - sl.x) / 0.32) * (bh - 170);
      let k = libres.findIndex((t) => DATA.personajes[t].rol === sl.rol);
      if (k < 0) k = 0;
      const id = libres.splice(k, 1)[0];
      const i = e.titulares.indexOf(id);
      this.add2(this.add.ellipse(sx, sy + 34, 54, 10, 0x000000, 0.4));
      if (!id) {
        this.add2(this.add.circle(sx, sy + 6, 24, 0x000000, 0.25).setStrokeStyle(2, 0x6a86aa));
        this.add2(texto(this, sx, sy + 6, '?', 20, '#6a86aa').setOrigin(0.5));
        this.add2(texto(this, sx, sy + 40, ROLES[sl.rol], 12, HEX.tenue).setOrigin(0.5, 0));
        return;
      }
      const c = DATA.personajes[id];
      const img = escalar(this.add.image(sx, sy + 36, texturaDe(this, id)).setOrigin(0.5, 1), 7.6);
      this.add2(img);
      img.setInteractive({ useHandCursor: true }).on('pointerdown', p => {
        if (this.cambio && !p.rightButtonDown()) cambiar(id);
        else abrirFicha(this, id, { mods: e.mods[id], tiene: true });
      });
      const fuera = c.rol !== sl.rol;
      this.add2(texto(this, sx, sy + 38, c.nombre, 13, fuera ? HEX.mal : HEX.tinta, { stroke: '#0b0e1c', strokeThickness: 3 }).setOrigin(0.5, 0));
      this.add2(texto(this, sx, sy + 55, fuera ? `Fuera de rol (${ROLES[sl.rol]}) −10 %` : `${i + 1} · ${ROLES[sl.rol]}`, 11, fuera ? HEX.mal : HEX.tenue).setOrigin(0.5, 0));
    });

    // Plantilla en dos columnas
    const orden = e.plantel.filter(id => {
      if (ausente(e, id)) return false;
      const c = DATA.personajes[id];
      if (this.filtroRol === 'especial') return !esDeLaObra(c);
      return this.filtroRol === 'todos' || c.rol === this.filtroRol;
    }).sort((a, b) => (e.titulares.includes(b) - e.titulares.includes(a)) || this.mediaDe(b) - this.mediaDe(a));
    if (!orden.length) this.add2(texto(this, 930, 290, 'Aún no tienes cartas en esta categoría.', 17, HEX.tenue).setOrigin(0.5));
    if (this.cambio) {
      const c = DATA.personajes[this.cambio];
      this.add2(texto(this, 420, 688, 'Entra ' + c.nombre + ' · ' + ROLES[c.rol], 15, HEX.oro).setOrigin(0.5));
    }
    this.paginaPlantel(orden, 'alineacion', 686).forEach((id, i) => {
      const col = i % 2, fila = Math.floor(i / 2);
      const pos = e.titulares.indexOf(id);
      this.add2(tarjeta(this, x + 535 + col * 318, 198 + fila * 62, 310, 60, id, {
        escala: 2.2, compacta: true, marcada: pos >= 0 || id === this.cambio, numero: pos >= 0 ? pos + 1 : null, nivel: e.mods[id]?.nivel, extra: e.mods[id]?.extra, despertar: e.mods[id]?.despertar,
        onClick: () => {
          if (pos >= 0 && this.cambio) return cambiar(id);
          if (pos >= 0) e.titulares.splice(pos, 1);
          else if (e.titulares.length < 5) e.titulares.push(id);
          else {
            this.cambio = this.cambio === id ? null : id;
            return this.mostrar();
          }
          guardar(e); this.mostrar();
        },
        onFicha: () => abrirFicha(this, id, { mods: e.mods[id] }),
      }));
    });
  }

  // ===== Liga =====
  clasificacion() {
    return this.e.tabla.map((f, i) => ({ ...f, i })).sort((a, b) => b.pts - a.pts || (b.kf - b.kc) - (a.kf - a.kc) || b.kf - a.kf);
  }

  nombreGremio(i) { return i === 0 ? this.e.nombre : this.e.gremios[i - 1].nombre; }

  pLiga() {
    const x = 250;
    this.add2(texto(this, x, 90, 'Liga de la Asociación de Magos', 30, HEX.oro));

    if (disponible(this.e,'estrategia')) this.add2(boton(this, 1158, 104, 190, 38, 'Analizar rival', () => {
      this.tab = 'estrategia'; this.aviso = null; this.mostrar();
    }, { size: 16 }));
    const cols = [['Pos', 0], ['Gremio', 50], ['PJ', 420], ['G', 470], ['E', 515], ['P', 560], ['KO', 610], ['Dif', 680], ['Pts', 740]];
    this.add2(panel(this, x - 14, 130, 818, 522, COL.panel, COL.borde, 0.9, 0));
    this.add2(panel(this, x + 812, 130, 200, 522, COL.panel, COL.borde, 0.9, 0));
    cols.forEach(([t, dx]) => this.add2(texto(this, x + dx, 140, t, 15, HEX.tenue)));
    this.clasificacion().forEach((f, k) => {
      const y = 166 + k * 30;
      const yo = f.i === 0;
      if (yo) this.add2(this.add.rectangle(x + 395, y + 10, 796, 28, FILA));
      const col = k < 1 ? HEX.oro : k >= 13 ? HEX.mal : HEX.tinta;
      const vals = [`${k + 1}`, this.nombreGremio(f.i), f.pj, f.g, f.e, f.p, `${f.kf}-${f.kc}`, f.kf - f.kc, f.pts];
      vals.forEach((v, j) => {
        const celda = this.add2(texto(this, x + cols[j][1] + (j === 1 ? 26 : 0), y, String(v), 15, j === 0 ? col : yo ? HEX.oro : HEX.tinta));
        if (j === 1 && celda.width > 330) celda.setScale(330 / celda.width);
      });
      const gr = yo ? null : this.e.gremios[f.i - 1];
      this.add2(this.add.image(x + 60, y + 10, escudo(this, this.nombreGremio(f.i), yo ? this.e.blason?.color || COLOR_PROPIO : gr.color, { propio: yo, simbolo: yo ? this.e.blason?.simbolo : undefined })).setScale(1.4));
    });
    const e = this.e;
    const cx = x + 912;
    const rotulo = (y, t, tam, color) => this.add2(texto(this, cx, y, t, tam, color,
      { align: 'center', wordWrap: { width: 178 } }).setOrigin(0.5, 0));
    rotulo(145, 'Calendario', 20, HEX.oro);
    const inicio = Math.max(0, Math.min(e.jornada, e.calendario.length - 4));
    for (let k = 0; k < 4; k++) {
      const j = inicio + k;
      const [a, b] = e.calendario[j].find(par => par.includes(0));
      const y = 185 + k * 83;
      const rival = this.nombreGremio(a || b);
      const actual = j === e.jornada;
      if (actual) this.add2(this.add.rectangle(cx, y + 29, 182, 76, FILA));
      rotulo(y, 'J' + (j + 1) + ' · ' + (a === 0 ? 'En casa' : 'Fuera') + (j < e.jornada ? ' · Jugada' : ''), 13, actual ? HEX.oro : HEX.tenue);
      rotulo(y + 21, rival, 15, actual ? HEX.oro : HEX.tinta);
    }
    rotulo(523, 'Victoria +3 · Empate +1', 13, HEX.hielo);
    rotulo(551, 'Desempate por diferencia de KO y después por KO a favor.', 13, HEX.tenue);
    rotulo(611, 'Últimos tres puestos\nMitad del premio de oro', 12, HEX.mal);
  }

  // Solo se limita el número de tarjetas visibles. No hay tope de fichajes.
  paginaPlantel(ids, clave, y) {
    const tam = 16;
    const total = Math.ceil(ids.length / tam);
    if (total <= 1) return ids;
    const pagina = Math.min(this.paginas[clave] || 0, total - 1);
    const ir = (n) => { this.paginas[clave] = n; this.aviso = null; this.mostrar(); };
    this.add2(boton(this, 720, y, 140, 32, 'Anterior', () => ir(pagina - 1), { size: 14 }).setActivo(pagina > 0));
    this.add2(texto(this, 933, y, 'Página ' + (pagina + 1) + '/' + total + ' · ' + ids.length + ' cartas', 15, HEX.oro).setOrigin(0.5));
    this.add2(boton(this, 1150, y, 140, 32, 'Siguiente', () => ir(pagina + 1), { size: 14 }).setActivo(pagina + 1 < total));
    return ids.slice(pagina * tam, (pagina + 1) * tam);
  }

  // Una carta obtenida en un banner puede seguir pendiente en el carruaje.
  revisarOferta() {
    const e = this.e;
    if (!e.oferta) return;
    const bases = new Set(e.plantel.filter(id => esDeLaObra(DATA.personajes[id])).map(id => DATA.personajes[id].base));
    e.oferta = e.oferta.filter(id => !bases.has(DATA.personajes[id]?.base));
    if (!e.oferta.length) e.oferta = null;
  }

  // ===== Carruaje =====
  actualizarCarruajes() {
    const c = this.e.carruajes;
    const ms = HORAS_CARRUAJE * 3600 * 1000;
    const n = Math.floor((Date.now() - c.ultimo) / ms);
    if (n > 0) {
      c.listos = Math.min(MAX_CARRUAJES, c.listos + n);
      c.ultimo += n * ms;
      if (c.listos >= MAX_CARRUAJES) c.ultimo = Date.now();
      guardar(this.e);
    }
  }

  textoCarruaje() {
    const c = this.e.carruajes;
    if (this.e.oferta) return 'Tienes viajeros pendientes de recibir.';
    if (!candidatos(this.e).length) return 'Ya has reunido a todos los viajeros disponibles.';
    if (c.listos) return `¡Hay ${c.listos} carruaje${c.listos > 1 ? 's' : ''} esperando en la posada!`;
    const falta = HORAS_CARRUAJE * 3600 * 1000 - (Date.now() - c.ultimo);
    const min = Math.max(1, Math.ceil(falta / 60000)), h = Math.floor(min / 60), m = min % 60;
    const jornadas = 3 - this.e.jornada % 3;
    return 'El próximo llega en ' + h + ' h ' + m + ' min o tras ' + jornadas +
      (jornadas === 1 ? ' jornada.' : ' jornadas.') + ' Se guardan hasta ' + MAX_CARRUAJES + '.';
  }

  pCarruaje() {
    const e = this.e;
    const x = 250;
    this.add2(texto(this, x, 90, 'Carruaje de viajeros', 30, HEX.oro));

    this.add2(texto(this, x, 136, this.textoCarruaje(), 17, HEX.tinta));
    if (!e.oferta) {
      const disponibles = candidatos(e);
      this.add2(boton(this, x + 160, 210, 300, 60, 'Recibir el carruaje', () => {
        if (!this.recibirCarruaje()) return;
        guardar(e); this.animCarruaje = true; this.mostrar();
      }, { fill: 0x3a3218, size: 20 }).setActivo(e.carruajes.listos > 0 && disponibles.length > 0));
      this.add2(texto(this, x, 270, disponibles.length ? 'Llegan hasta tres viajeros. Si quedan pocas cartas por reunir, pueden venir menos. Ficha gratis o recibe oro al despedir.' : 'Ya tienes a todos los viajeros. Guardaremos el carruaje para futuras incorporaciones.', 15, HEX.tenue));
      // El carruaje aparcado en la puerta si hay alguno esperando; si no, su silueta en camino.
      const listo = e.carruajes.listos > 0;
      const coche = this.add2(this.add.image(x + 520, 640, 'aldea_atlas', 'carruaje').setScale(2).setOrigin(0.5, 1));
      if (!listo) coche.setTint(0x2a1c30).setAlpha(0.6);
      else this.animSede.push(this.tweens.add({ targets: coche, y: 637, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
      this.add2(texto(this, x + 520, 652, listo ? `¡${e.carruajes.listos} esperando en la posada!` : 'En camino…', 16, listo ? HEX.oro : HEX.tenue, { stroke: '#0b0e1c', strokeThickness: 4 }).setOrigin(0.5, 0));
      return;
    }
    if (this.animCarruaje) { this.animCarruaje = false; return this.animarCarruaje(x); }
    e.oferta.forEach((id, i) => {
      const cx = x + 170 + i * 340;
      this.add2(tarjeta(this, cx, 330, 320, 200, id, {
        escala: 6, detalle: resumenHabilidades(id), onClick: () => abrirFicha(this, id, { tiene: false }),
      }));
      const rar = DATA.personajes[id].rareza;
      this.add2(boton(this, cx - 80, 460, 150, 46, 'Aceptar', () => {
        if (!e.oferta?.includes(id) || e.plantel.includes(id)) return;
        e.plantel.push(id); e.oferta.splice(i, 1); if (!e.oferta.length) e.oferta = null;
        altas(e);
        this.aviso = `${DATA.personajes[id].nombre} se une al gremio.`;
        revisarBusqueda(e);
        guardar(e); this.mostrar();
      }, { fill: 0x2a3a2a, size: 17 }));
      this.add2(boton(this, cx + 80, 460, 150, 46, `Despedir (+${PRECIO_DESPIDO[rar]})`, () => {
        if (e.oferta?.[i] !== id) return;
        e.oro += PRECIO_DESPIDO[rar]; e.oferta.splice(i, 1); if (!e.oferta.length) e.oferta = null;
        guardar(e); this.mostrar();
      }, { size: 14 }));
    });
  }

  /** Llega el carruaje: entra por la izquierda, se abre la puerta y bajan los viajeros uno a uno. */
  animarCarruaje(x) {
    const e = this.e;
    const coche = this.add2(this.add.image(-260, 600, 'aldea_atlas', 'carruaje').setScale(2).setOrigin(0.5, 1));
    sfx('construir');
    this.tweens.add({ targets: coche, y: 596, yoyo: true, repeat: 5, duration: 110 });
    // Cada llegada tiene su propio ciclo de vida, incluso al cambiar rápido de pestaña.
    const terminar = () => { if (coche.active && coche.scene) this.mostrar(); };
    coche.once('destroy', () => {
      this.input.off('pointerdown', terminar);
      this.tweens.killTweensOf(coche);
    });
    this.tweens.add({
      targets: coche, x: 560, duration: 1300, ease: 'Quad.Out',
      onUpdate: () => { if (coche.active && Math.random() < 0.3) { const d = this.add2(this.add.rectangle(coche.x - 120, 596 + Math.random() * 6, 8, 8, 0xb8a488, 0.7)); this.tweens.add({ targets: d, alpha: 0, x: d.x - 40, y: d.y - 20, duration: 600 }); } },
      onComplete: () => {
        if (!coche.active || !e.oferta) return;
        e.oferta.forEach((id, i) => {
          this.time.delayedCall(250 + i * 650, () => {
            if (!coche.active) return;
            const rar = DATA.personajes[id].rareza;
            const col = { bronce: 0xc08a5a, plata: 0xc8d0e0, oro: 0xe8bd5e, leyenda: 0xd070f0 }[rar] || 0xffffff;
            sfx(rar === 'oro' || rar === 'leyenda' ? 'firma' : rar === 'plata' ? 'magia' : 'moneda');
            const luz = this.add2(this.add.circle(560, 540, 20, col, 0.8));
            this.tweens.add({ targets: luz, scale: 6, alpha: 0, duration: 500 });
            const t = this.add2(tarjeta(this, 560, 540, 320, 200, id, { escala: 6, detalle: resumenHabilidades(id) }).setScale(0.15).setAlpha(0));
            this.tweens.add({ targets: t, x: x + 170 + i * 340, y: 330, scale: 1, alpha: 1, duration: 450, ease: 'Back.Out' });
            if (rar === 'oro' || rar === 'leyenda') this.cameras.main.flash(200, 255, 230, 160);
          });
        });
        this.time.delayedCall(250 + e.oferta.length * 650 + 700, terminar);
      },
    });
    this.add2(texto(this, 640, 700, 'Haz clic para ver a todos', 13, HEX.tenue).setOrigin(0.5, 1));
    this.time.delayedCall(300, () => {
      if (coche.active) this.input.once('pointerdown', terminar);
    });
  }

  // ===== Banners (gacha) =====
  pBanners() {
    const e = this.e;
    const x = 250;
    const activos = bannersActivos();
    if (this.premiosGacha) return this.mostrarPremios(x);
    this.add2(texto(this, x, 84, 'Banners', 30, HEX.oro));
    this.add2(texto(this, x + 150, 96, 'Usa cristales de maná para conseguir variantes exclusivas de temporada.', 15, HEX.tenue));
    if (!activos.length) { this.add2(texto(this, x, 160, 'Ahora mismo no hay ningún banner abierto.', 18)); return; }
    const b = activos.find((k) => k.id === this.bannerSel) || activos[0];
    this.bannerSel = b.id;
    const colB = parseInt(b.color.slice(1), 16);
    activos.forEach((k, i) => {
      const bt = boton(this, x + 110 + i * 232, 150, 220, 40, k.nombre, () => { this.bannerSel = k.id; this.mostrar(); }, { size: 15, fill: k.id === b.id ? tonoOscuro(parseInt(k.color.slice(1), 16)) : COL.panel2 });
      if (k.id === b.id) bt.setBorde(COL.oro);
      this.add2(bt);
    });
    // Lo que viene después, según la hoja de ruta
    const prox = GACHA.banners.filter((k) => k.abierto === false);
    if (prox.length) this.add2(texto(this, x + 110 + activos.length * 232 - 100, 134, `Próximamente: ${prox.map((k) => `${k.nombre.replace('Collab: ', '')} (${k.fecha || 'por anunciar'})`).join(' · ')}`, 12, HEX.tenue, { wordWrap: { width: 1000 - activos.length * 232 } }));
    // Escaparate del banner
    const px0 = x - 4, py0 = 180, pw = 1004, ph = 316;
    const cielo = this.add.graphics();
    const bandas = 26, alto = Math.ceil(ph / bandas);
    for (let i = 0; i < bandas; i++) cielo.fillStyle(mezcla(mezcla(colB, 0x1a1030, 0.62), mezcla(colB, 0x120a1c, 0.88), i / bandas), 1).fillRect(px0, py0 + alto * i, pw, alto);
    for (let i = 0; i < 90; i++) {
      const sx = px0 + ((i * 97 + i * i * 13) % pw), sy = py0 + ((i * 53 + i * i * 7) % (ph - 70));
      cielo.fillStyle(i % 3 ? 0xffffff : colB, 0.3 + (i % 5) * 0.14).fillRect(Math.round(sx / 2) * 2, Math.round(sy / 2) * 2, i % 7 ? 2 : 4, i % 7 ? 2 : 4);
    }
    // Colinas del horizonte y suelo
    for (let i = 0; i < pw / 4; i++) {
      const h1 = 60 + Math.sin(i * 0.05) * 16 + Math.sin(i * 0.13 + 1) * 8, h2 = 44 + Math.sin(i * 0.035 + 2) * 9;
      cielo.fillStyle(mezcla(colB, 0x140c1e, 0.78), 1).fillRect(px0 + i * 4, py0 + ph - Math.round((h1 + 30) / 2) * 2, 4, Math.round((h1 + 30) / 2) * 2);
      cielo.fillStyle(mezcla(colB, 0x100818, 0.9), 1).fillRect(px0 + i * 4, py0 + ph - Math.round((h2 + 34) / 2) * 2, 4, Math.round((h2 + 34) / 2) * 2);
    }
    zona(cielo, px0, py0, pw, ph, mezcla(colB, 0x120a1c, 0.85));
    this.add2(cielo);
    const nieve = this.add2(this.add.container(0, 0));
    ambiente(this, nieve, b.id.includes('navidad') ? 'nieve' : 'mana', [px0, py0, pw, ph]);
    this.add2(this.marcoCuadro(px0 - 10, py0 - 10, pw + 20, ph + 20));
    this.add2(texto(this, px0 + 24, py0 + 16, b.nombre, 34, HEX.oro, { stroke: '#000000', strokeThickness: 5 }));
    this.add2(texto(this, px0 + 26, py0 + 62, b.lema, 16, HEX.tinta, { stroke: '#000000', strokeThickness: 3 }));
    const n = b.personajes.length, paso = (pw - 100) / n, escala = n > 6 ? 7 : n > 4 ? 10 : 11;
    b.personajes.forEach((id, i) => {
      const cx = px0 + 50 + paso * (i + 0.5), cy = py0 + 250;
      const carta = DATA.personajes[id];
      this.add2(this.add.ellipse(cx, cy, 120, 22, 0x000000, 0.35));
      const img = escalar(this.add.image(cx, cy, texturaDe(this, id)).setOrigin(0.5, 1), escala);
      ilustrar(img, id, paso - 10, 168);
      this.add2(img);
      const tw = this.tweens.add({ targets: img, y: img.y - 6, duration: 1400 + i * 120, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      img.once('destroy', () => tw.remove());
      const clic = this.add.rectangle(cx, cy - 90, Math.min(200, paso), 190, 0x000000, 0.001).setInteractive({ useHandCursor: true });
      clic.on('pointerdown', () => { sfx('ok'); abrirFicha(this, id, { mods: e.mods[id], tiene: e.plantel.includes(id) }); });
      this.add2(clic);
      const tieneTxt = e.plantel.includes(id) ? `\nDespertar ${e.mods[id]?.despertar || 0}/${GACHA.despertarMax}` : '';
      this.add2(texto(this, cx, cy + 4, carta.nombre, 17, HEX.oro, { stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5, 0));
      const detalle = this.add2(texto(this, cx, cy + 26, `Media ${mediaCon(id, 0, e.mods[id]?.extra)} · ${DATA.escuelas.escuelas[carta.escuela].nombre}${tieneTxt}`, 12, HEX.tinta, { align:'center', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5, 0));
      detalle.setScale(Math.min(1,(paso-8)/detalle.width,32/detalle.height));
    });
    // Tiradas
    const cr = cristales();
    const y0 = py0 + ph + 28;
    this.add2(texto(this, x, y0, textoProbabilidades(), 14, HEX.tenue));
    this.add2(texto(this, x, y0 + 24, `Variante garantizada en ${faltanGarantia(e, b)} tiradas o menos. Las repetidas mejoran sus atributos hasta el despertar ${GACHA.despertarMax}.`, 14, HEX.tenue));
    const t1 = boton(this, x + 160, y0 + 92, 300, 56, `Tirar ×1 · ${GACHA.coste}`, () => this.tirarBanner(b, 1), { size: 20, fill: 0x22344a, icono: icono(this, 'cristal'), sonido: false }).setActivo(cr >= GACHA.coste);
    const t10 = boton(this, x + 490, y0 + 92, 300, 56, `Tirar ×10 · ${GACHA.coste10}`, () => this.tirarBanner(b, 10), { size: 20, fill: 0x3a3218, icono: icono(this, 'cristal'), sonido: false }).setActivo(cr >= GACHA.coste10);
    this.add2(t1); this.add2(t10);
    this.add2(texto(this, x + 670, y0 + 72, `Ganas cristales jugando: ${CRISTALES.jornada.L} por victoria de liga,\nal acabar la temporada, en el Examen y en el Viaje.`, 13, HEX.tenue, { lineSpacing: 3 }));
  }

  tirarBanner(b, n) {
    const e = this.e;
    if (this.premiosGacha || ![1, 10].includes(n)) return;
    if (!bannersActivos().includes(b)) {
      this.aviso = 'El banner se ha cerrado. Conservas tus cristales.';
      return this.mostrar();
    }
    const coste = n === 10 ? GACHA.coste10 : GACHA.coste * n;
    if (!gastarCristales(coste)) return;
    sfx('magia');
    this.premiosGacha = tirar(e, b, n);
    revisarBusqueda(e);
    altas(e);
    this.revisarOferta();
    this.premiosVistos = false;
    guardar(e);
    this.mostrar();
  }

  /** Resultado de las tiradas: las cartas se revelan una a una, con luz según el premio. */
  mostrarPremios(x) {
    const premios = this.premiosGacha;
    const anim = !this.premiosVistos;
    this.premiosVistos = true;
    this.add2(texto(this, x, 84, premios.length > 1 ? `${premios.length} tiradas` : 'Tirada', 30, HEX.oro));
    const porFila = premios.length > 1 ? 5 : 1;
    const w = 190, h = 230;
    premios.forEach((p, i) => {
      const col = i % porFila, fila = Math.floor(i / porFila);
      const cx = porFila === 1 ? 750 : x + 100 + col * 200, cy = porFila === 1 ? 330 : 250 + fila * 245;
      const c = this.add.container(cx, cy);
      const carta = p.id ? DATA.personajes[p.id] : null;
      const colR = p.tipo === 'variante' ? 0xff8ad8 : carta ? RAREZA[carta.rareza].col : 0x4a5078;
      const g = this.add.graphics();
      marco(g, -w / 2, -h / 2, w, h, p.tipo === 'variante' ? 0x3a1f4a : COL.panel2, colR);
      if (carta) hornacina(g, -w / 2 + 14, -h / 2 + 14, w - 28, 134, parseInt(DATA.escuelas.escuelas[carta.escuela].color.slice(1), 16), colR);
      c.add(g);
      if (carta) {
        const img = escalar(this.add.image(0, 30, texturaDe(this, p.id)).setOrigin(0.5, 1), 7);
        ilustrar(img, p.id, w - 24, 130);
        img.setInteractive({ useHandCursor: true }).on('pointerdown', () =>
          abrirFicha(this, p.id, { mods: this.e.mods[p.id], tiene: this.e.plantel.includes(p.id) }));
        c.add(img);
        c.add(texto(this, 0, 40, carta.nombre, 17, HEX.oro).setOrigin(0.5, 0));
        c.add(texto(this, 0, 62, p.tipo === 'variante' ? carta.variante : RAREZA[carta.rareza].nombre, 12, p.tipo === 'variante' ? '#ff9ae0' : RAREZA[carta.rareza].color).setOrigin(0.5, 0));
      } else {
        c.add(this.add.image(0, -20, icono(this, 'oro')).setScale(2));
        c.add(texto(this, 0, 40, 'Bolsa de oro', 17, HEX.oro).setOrigin(0.5, 0));
      }
      c.add(texto(this, 0, 86, p.texto, 13, p.estado === 'nueva' || p.estado === 'despertar' ? HEX.vida : HEX.tenue, { align: 'center', wordWrap: { width: w - 20 } }).setOrigin(0.5, 0));
      this.add2(c);
      if (anim) {
        c.setAlpha(0).setScale(0.3);
        this.time.delayedCall(150 + i * 220, () => {
          if (!c.active) return;
          const luz = this.add2(this.add.circle(cx, cy, 30, colR, 0.8));
          this.tweens.add({ targets: luz, scale: 5, alpha: 0, duration: 450, onComplete: () => luz.destroy() });
          this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 320, ease: 'Back.Out' });
          sfx(p.tipo === 'variante' ? 'firma' : carta && (carta.rareza === 'oro' || carta.rareza === 'leyenda') ? 'magia' : 'moneda');
          if (p.tipo === 'variante') this.cameras.main.flash(260, 255, 200, 240);
        });
      }
    });
    const yb = porFila === 1 ? 560 : 250 + Math.ceil(premios.length / porFila) * 245 - 90;
    this.add2(boton(this, 750, Math.min(668, yb), 260, 50, 'Continuar', () => { this.premiosGacha = null; this.mostrar(); }, { size: 18, fill: 0x3a3218 }));
  }

  // ===== Colección =====
  pColeccion() {
    const e = this.e;
    const x = 250;
    const filtro = this.filtroCol || 'todos';
    const ORDEN = { obra: 0, variante: 1, collab: 2 };
    const todas = Object.entries(DATA.personajes).filter(([id]) => !INICIALES.includes(id)).sort(([, a], [, b]) => (ORDEN[a.origen] ?? 3) - (ORDEN[b.origen] ?? 3));
    const lista = todas.filter(([, c]) => (filtro === 'todos' ? c.origen !== 'collab' : filtro === 'obra' ? c.origen === 'obra' : filtro === 'collabs' ? c.origen === 'collab' : c.origen === 'variante'));
    const tiene = (id) => e.plantel.includes(id) || (DATA.personajes[id].origen === 'obra' && e.plantel.some((p) => DATA.personajes[p].origen === 'obra' && DATA.personajes[p].base === DATA.personajes[id].base));
    const n = todas.filter(([id]) => tiene(id)).length;
    this.add2(texto(this, x, 84, 'Colección', 30, HEX.oro));
    this.add2(boton(this,1100,148,290,36,'Álbum de vínculos',() => {
      this.tab = 'vinculos'; this.filtroVinculo = 'todos'; this.paginas.vinculos = 0;
      this.pareja = null; this.aviso = null; this.mostrar();
    },{size:15,fill:0x3a3218}));
    this.add2(texto(this, x + 190, 96, `Tienes ${n} de ${todas.length}. Haz clic en un personaje para ver su ficha.`, 15, HEX.tenue));
    [['todos', 'Obra y variantes'], ['obra', 'De la obra'], ['variantes', 'Variantes'], ['collabs', 'Collabs']].forEach(([id, t], i) => {
      const b = boton(this, x + 80 + i * 170, 148, 160, 36, t, () => { this.filtroCol = id; this.mostrar(); }, { size: 14, fill: id === filtro ? 0x3a3218 : COL.panel2 });
      if (id === filtro) b.setBorde(COL.oro);
      this.add2(b);
    });
    this.add2(panel(this, x - 12, 174, 1026, 8 + 88 * Math.ceil(lista.length / 14) + 14, COL.panel, COL.borde, 1, 0));
    const porFila = 14, tw = 68, th = 84;
    lista.forEach(([id, c], i) => {
      const cx = x + 34 + (i % porFila) * (tw + 4), cy = 226 + Math.floor(i / porFila) * (th + 4);
      const si = tiene(id);
      const rar = RAREZA[c.rareza] || RAREZA.bronce;
      const g = this.add.graphics();
      g.fillStyle(0x0a0c18, 1).fillRect(cx - tw / 2, cy - th / 2, tw, th);
      g.fillStyle(si ? (c.origen === 'obra' ? rar.col : 0xff8ad8) : 0x7a5636, 1).fillRect(cx - tw / 2 + 2, cy - th / 2 + 2, tw - 4, th - 4);
      g.fillStyle(si ? COL.panel2 : 0xbfa274, 1).fillRect(cx - tw / 2 + 4, cy - th / 2 + 4, tw - 8, th - 8);
      zona(g, cx - tw / 2, cy - th / 2, tw, th, si ? COL.panel2 : 0xbfa274);
      this.add2(g);
      const img = busto(this, cx, cy - 8, id, tw - 8, th - 24, 0.62);
      if (!si) img.setTint(0x5a3c24).setTintMode(Phaser.TintModes.FILL).setAlpha(0.75);
      this.add2(img);
      const rot = this.add2(texto(this, cx, cy + 24, c.nombre, 11, si ? HEX.tinta : HEX.tenue).setOrigin(0.5));
      if (rot.width > tw - 10) rot.setScale((tw - 10) / rot.width);
      if (c.origen !== 'obra') this.add2(this.add.rectangle(cx + tw / 2 - 10, cy - th / 2 + 10, 8, 8, 0xff8ad8));
      const clic = this.add.rectangle(cx, cy, tw, th, 0x000000, 0.001).setInteractive({ useHandCursor: true });
      clic.on('pointerdown', () => { sfx('ok'); abrirFicha(this, id, { mods: e.mods[id], tiene: si }); });
      this.add2(clic);
    });
  }

  // ===== Despensa =====
  pDespensa() {
    const e = this.e;
    const x = 250;
    this.add2(texto(this, x, 90, 'Despensa', 30, HEX.oro));
    if (this.comida) {
      const c = this.comida;
      this.add2(texto(this, x, 136, `¿Quién se come ${c.nombre[0].toLowerCase()}${c.nombre.slice(1)}? (${c.desc})`, 17));
      const precio = this.precioComida(c);
      this.add2(boton(this, x + 900, 136, 140, 36, 'Cancelar', () => { this.comida = null; this.mostrar(); }, { size: 14 }));
      this.paginaPlantel(e.plantel, 'despensa', 582).forEach((id, i) => {
        const col = i % 4, fila = Math.floor(i / 4);
        this.add2(tarjeta(this, x + 125 + col * 255, 210 + fila * 92, 245, 84, id, {
          escala: 3, nivel: e.mods[id]?.nivel, extra: e.mods[id]?.extra,
          onClick: () => {
            if (e.oro < precio) {
              this.comida = null;
              this.aviso = 'No queda suficiente oro para esta compra.';
              return this.mostrar();
            }
            this.comprar(c,id);
            this.aviso = `${DATA.personajes[id].nombre}: ${c.desc}.`;
            this.comida = null;
            guardar(e); this.mostrar();
          },
        }));
      });
      return;
    }
    this.add2(texto(this, x, 136, `Comidas y pociones que mejoran para siempre una estadística.${nivel(e.aldea, 'iglesia') ? ` La iglesia te hace un ${8 * nivel(e.aldea, 'iglesia')} % de descuento.` : ''}`, 17, HEX.tenue));
    DATA.liga.comidas.forEach((c, i) => {
      const y = 200 + i * 80;
      this.add2(panel(this, x + 380, y + 20, 760, 68, COL.panel2, COL.borde, 0.95));
      const ic = icono(this, c.id);
      if (ic) this.add2(this.add.image(x + 44, y + 20, ic).setScale(1.5));
      this.add2(texto(this, x + 86, y, c.nombre, 20, HEX.oro));
      this.add2(texto(this, x + 86, y + 28, c.desc, 15, HEX.tenue));
      const precio = this.precioComida(c);
      this.add2(boton(this, x + 660, y + 20, 160, 44, `Comprar (${precio})`, () => { this.comida = c; this.paginas.despensa = 0; this.mostrar(); }, { size: 15 }).setActivo(e.oro >= precio));
    });
  }

  // ===== Jornada =====
  jugar(simular) {
    const e = this.e;
    const { g, local } = this.rivalDeJornada();
    e.enJuego = true;
    guardar(e);
    const banquillo = e.plantel.filter((id) => !e.titulares.includes(id) && !ausente(e, id)).slice(0, 3);
    this.scene.start('TurnBattle', {
      modo: 'historia', simular, blason: e.blason, nombre: e.nombre, titulares: [...e.titulares], formacion: e.formacion,
      banquillo, rival: g, ...prepararPartido(e, local),
      arena: { fase: local ? e.aldea.fase : 3, casa: local },
    });
  }

  rapido() {
    const e = this.e;
    if (e.finTemporada || e.titulares.length !== 5) return;
    const { g, local } = this.rivalDeJornada();
    const r = resolverBatalla({
      nombre: e.nombre, titulares: e.titulares, formacion: e.formacion,
      ...prepararPartido(e, local),
    }, g);
    e.enJuego = true;
    this.cerrarJornada(r.ganador, r.stats);
    const motivo = { sello: 'sello roto', ko: 'equipo eliminado', tiempo: 'límite de rondas' };
    this.aviso += ' ' + r.rondas + (r.rondas === 1 ? ' ronda' : ' rondas') + ' · ' + motivo[r.motivo] + '.';
    this.mostrar();
  }

  apuntar(i, j, kosI, kosJ, resultado) {
    const t = this.e.tabla;
    const a = t[i], b = t[j];
    a.pj++; b.pj++;
    a.kf += kosI; a.kc += kosJ; b.kf += kosJ; b.kc += kosI;
    // Se puede romper el sello con menos bajas que el rival.
    if (resultado === 'empate') { a.e++; b.e++; a.pts++; b.pts++; }
    else if (resultado === 'L') { a.g++; b.p++; a.pts += 3; }
    else { b.g++; a.p++; b.pts += 3; }
  }

  cerrarJornada(resultado, stats) {
    const e = this.e;
    e.enJuego = false;
    delete e.cortes;
    const { idx, g, local } = this.rivalDeJornada();
    const kl = stats?.L?.kos ?? 0, kr = stats?.R?.kos ?? 0;
    this.apuntar(0, idx, kl, kr, resultado);
    registrarCruce(e,0,idx,resultado,stats);
    const premio = DATA.liga.premios[resultado];
    const ing = ingresosJornada(e.aldea, resultado, local);
    const obras = rendimiento(e.aldea, local);
    ing.oro += obras.oro; ing.habitantes += obras.habitantes;
    const inaugurada = terminarObra(e.aldea);
    const oro = premio + ing.oro;
    e.oro += oro;
    e.aldea.habitantes += ing.habitantes;
    const regreso = avanzarEncargo(e);
    e.regresoReciente = !!regreso;
    e.obraReciente = !!inaugurada;
    experiencia(e, resultado, regreso);
    if (resultado === 'L') contarVinculos(e);
    if (regreso) e.servicios = (e.servicios || 0) + 1;
    const llegado = avanzarBusqueda(e);
    const nuevaFase = comprobarFase(e.aldea);
    const txt = resultado === 'L' ? 'Victoria' : resultado === 'empate' ? 'Empate' : 'Derrota';
    e.ultimos.unshift(`J${e.jornada + 1}: ${txt} contra ${g.nombre} (${kl}-${kr} en KOs) · +${oro} oro`);
    e.ultimos = e.ultimos.slice(0, 8);
    // Los otros siete duelos usan el mismo motor y las formaciones de la liga.
    for (const [a, b] of e.calendario[e.jornada]) {
      if (a === 0 || b === 0) continue;
      const ga = e.gremios[a - 1], gb = e.gremios[b - 1];
      const r = resolverBatalla(ga, gb);
      this.apuntar(a, b, r.stats.L.kos, r.stats.R.kos, r.ganador);
      registrarCruce(e,a,b,r.ganador,r.stats);
    }
    e.jornada++;
    delete e.plan;
    e.entrenado = false;
    if (e.jornada % 3 === 0) e.carruajes.listos = Math.min(MAX_CARRUAJES, e.carruajes.listos + 1);
    const cr = ganarCristales(CRISTALES.jornada[resultado]);
    this.aviso = `${txt} contra ${g.nombre}. +${oro} oro${ing.taquilla ? ` (taquilla ${ing.taquilla})` : ''}, +${ing.habitantes} habitantes y +${cr} cristales.`;
    if (llegado) this.aviso += ' ' + llegado + ' espera en la posada.';
    if (inaugurada) this.aviso += ' Obra terminada · ' + inaugurada + '.';
    if (regreso) this.aviso += ' Encargo completado (+' + regreso.oro + ' oro, +' + regreso.habitantes + ' hab.).';
    if (nuevaFase) this.aviso = `¡Tu aldea ya es ${FASES[e.aldea.fase].nombre === 'Pueblo' ? 'un' : 'una'} ${nuevaFase}! ${this.aviso}`;
    if (e.jornada >= 30) e.finTemporada = true;
    guardar(e);
  }

  // ===== Fin de temporada =====
  entrenar(st) {
    const e = this.e;
    if (!disponible(e,'entreno') || e.entrenado || e.titulares.length !== 5) return;
    const pts = puntosEntreno(e.aldea);
    for (const id of e.titulares) {
      const m = (e.mods[id] = e.mods[id] || {});
      m.extra = { ...m.extra, [st]: (m.extra?.[st] || 0) + pts };
      if (vidaEntreno(e.aldea)) m.extra.vida = (m.extra.vida || 0) + vidaEntreno(e.aldea);
    }
    e.entrenado = true;
  }

  recibirCarruaje() {
    const e = this.e;
    const disponibles = candidatos(e);
    if (e.oferta || !e.carruajes.listos || !disponibles.length) return;
    e.carruajes.listos--;
    const bases = e.plantel.filter((id) => esDeLaObra(DATA.personajes[id])).map((id) => DATA.personajes[id].base);
    e.oferta = [];
    for (let k = 0; k < Math.min(3, disponibles.length); k++) {
      const op = barajar(pool([rarezaCarruaje(e.aldea)], bases));
      // Al agotarse bronces y platas, solo se garantiza una plaza. El resto respeta el sorteo.
      let id = op[0] || barajar(pool(['bronce', 'plata'], bases))[0];
      if (!id && !e.oferta.length) {
        const opciones = barajar(disponibles);
        id = opciones.find(p => DATA.personajes[p].rareza !== 'leyenda') || opciones[0];
      }
      if (id) { e.oferta.push(id); bases.push(DATA.personajes[id].base); }
    }
    return true;
  }

  comprar(c,id) {
    const e = this.e;
    const precio = this.precioComida(c);
    if (e.oro < precio || !disponible(e,'despensa')) return;
    e.oro -= precio;
    const m = (e.mods[id] = e.mods[id] || {});
    m.extra = { ...m.extra, [c.stat]: (m.extra?.[c.stat] || 0) + c.valor };
  }

  renovar() {
    const e = this.e;
    const cl = this.clasificacion();
    const pos = cl.findIndex(f => f.i === 0) + 1;
    const premio = this.premioLiga(pos), premioCr = CRISTALES.finTemporada(pos);
    if (!archivar(e, pos, this.nombreGremio(cl[0].i))) return;
    e.oro += premio;
    ganarCristales(premioCr);
    cerrarAnio(e);
    e.temporada++;
    e.jornada = 0;
    e.tabla = Array.from({ length: 16 }, filaVacia);
    e.calendario = calendario();
    delete e.actas;
    e.finTemporada = false;
    e.ultimos = [];
    this.reforzarRivales();
    return true;
  }

  reforzarRivales() {
    const {tope,fichajes} = DATA.liga.progresion;
    const anio = this.e.temporada - 2;
    for (const [i,g] of this.e.gremios.entries()) {
      // Un fichaje mejora un puesto concreto. No se repiten bases ni se alteran equipos compartidos.
      const nivel = Math.max(...g.titulares.map(id => g.mods[id]?.nivel || 0));
      const base = DATA.liga.gremios[i].nivel;
      const objetivo = DATA.liga.gremios[i].niveles[anio] ?? nivel + (anio % 2);
      const nuevo = Math.max(nivel,Math.min(tope,objetivo));
      const rangos = base >= 3 || anio >= 3 ? ['oro','leyenda'] : base >= 2 || anio >= 2 ? ['plata','oro'] : ['bronce','plata'];
      g.titulares = [...g.titulares];
      for (let k=0;k<fichajes;k++) {
        const usados = [...g.titulares,...(g.banquillo || [])].map(id=>DATA.personajes[id].base);
        const opciones = barajar(pool(rangos,usados));
        const plazas = DATA.formaciones[g.formacion];
        const valor = (id,j) => mediaCon(id) * (DATA.personajes[id].rol === plazas[j].rol ? 1 : 0.9);
        const orden = g.titulares.map((id,j)=>({j,v:valor(id,j)})).sort((a,b)=>a.v-b.v);
        for (const {j,v} of orden) {
          const alta = opciones.find(id=>DATA.personajes[id].rol === plazas[j].rol && valor(id,j)>v);
          if (!alta) continue;
          g.titulares[j] = alta;
          break;
        }
      }
      g.mods = Object.fromEntries(g.titulares.map(id=>[id,{nivel:nuevo}]));
    }
  }

  premioLiga(pos) { return Math.round((17 - pos) * 150 * (pos >= 14 ? 0.5 : 1)); }

  pantallaFinTemporada() {
    const e = this.e;
    const cl = this.clasificacion();
    const pos = cl.findIndex((f) => f.i === 0) + 1;
    const premio = this.premioLiga(pos);
    this.add2(texto(this, 640, 62, pos === 1 ? '¡Campeones de la liga!' : `Fin de la temporada ${e.temporada}`, 48, pos === 1 ? HEX.oro : HEX.tinta, { stroke: '#0b0e1c', strokeThickness: 6 }).setOrigin(0.5));
    const premioCr = CRISTALES.finTemporada(pos);
    this.add2(texto(this, 640, 116, `Puesto ${pos}.º   ·   Premio de liga   ·   ${premio} de oro y ${premioCr} cristales`, 20, HEX.tinta, { stroke: '#0b0e1c', strokeThickness: 4 }).setOrigin(0.5));
    const { prima, valor } = progreso(e);
    this.add2(panel(this, 160, 319, 260, 182));
    this.add2(texto(this, 160, 263, objetivo(e).nombre, 22, HEX.oro).setOrigin(0.5));
    this.add2(texto(this, 160, 313, objetivo(e).unidad + ' · ' + valor, 16).setOrigin(0.5));
    this.add2(texto(this, 160, 366, 'Prima  +' + prima + ' oro', 19, HEX.vida).setOrigin(0.5));
    // Podio con los escudos de los tres primeros
    const colorDe = (i) => (i === 0 ? e.blason?.color || COLOR_PROPIO : this.e.gremios[i - 1].color);
    [[1, 470, 104, 0xc8d0e0], [0, 640, 140, 0xe8bd5e], [2, 810, 80, 0xc08a5a]].forEach(([k, cx, alto, col]) => {
      const f = cl[k];
      const top = 450 - alto;
      const gg = this.add2(this.add.graphics());
      marco(gg, cx - 78, top, 156, alto + 2, 0xcdb892, col);
      this.add2(texto(this, cx, top + 14, `${k + 1}.º`, 26, HEX.tinta).setOrigin(0.5, 0));
      const esc = this.add2(this.add.image(cx, top - 8, escudo(this, this.nombreGremio(f.i), colorDe(f.i), { propio: f.i === 0, simbolo: f.i === 0 ? e.blason?.simbolo : undefined })).setOrigin(0.5, 1).setScale(5));
      if (k === 0) this.animSede.push(this.tweens.add({ targets: esc, y: top - 14, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
      const ganador = this.add2(texto(this, cx, top - 130, this.nombreGremio(f.i), 15, f.i === 0 ? HEX.oro : HEX.tinta, { align: 'center', wordWrap: { width: 160 }, stroke: '#0b0e1c', strokeThickness: 4 }).setOrigin(0.5, 1));
      ganador.setScale(Math.min(1, 154 / ganador.width, 40 / ganador.height));
      this.add2(texto(this, cx, top + 46, `${f.pts} pts`, 15, HEX.tenue).setOrigin(0.5, 0));
    });
    // Del 4.º al 8.º, y tu puesto si quedaste más abajo
    this.add2(panel(this, 1000, 240, 250, 210, COL.panel, COL.borde, 0.92, 0));
    const resto = cl.map((f, k) => [f, k]).slice(3, 8);
    if (pos > 8) resto.push([cl[pos - 1], pos - 1]);
    resto.forEach(([f, k], j) => {
      const y = 256 + j * 30;
      this.add2(this.add.image(1024, y + 10, escudo(this, this.nombreGremio(f.i), colorDe(f.i), { propio: f.i === 0, simbolo: f.i === 0 ? e.blason?.simbolo : undefined })).setScale(1.3));
      const fila = this.add2(texto(this, 1044, y, `${k + 1}. ${this.nombreGremio(f.i)}`, 14, f.i === 0 ? HEX.oro : HEX.tinta));
      if (fila.width > 190) fila.setScale(190 / fila.width);
    });
    this.add2(texto(this, 640, 476, 'Al pasar de año, los rivales buscan fichajes y mejoran sus equipos.', 16, HEX.tenue, { stroke: '#0b0e1c', strokeThickness: 4 }).setOrigin(0.5));
    if (pos === 1) {
      this.animSede.push(this.time.addEvent({ delay: 120, loop: true, callback: () => {
        const c = this.add2(this.add.rectangle(Phaser.Math.Between(60, 1220), -10, 6, 6, Phaser.Utils.Array.GetRandom([0xe8bd5e, 0x9fd0f0, 0xf2e8d0])));
        this.tweens.add({ targets: c, y: Phaser.Math.Between(420, 700), angle: 180, alpha: 0, duration: Phaser.Math.Between(1500, 2600), onComplete: () => c.destroy() });
      } }));
    }
    // Tu equipo en el suelo: si habéis quedado en el podio, lo celebran
    e.titulares.forEach((id, i) => {
      const cx = 640 + (i - (e.titulares.length - 1) / 2) * 150;
      this.add2(this.add.ellipse(cx, 690, 60, 10, 0x000000, 0.35));
      const img = this.add2(escalar(this.add.image(cx, 690, texturaDe(this, id)).setOrigin(0.5, 1), 5));
      if (pos <= 3) this.animSede.push(this.tweens.add({ targets: img, y: 670, duration: 260, yoyo: true, repeat: -1, repeatDelay: 500 + i * 80, delay: i * 110, ease: 'Quad.Out' }));
    });
    this.add2(boton(this, 640, 540, 300, 56, 'Nueva temporada', () => {
      if (!this.renovar()) return;
      guardar(e);
      this.tab = 'sede';
      this.aviso = `Empieza la temporada ${e.temporada}. Has cobrado ${premio + prima} oro y ${premioCr} cristales de premio.`;
      this.mostrar();
    }, { fill: 0x3a3218, size: 22 }));
  }
}
