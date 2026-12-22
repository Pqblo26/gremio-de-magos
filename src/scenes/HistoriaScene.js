import { disponible } from '../core/descubrimiento.js';
// Modo Historia, parte 1: tu gremio, la plantilla, el carruaje de viajeros, la despensa,
// el entrenamiento de cada jornada y la Liga de la Asociación (16 gremios, 30 jornadas).
// Parte 2: la aldea, que crece de ruinas a capital y da bonos (src/core/aldea.js).
import Phaser from 'phaser';
import { SOBRA } from '../core/pantalla.js';
import { DATA, esDeLaObra, usaCartasRetiradas } from '../core/data.js';
import { texto, boton, COL, HEX, panel, marco, separador, zona } from '../core/ui.js';
import { tarjeta, mediaCon } from '../core/tarjeta.js';
import {
  FASES, aldeaNueva, asegurarAldea, nivel, comprobarFase, ingresosJornada, puntosEntreno, vidaEntreno, descuentoComida, probCarruaje } from '../core/aldea.js';
import { fondo, entrada } from '../core/fondos.js';
import { icono } from '../core/iconos.js';
import { musica, sfx } from '../core/sonido.js';
import { cristales, ganarCristales, gastarCristales, CRISTALES } from '../core/cristales.js';
import { GACHA, bannersActivos, tirar } from '../core/gacha.js';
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
import { prepararPartido } from '../core/planes.js';
import { resolverBatalla } from '../battle/TurnBattle.js';
import { quitar } from '../interfaz/capa.js';
import { mostrarPlaza } from '../interfaz/aldea.js';
import { mostrarModo } from '../interfaz/modo.js';
import { mostrarFundar } from '../interfaz/fundar.js';
import { mostrarEquipo } from '../interfaz/equipo.js';
import { mostrarProgreso } from '../interfaz/progreso.js';
import { mostrarBanners } from '../interfaz/banners.js';
import { GRUPOS, avisosMenu } from '../interfaz/marco.js';
import { mostrarSede } from '../interfaz/sede.js';
import { mostrarLiga } from '../interfaz/liga.js';
import { mostrarEdificios } from '../interfaz/edificios.js';
import { mostrarMercado } from '../interfaz/mercado.js';
import { mostrarColeccion } from '../interfaz/coleccion.js';
import { mostrarFinTemporada } from '../interfaz/finTemporada.js';
import { mostrarPosada, PRECIO_DESPIDO } from '../interfaz/posada.js';
import { mostrarGuia, consejoCapa } from '../interfaz/guia.js';
import { modDe } from '../core/progreso.js';

