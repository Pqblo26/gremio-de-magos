import { disponible } from '../core/descubrimiento.js';
// Modo Historia, parte 1: tu gremio, la plantilla, el carruaje de viajeros, la despensa,
// el entrenamiento de cada jornada y la Liga de la Asociación (16 gremios, 30 jornadas).
// Parte 2: la aldea, que crece de ruinas a capital y da bonos (src/core/aldea.js).
import Phaser from 'phaser';
import { SOBRA } from '../core/pantalla.js';
import { DATA, esDeLaObra, usaCartasRetiradas } from '../core/data.js';
import { texto, boton, COL, HEX, panel, marco, barraMarco, cinta, separador, zona } from '../core/ui.js';
import { tarjeta, mediaCon, RAREZA } from '../core/tarjeta.js';
import {
  EDIFICIOS, FASES, aldeaNueva, asegurarAldea, nivel, nivelMaximo, costeMejora, puedeMejorar, comprobarFase, faltaParaFase,
  ingresosJornada, puntosEntreno, vidaEntreno, descuentoComida, probCarruaje, efecto, sumaNiveles } from '../core/aldea.js';
import { pintarAldea } from '../core/dibujoAldea.js';
import { fondo, entrada } from '../core/fondos.js';
import { icono } from '../core/iconos.js';
import { musica, sfx } from '../core/sonido.js';
import { cristales, ganarCristales, gastarCristales, CRISTALES } from '../core/cristales.js';
import { GACHA, bannersActivos, tirar } from '../core/gacha.js';
import { texturaDe, escalar, busto } from '../core/sprites.js';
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

  mostrar() {
    musica(this.e && ['aldea', 'banners'].includes(this.tab) ? this.tab : 'gremio');
    (this.animSede || []).forEach((t) => t.remove());
    this.animSede = [];
    this.capa.removeAll(true);
    if (this.e && !this.e.finTemporada) {
      if (this.tab === 'modo' ? !this.modo : !disponible(this.e, this.tab)) this.tab = 'plaza';
      this.actualizarCarruajes();
      // Plaza, entrada a los modos y equipo son pantallas HTML con su propio fondo vivo.
      const html = { plaza: () => mostrarPlaza(this), modo: () => mostrarModo(this, this.modo), alineacion: () => mostrarEquipo(this, guardar), progreso: () => mostrarProgreso(this, guardar), banners: () => mostrarBanners(this), guia: () => mostrarGuia(this),
        sede: () => mostrarSede(this, guardar), liga: () => mostrarLiga(this), carruaje: () => mostrarPosada(this) }[this.tab];
      if (html) { this.lugar = null; this.escenario.removeAll(true); html(); return consejoCapa(this, this.tab); }
    }
    if (!this.e) return this.pantallaNueva();
    quitar();
    this.ponerEscenario();
    if (this.e.finTemporada) return this.pantallaFinTemporada();
    this.barraSuperior();
    this.menuLateral();
    ({ aldea: () => this.pAldea(), coleccion: () => this.pColeccion(), despensa: () => this.pDespensa(), encargos: () => mostrarTablon(this, guardar), estrategia: () => mostrarEstrategia(this, guardar), temporada: () => mostrarTemporada(this, guardar), escuela: () => mostrarEscuela(this, guardar), blason: () => mostrarBlason(this, guardar), copa: () => mostrarCopa(this, guardar), agenda: () => mostrarAgenda(this), ordenes: () => mostrarOrdenes(this, guardar), lideres: () => mostrarLideres(this), equipos: () => mostrarEquipos(this, guardar), vinculos: () => mostrarVinculos(this, guardar), busqueda: () => mostrarBusqueda(this, guardar), calendario: () => mostrarCalendario(this), obras: () => mostrarObras(this, guardar) })[this.tab]();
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

  pAldea() {
    const e = this.e, a = e.aldea;
    const x = 250;
    const fase = FASES[a.fase];
    this.add2(texto(this, x, 84, fase.nombre, 30, HEX.oro));
    this.add2(texto(this, x + 200, 94, `${a.habitantes.toLocaleString('es-ES')} habitantes · ${sumaNiveles(a)} niveles de edificios · máximo nivel ${nivelMaximo(a)} por edificio`, 16, HEX.tenue));
    // La aldea pintada, con su marco; un clic la abre a pantalla completa
    this.add2(panel(this, x - 8, 122, 616, 344, COL.cueroOscuro, 0xffc93c, 1, 0));
    this.add2(pintarAldea(this, a, { x: x - 20, y: 130 }));
    const mg = this.add.graphics();
    // Tapa lo que sobresale del cuadro por los lados y vuelve a dibujar el marco
    mg.fillStyle(0x2a2042, 1).fillRect(x - 22, 128, 22, 332).fillRect(x + 600, 128, 22, 332);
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
      barraMarco(gb, x + 316, py + 32, 268, 12, f2, 0xffc93c);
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

  /** Marco de cuadro del estilo «cielo»: borde oscuro grueso y filo claro, con el centro hueco. */
  marcoCuadro(x, y, w, h) {
    const g = this.add.graphics();
    const lado = (m, t, c) => g.fillStyle(c, 1).fillRect(x + m, y + m, w - 2 * m, t).fillRect(x + m, y + h - m - t, w - 2 * m, t).fillRect(x + m, y + m, t, h - 2 * m).fillRect(x + w - m - t, y + m, t, h - 2 * m);
    lado(0, 4, 0x2a2042); lado(4, 4, 0xfff6e0); lado(8, 2, 0x2a2042);
    return g;
  }

  /** La aldea a pantalla completa. */
  verAldea() {
    sfx('ok');
    const c = this.add.container(0, 0).setDepth(950);
    c.add(this.add.rectangle(640, 360, 4000, 3120, 0x2a2042, 1).setInteractive());
    c.add(pintarAldea(this, this.e.aldea, { x: 0, y: 0, escala: 2 }));
    const g = this.add.graphics();
    g.fillStyle(0x2a2042, 1).fillRect(SOBRA.x, 656, SOBRA.w, 1300).fillStyle(0xffc93c, 1).fillRect(SOBRA.x, 656, SOBRA.w, 2).fillStyle(0x3a2d63, 1).fillRect(SOBRA.x, 660, SOBRA.w, 1300);
    zona(g, SOBRA.x, 656, SOBRA.w, 1300, 0x3a2d63);
    c.add(g);
    c.add(texto(this, 30, 688, `${this.e.nombre} · ${FASES[this.e.aldea.fase].nombre} · ${this.e.aldea.habitantes.toLocaleString('es-ES')} habitantes`, 22, HEX.oro).setOrigin(0, 0.5));
    c.add(boton(this, 1160, 688, 180, 42, 'Volver', () => c.destroy(), { size: 17 }));
  }

  // ===== Liga =====
  clasificacion() {
    return this.e.tabla.map((f, i) => ({ ...f, i })).sort((a, b) => b.pts - a.pts || (b.kf - b.kc) - (a.kf - a.kc) || b.kf - a.kf);
  }

  nombreGremio(i) { return i === 0 ? this.e.nombre : this.e.gremios[i - 1].nombre; }


  // Solo se limita el número de tarjetas visibles. No hay tope de fichajes.
  precioComida(c) { return Math.round(c.precio * descuentoComida(this.e.aldea)); }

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
      const b = boton(this, x + 80 + i * 170, 148, 160, 36, t, () => { this.filtroCol = id; this.mostrar(); }, { size: 14, fill: id === filtro ? COL.elegido : COL.panel2 });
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
      g.fillStyle(si ? (c.origen === 'obra' ? rar.col : 0xff8ad8) : 0x8f84ad, 1).fillRect(cx - tw / 2 + 2, cy - th / 2 + 2, tw - 4, th - 4);
      g.fillStyle(si ? COL.panel2 : 0xcfc6e0, 1).fillRect(cx - tw / 2 + 4, cy - th / 2 + 4, tw - 8, th - 8);
      zona(g, cx - tw / 2, cy - th / 2, tw, th, si ? COL.panel2 : 0xcfc6e0);
      this.add2(g);
      const img = busto(this, cx, cy - 10, id, tw - 8, th - 28, 0.62);
      if (!si) img.setTint(0x7d719e).setTintMode(Phaser.TintModes.FILL).setAlpha(0.75);
      this.add2(img);
      const rot = this.add2(texto(this, cx, cy + 27, c.nombre, 11, si ? HEX.tinta : HEX.tenue).setOrigin(0.5));
      if (rot.width > tw - 10) rot.setScale((tw - 10) / rot.width);
      if (c.origen !== 'obra') this.add2(this.add.rectangle(cx + tw / 2 - 10, cy - th / 2 + 10, 8, 8, 0xff8ad8));
      const clic = this.add.rectangle(cx, cy, tw, th, 0x000000, 0.001).setInteractive({ useHandCursor: true });
      clic.on('pointerdown', () => { sfx('ok'); abrirFicha(this, id, { mods: modDe(e, id), tiene: si }); });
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
          escala: 3, nivel: e.mods[id]?.nivel, extra: modDe(e, id).extra,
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
    this.add2(texto(this, 640, 62, pos === 1 ? '¡Campeones de la liga!' : `Fin de la temporada ${e.temporada}`, 48, pos === 1 ? HEX.oro : HEX.tinta, { stroke: '#2a2042', strokeThickness: 6 }).setOrigin(0.5));
    const premioCr = CRISTALES.finTemporada(pos);
    this.add2(texto(this, 640, 116, `Puesto ${pos}.º   ·   Premio de liga   ·   ${premio} de oro y ${premioCr} cristales`, 20, HEX.tinta, { stroke: '#2a2042', strokeThickness: 4 }).setOrigin(0.5));
    const { prima, valor } = progreso(e);
    this.add2(panel(this, 160, 319, 260, 182));
    this.add2(texto(this, 160, 263, objetivo(e).nombre, 22, HEX.oro).setOrigin(0.5));
    this.add2(texto(this, 160, 313, objetivo(e).unidad + ' · ' + valor, 16).setOrigin(0.5));
    this.add2(texto(this, 160, 366, 'Prima  +' + prima + ' oro', 19, HEX.vida).setOrigin(0.5));
    // Podio con los escudos de los tres primeros
    const colorDe = (i) => (i === 0 ? e.blason?.color || COLOR_PROPIO : this.e.gremios[i - 1].color);
    [[1, 470, 104, 0xc8d0e0], [0, 640, 140, 0xffc93c], [2, 810, 80, 0xc08a5a]].forEach(([k, cx, alto, col]) => {
      const f = cl[k];
      const top = 450 - alto;
      const gg = this.add2(this.add.graphics());
      marco(gg, cx - 78, top, 156, alto + 2, 0xcdb892, col);
      this.add2(texto(this, cx, top + 14, `${k + 1}.º`, 26, HEX.tinta).setOrigin(0.5, 0));
      const esc = this.add2(this.add.image(cx, top - 8, escudo(this, this.nombreGremio(f.i), colorDe(f.i), { propio: f.i === 0, simbolo: f.i === 0 ? e.blason?.simbolo : undefined })).setOrigin(0.5, 1).setScale(5));
      if (k === 0) this.animSede.push(this.tweens.add({ targets: esc, y: top - 14, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }));
      const ganador = this.add2(texto(this, cx, top - 130, this.nombreGremio(f.i), 15, f.i === 0 ? HEX.oro : HEX.tinta, { align: 'center', wordWrap: { width: 160 }, stroke: '#2a2042', strokeThickness: 4 }).setOrigin(0.5, 1));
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
    this.add2(texto(this, 640, 476, 'Al pasar de año, los rivales buscan fichajes y mejoran sus equipos.', 16, HEX.tenue, { stroke: '#2a2042', strokeThickness: 4 }).setOrigin(0.5));
    if (pos === 1) {
      this.animSede.push(this.time.addEvent({ delay: 120, loop: true, callback: () => {
        const c = this.add2(this.add.rectangle(Phaser.Math.Between(60, 1220), -10, 6, 6, Phaser.Utils.Array.GetRandom([0xffc93c, 0x9fd0f0, 0xf2e8d0])));
        this.tweens.add({ targets: c, y: Phaser.Math.Between(420, 700), angle: 180, alpha: 0, duration: Phaser.Math.Between(1500, 2600), onComplete: () => c.destroy() });
      } }));
    }
    // Tu equipo en el suelo: si habéis quedado en el podio, lo celebran
    e.titulares.forEach((id, i) => {
      const cx = 640 + (i - (e.titulares.length - 1) / 2) * 150;
      this.add2(this.add.ellipse(cx, 690, 60, 10, 0x000000, 0.35));
      const img = this.add2(escalar(this.add.image(cx, 690, texturaDe(this, id)).setOrigin(0.5, 1), 8));
      if (pos <= 3) this.animSede.push(this.tweens.add({ targets: img, y: 670, duration: 260, yoyo: true, repeat: -1, repeatDelay: 500 + i * 80, delay: i * 110, ease: 'Quad.Out' }));
    });
    this.add2(boton(this, 640, 540, 300, 56, 'Nueva temporada', () => {
      if (!this.renovar()) return;
      guardar(e);
      this.tab = 'plaza';
      this.aviso = `Empieza la temporada ${e.temporada}. Has cobrado ${premio + prima} oro y ${premioCr} cristales de premio.`;
      this.mostrar();
    }, { fill: 0x3a3218, size: 22 }));
  }
}