const CLAVE = 'gremio_historia';
const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
const HORAS_CARRUAJE = 6;
const MAX_CARRUAJES = 2;
const NOMBRES = ['Gremio de la Aldea', 'Gremio del Alba', 'Gremio de la Flor Azul', 'Gremio del Viejo Puente', 'Gremio de Mil Años', 'Gremio del Campo de Flores'];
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
    // «Nuevo gremio» no borra la partida anterior hasta que se funda el nuevo.
    this.e = data?.nuevo ? null : cargar();
    if (this.e) asegurarAldea(this.e);
    entrada(this);
    this.escenario = this.add.container(0, 0);
    this.lugar = null;
    this.capa = this.add.container(0, 0);
    this.tab = data?.tab || 'plaza';
    this.modo = null;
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
    const lugar = this.e.finTemporada ? 'liga' : LUGAR[this.tab] || 'sede';
    if (this.lugar === lugar && this.escenario.list.length) return;
    this.lugar = lugar;
    this.escenario.removeAll(true);
    this.escenario.add(fondo(this, lugar));
  }

  mostrar({ quieta = false } = {}) {
    musica(this.e && ['aldea', 'banners'].includes(this.tab) ? this.tab : 'gremio');
    (this.animSede || []).forEach((t) => t.remove());
    this.animSede = [];
    this.capa.removeAll(true);
    if (this.e && !this.e.finTemporada) {
      if (this.tab === 'modo' ? !this.modo : !disponible(this.e, this.tab)) this.tab = 'plaza';
      this.actualizarCarruajes();
      // Plaza, entrada a los modos y equipo son pantallas HTML con su propio fondo vivo.
      const html = { plaza: () => mostrarPlaza(this), modo: () => mostrarModo(this, this.modo), alineacion: () => mostrarEquipo(this, guardar), progreso: () => mostrarProgreso(this, guardar), banners: () => mostrarBanners(this), guia: () => mostrarGuia(this),
        sede: () => mostrarSede(this, guardar), liga: () => mostrarLiga(this), carruaje: () => mostrarPosada(this),
        aldea: () => mostrarEdificios(this, guardar, { quieta }), despensa: () => mostrarMercado(this, guardar), coleccion: () => mostrarColeccion(this) }[this.tab];
      if (html) { this.lugar = null; this.escenario.removeAll(true); html(); return consejoCapa(this, this.tab); }
    }
    if (!this.e) return this.pantallaNueva();
    if (this.e.finTemporada) { this.lugar = null; this.escenario.removeAll(true); return mostrarFinTemporada(this, guardar); }
    quitar();
    this.ponerEscenario();
    this.barraSuperior();
    this.menuLateral();
    ({  encargos: () => mostrarTablon(this, guardar), estrategia: () => mostrarEstrategia(this, guardar), temporada: () => mostrarTemporada(this, guardar), escuela: () => mostrarEscuela(this, guardar), blason: () => mostrarBlason(this, guardar), copa: () => mostrarCopa(this, guardar), agenda: () => mostrarAgenda(this), ordenes: () => mostrarOrdenes(this, guardar), lideres: () => mostrarLideres(this), equipos: () => mostrarEquipos(this, guardar), vinculos: () => mostrarVinculos(this, guardar), busqueda: () => mostrarBusqueda(this, guardar), calendario: () => mostrarCalendario(this), obras: () => mostrarObras(this, guardar) })[this.tab]();
    const k = consejo(this, this.tab, this.e.inicial);
    if (k) this.add2(k);
  }

  // ===== Partida nueva =====
  pantallaNueva() { this.lugar = null; this.escenario.removeAll(true); mostrarFundar(this, INICIALES, NOMBRES); }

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
    this.tab = 'plaza';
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

  mediaDe(id) { const m = modDe(this.e, id); return mediaCon(id, m?.nivel, m?.extra); }
  mediaEquipo(ids, mods) { return ids.reduce((s, id) => s + mediaCon(id, mods[id]?.nivel, mods[id]?.extra), 0) / Math.max(1, ids.length); }

  // ===== Marco =====
  barraSuperior() {
    const e = this.e;
    // Barra de cuero con filo de oro y huecos para los recursos
    const g = this.add2(this.add.graphics());
    const { x: X, y: Y, w: W } = SOBRA;
    g.fillStyle(0x2a2042, 1).fillRect(X, Y, W, 70 - Y).fillStyle(COL.cuero, 1).fillRect(X, Y, W, 62 - Y);
    g.fillStyle(0x3a2d63, 1).fillRect(X, 0, W, 2).fillStyle(0x3a2d63, 1).fillRect(X, 56, W, 6);
    g.fillStyle(0xffc93c, 1).fillRect(X, 64, W, 2).fillStyle(0xffc93c, 1).fillRect(X, 66, W, 2);
    g.fillStyle(0x2a2042, 0.3).fillRect(X, 70, W, 4);
    zona(g, X, Y, W, 70 - Y, COL.cuero);
    const hueco = (hx, w) => {
      g.fillStyle(0x2a2042, 1).fillRect(hx, 14, w, 38).fillStyle(0xe6cf9c, 1).fillRect(hx + 2, 16, w - 4, 34).fillStyle(0x2a2042, 1).fillRect(hx + 4, 18, w - 8, 30);
      zona(g, hx, 14, w, 38, 0x2a2042);
    };
    const mensaje = this.aviso && this.tab !== 'sede';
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
    this.add2(boton(this, 1186, 33, 160, 40, 'A la aldea', () => this.navegar('plaza'), { size: 16 }));
  }

  /** Entrada a otro modo: 1 Viaje, 2 Examen, 3 Torre, 4 Semanal, 5 Arena online. */
  abrirModo(i) { this.modo = i; this.modoSel = null; this.navegar('modo'); }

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
    this.add2(panel(this, 8, 78, 224, 634, COL.cueroOscuro, 0xe6cf9c, 1, 0));
    const acceso = (id, nombre, y, activo, principal) => {
      const b = boton(this,120,y,principal ? 204 : 188,principal ? 46 : 38,nombre,
        () => this.navegar(id), {size:principal ? 18 : 15, fill:activo ? COL.esmalte : principal ? COL.cuero : 0x4a2f20,
          icono:principal ? icono(this,id) : undefined});
      if (activo) b.setBorde(COL.oro);
      this.add2(b);
    };
    const abiertos = GRUPOS.filter(([,tabs]) => disponible(e,Object.keys(tabs)[0]));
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
    const avisos = avisosMenu(e);
    avisos.forEach((v,i) => this.add2(texto(this,120,694-(avisos.length-1-i)*20,v,14,HEX.vida).setOrigin(0.5)));
  }

  rivalDeJornada() {
    const e = this.e;
    const j = e.calendario[e.jornada];
    const par = j.find(([a, b]) => a === 0 || b === 0);
    const otro = par[0] === 0 ? par[1] : par[0];
    return { idx: otro, g: e.gremios[otro - 1], local: par[0] === 0 };
  }

  // ===== Liga =====
  clasificacion() {
    return this.e.tabla.map((f, i) => ({ ...f, i })).sort((a, b) => b.pts - a.pts || (b.kf - b.kc) - (a.kf - a.kc) || b.kf - a.kf);
  }

  nombreGremio(i) { return i === 0 ? this.e.nombre : this.e.gremios[i - 1].nombre; }


  // Solo se limita el número de tarjetas visibles. No hay tope de fichajes.
  precioComida(c) { return Math.round(c.precio * descuentoComida(this.e.aldea)); }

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

  abrirCarruaje() {
    if (!this.recibirCarruaje()) return;
    guardar(this.e); sfx('construir');
    this.animCarruaje = true; this.mostrar();
  }

  aceptarViajero(id) {
    const e = this.e;
    if (!e.oferta?.includes(id) || e.plantel.includes(id)) return;
    e.plantel.push(id); this.quitarViajero(id);
    altas(e);
    this.aviso = `${DATA.personajes[id].nombre} se une al gremio.`;
    revisarBusqueda(e);
    guardar(e); mostrarPosada(this, { quieta: true });
  }

  despedirViajero(id) {
    const e = this.e;
    if (!e.oferta?.includes(id)) return;
    e.oro += PRECIO_DESPIDO[DATA.personajes[id].rareza]; this.quitarViajero(id);
    this.aviso = null;
    guardar(e); mostrarPosada(this, { quieta: true });
  }

  quitarViajero(id) {
    const e = this.e;
    e.oferta = e.oferta.filter((q) => q !== id);
    if (!e.oferta.length) e.oferta = null;
  }

  // ===== Banners (gacha) =====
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

  // ===== Colección =====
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

}
