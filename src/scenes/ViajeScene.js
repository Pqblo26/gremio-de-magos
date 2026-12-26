// Modo Viaje: del sur a Aureole en cuatro eras. Cada parada cuesta años; los humanos envejecen,
// rinden menos y se retiran dejando un recuerdo. Los combates son por turnos (TurnBattle).
import Phaser from 'phaser';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { ganarCristales, CRISTALES } from '../core/cristales.js';
import { premiar, premioViaje } from '../core/progreso.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';
import { preparacionActiva, modsCampamento, cerrarCampamento, demoraCombate } from '../core/campamentoViaje.js';
import { mentorDe, repartirVictoria } from '../core/aprendizViaje.js';
import { iniciarHistoria, resolverDesvio } from '../core/historiasViaje.js';
import { encuentro, decisionPueblo, elegirPueblo, preverEdad } from '../core/puebloViaje.js';
import { mediaCon } from '../core/tarjeta.js';
import { musica, sfx } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { mostrarMundo } from '../interfaz/mundo.js';
import { mostrarSalida, mostrarOfertas, mostrarCamino, mostrarPueblo, mostrarRuinas, mostrarGrupo, mostrarFin } from '../interfaz/viaje.js';
import { mostrarCartas, mostrarHistorias, mostrarCampamento, mostrarPueblos, mostrarAprendices, mostrarRelevos } from '../interfaz/viajeAparte.js';
import {
  CLAVE_VIAJE, CLAVE_RECORD_VIAJE, INTENTOS, ERAS,
  viajeNuevo, nuevoMiembro, ofertasPorRol, generarOpciones, pasarAnos, ofertasGrimorio, precioRecluta,
  avanzar, completarTitulares, entrenar, entrenosLibres, formacionPara, etapaVital, nivelEdad,
} from '../core/viaje.js';

const guardar = (e) => { try { localStorage.setItem(CLAVE_VIAJE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } };
const record = () => { try { return JSON.parse(localStorage.getItem(CLAVE_RECORD_VIAJE)); } catch { return null; } };
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE_VIAJE)); } catch { return null; } };
const APARTE = { historias: mostrarHistorias, campamento: mostrarCampamento, pueblos: mostrarPueblos, aprendices: mostrarAprendices, relevos: mostrarRelevos };

export class ViajeScene extends Phaser.Scene {
  constructor() { super('Viaje'); }

  create(data) {
    data = recogerPendiente('viaje', data);
    musica('viaje');
    entrada(this);
    this.lugar = null;
    this.ultima = null;
    this.e = cargar();
    this.leerCartas = false;
    if (usaCartasRetiradas(this.e)) { localStorage.removeItem(CLAVE_VIAJE); this.e = null; }
    if (this.e && data?.resultado && this.e.fase === 'combate') this.procesarResultado(data.resultado);
    // Se cerró el juego en mitad de un combate
    if (this.e?.fase === 'combate') {
      if (combateAbandonado(this.e)) this.procesarResultado('R');
      else {
        this.e.fase = 'mapa';
        this.e.aviso = 'Combate interrumpido. Podéis repetirlo, pero si se interrumpe otra vez contará como derrota.';
        guardar(this.e);
      }
    }
    // Con el viaje anterior ya terminado, elegir protagonista en la aldea empieza otro (la crónica se ve al acabar).
    if (data?.inicial && !data.resultado && (!this.e || this.e.fase === 'fin')) this.empezar(data.inicial); else this.mostrar();
  }

  empezar(id) { this.e = viajeNuevo(id); this.e.ofertas = ofertasPorRol(this.e, ['bronce', 'plata']); guardar(this.e); this.mostrar(); }

  guardar() { guardar(this.e); }

  /** El paisaje cambia con la era: sur, bosque, tierras de demonios y nieve. */
  ponerEscenario() {
    const e = this.e;
    const lugar = !e ? 'sur' : ['sur', 'bosque', 'paramo', 'nieve'][Math.min(e.era, 3)];
    if (this.lugar !== lugar) { this.lugar = lugar; fondo(this, lugar); }
  }

  mostrar() {
    this.ponerEscenario();
    const e = this.e;
    if (!e) return mostrarSalida(this, record());
    if (e.fase === 'cartas' || (e.fase === 'fin' && this.leerCartas)) return mostrarCartas(this);
    if (e.fase === 'mapa' && e.viajando) return this.pantallaMundo(e.viajando);
    ({
      draft: () => this.pantallaDraft(), mapa: () => this.pantallaMapa(), mundo: () => this.pantallaMundo(), pueblo: () => mostrarPueblo(this),
      ruinas: () => mostrarRuinas(this), reclutar: () => this.pantallaReclutar(), grupo: () => mostrarGrupo(this), fin: () => mostrarFin(this),
    })[e.fase]?.();
  }

  /** Consultas que no cambian la fase: historias, campamento, pueblos, aprendices y relevos. */
  abrir(cual) { APARTE[cual](this); }

  // ===== Compañeros gratis: al empezar y al quedarse sin gente =====
  pantallaDraft() {
    const e = this.e;
    mostrarOfertas(this, `Compañeros, ${e.draft + 1} de 4`, 'Cada vez te ofrecen una vanguardia, una media y una retaguardia. Los elfos y los enanos aguantan más años de camino.', (id) => {
      if (!e.ofertas.includes(id)) return;
      e.grupo.push(nuevoMiembro(id));
      if (e.titulares.length < 5) e.titulares.push(id);
      e.draft++;
      if (e.draft >= 4) { e.fase = 'mapa'; e.opciones = generarOpciones(e); e.aviso = 'Empieza el viaje. Año 0 tras la muerte del héroe.'; } else e.ofertas = ofertasPorRol(e, ['bronce', 'plata']);
      guardar(e); this.mostrar();
    });
  }

  pantallaReclutar() {
    const e = this.e, faltan = 5 - e.grupo.length;
    mostrarOfertas(this, 'Un hueco en el grupo', `Necesitáis ${faltan} ${faltan > 1 ? 'compañeros' : 'compañero'} más para seguir. Esta vez no cuesta oro.`, (id) => {
      if (!e.ofertas.includes(id)) return;
      e.grupo.push(nuevoMiembro(id));
      completarTitulares(e);
      if (e.grupo.length >= 5) e.fase = 'mapa'; else e.ofertas = ofertasPorRol(e, ERAS[Math.min(e.era, ERAS.length - 1)].rarezas.concat('plata'));
      guardar(e); this.mostrar();
    });
  }

  // ===== El camino: elegir la siguiente parada =====
  pantallaMapa() {
    const e = this.e;
    if (e.grupo.length < 5) { e.fase = 'reclutar'; e.ofertas = ofertasPorRol(e, ERAS[e.era].rarezas.concat('plata')); guardar(e); return this.mostrar(); }
    if (e.aprendiz && !mentorDe(e, e.aprendiz)) { delete e.aprendiz; guardar(e); }
    if (iniciarHistoria(e)) guardar(e);
    mostrarCamino(this);
  }

  // ===== Mapa vivo del mundo (interfaz/mundo.js) =====
  pantallaMundo(viaje = null) {
    const e = this.e;
    this.lugar = 'mundo';
    mostrarMundo(this, e, viaje, {
      alLlegar: () => { if (e.viajando !== viaje) return; e.viajando = null; guardar(e); this.mostrar(); },
      alVolver: () => { e.fase = 'mapa'; this.mostrar(); },
    });
  }

  vistaPrevia(o) {
    const e = this.e;
    if (o.tipo === 'pueblo') {
      const visita = decisionPueblo(e) ? 'Encuentro resuelto' : encuentro(e).titulo;
      const previsiones = preverEdad(e, o.anos);
      const bajas = previsiones.filter(r => r.retiro).length;
      const declive = previsiones.filter(r => !r.retiro && r.texto).length;
      const riesgo = bajas || declive ? `\nAl llegar · Retiros: ${bajas} · Declive: ${declive}` : '';
      return `${visita} · ${e.oro} de oro${riesgo}`;
    }
    const viejos = e.grupo.filter((m) => {
      const v = etapaVital({ ...m, edad: m.edad + o.anos });
      return v.color === '#ee6b6b' || nivelEdad({ ...m, edad: m.edad + o.anos }) < nivelEdad(m);
    }).map((m) => DATA.personajes[m.id].nombre);
    const aviso = viejos.length && o.anos ? `\nOjo: ${viejos.join(', ')} ${viejos.length > 1 ? 'lo notarán' : 'lo notará'}.` : '';
    if (o.tipo === 'entrenar') return entrenosLibres(e) ? `Todo el grupo: +1 nivel (máx. 6). Quedan ${entrenosLibres(e)} en esta era.${aviso}` : 'Ya habéis entrenado todo lo posible en esta era.';
    if (o.tipo === 'festival') return `+1 intento y +40 de oro.${aviso}`;
    if (o.tipo === 'ruinas') return `Eliges una de tres mejoras.${aviso}`;
    return aviso.trim();
  }

  mediaGrupo() {
    const mods = modsCampamento(this.e);
    const ms = this.e.titulares.map((id) => mediaCon(id, mods[id].nivel, mods[id].extra));
    return Math.round(ms.reduce((a, b) => a + b, 0) / Math.max(1, ms.length));
  }

  // ===== Ordenar el grupo =====
  alternarTitular(id) {
    const e = this.e;
    if (e.titulares.includes(id)) e.titulares = e.titulares.filter((x) => x !== id);
    else if (e.titulares.length < 5) e.titulares.push(id);
    guardar(e); this.mostrar();
  }

  cerrarGrupo() {
    const e = this.e;
    completarTitulares(e);
    if (!mentorDe(e, e.aprendiz)) delete e.aprendiz;
    e.fase = 'mapa'; guardar(e); this.mostrar();
  }

  // ===== Acciones de cada parada =====
  elegirOpcion(o) {
    const e = this.e;
    if (o.tipo === 'entrenar' && !entrenosLibres(e)) return;
    e.aviso = null;
    e.paradaActual = o;
    if (o.rival) return this.combatir(o);
    const frases = pasarAnos(e, o.anos);
    if (o.tipo === 'entrenar') {
      entrenar(e);
      frases.push('Todo el grupo sube un nivel.');
      e.aviso = frases.join(' ');
      avanzar(e);
    } else if (o.tipo === 'festival') {
      e.intentos = Math.min(INTENTOS, e.intentos + 1);
      e.oro += 40;
      frases.push('Recuperáis un intento y ganáis 40 de oro.');
      e.aviso = frases.join(' ');
      avanzar(e);
    } else if (o.tipo === 'pueblo') {
      e.aviso = frases.join(' ');
      e.ofertas = this.ofertasPueblo();
      e.fase = 'pueblo';
    } else if (o.tipo === 'ruinas') {
      e.aviso = frases.join(' ');
      e.grimorio = ofertasGrimorio(e);
      e.fase = 'ruinas';
    }
    completarTitulares(e);
    guardar(e);
    this.mostrar();
  }

  ofertasPueblo() {
    const e = this.e;
    const r = ERAS[e.era].rarezas;
    return ofertasPorRol(e, r.includes('oro') ? r : r.concat(r.includes('plata') ? 'oro' : 'plata'));
  }

  reclutar(id) {
    const e = this.e, coste = precioRecluta(id);
    if (!e.ofertas.includes(id) || e.oro < coste) return;
    e.oro -= coste;
    e.grupo.push(nuevoMiembro(id));
    e.ofertas = e.ofertas.map((x) => (x === id ? null : x));
    completarTitulares(e);
    guardar(e); this.mostrar();
  }

  confirmarPueblo(i, id) { if (elegirPueblo(this.e, i, id)) { guardar(this.e); this.mostrar(); } }

  aprenderPagina(g) {
    const e = this.e, m = e.grupo.find((x) => x.id === g.id);
    m.extra[g.k] = (m.extra[g.k] || 0) + g.n;
    e.aviso = `${DATA.personajes[g.id].nombre}: ${g.t} para siempre.`;
    sfx('magia');
    this.seguir();
  }

  seguir() { avanzar(this.e); guardar(this.e); this.mostrar(); }

  // ===== Combate =====
  combatir(o, simular = false) {
    const e = this.e;
    completarTitulares(e);
    e.fase = 'combate';
    guardar(e);
    this.scene.start('TurnBattle', {
      modo: 'viaje', simular, nombre: 'Tu grupo', titulares: [...e.titulares], formacion: formacionPara(e.titulares),
      mods: modsCampamento(e), rival: o.rival, musica: ['jefe', 'secreto'].includes(o.tipo) ? 'jefe' : 'combate', arena: { era: Math.min(e.era, 3) },
    });
  }

  procesarResultado(res) {
    const e = this.e;
    delete e.cortes;
    const o = e.paradaActual || { tipo: 'combate', anos: 1 };
    const juntos = [...e.titulares];
    const demora = demoraCombate(preparacionActiva(e));
    const frases = cerrarCampamento(e, res);
    if (o.tipo === 'secreto') {
      frases.push(...resolverDesvio(e, res, demora));
    } else if (res === 'L') {
      const jefe = o.tipo === 'jefe';
      const oro = Math.round((60 + 30 * e.era) * (o.tipo === 'atajo' ? 1.5 : 1) * (jefe ? 2.5 : 1));
      e.oro += oro;
      e.victorias++;
      const cr = ganarCristales(jefe ? CRISTALES.jefeViaje : CRISTALES.etapaViaje);
      e.cristales = (e.cristales || 0) + cr;
      frases.push(jefe ? `¡Habéis vencido a ${ERAS[e.era].jefe.nombre}! +${oro} de oro y +${cr} cristales.` : `Victoria. +${oro} de oro y +${cr} cristales.`);
      frases.push(...repartirVictoria(e, jefe ? 3 : o.tipo === 'atajo' ? 2 : 1));
      frases.push(...pasarAnos(e, o.anos));
      avanzar(e, jefe);
      const gremio = premiar(premioViaje(jefe, e.fase === 'fin' && e.ganado, juntos));
      if (gremio.length) frases.push(`Para tu gremio: ${gremio.join(', ')}.`);
      if (e.fase === 'fin' && e.ganado) { e.cristales += ganarCristales(CRISTALES.viajeCompleto); frases.push(`Por llegar a Aureole: +${CRISTALES.viajeCompleto} cristales.`); }
    } else {
      e.intentos--;
      frases.push(res === 'empate' ? 'Empate: os retiráis a curaros.' : 'Derrota: os retiráis a curaros.');
      frases.push(...pasarAnos(e, o.anos + demora));
      if (e.intentos <= 0) { e.fase = 'fin'; e.ganado = false; } else { e.fase = 'mapa'; e.opciones = generarOpciones(e); }
    }
    completarTitulares(e);
    e.aviso = frases.join(' ');
    if (e.fase === 'fin' && e.ganado) {
      const rec = record();
      if (!rec || e.anos < rec.anos) localStorage.setItem(CLAVE_RECORD_VIAJE, JSON.stringify({ anos: e.anos, recuerdos: e.recuerdos.length }));
    }
    guardar(e);
  }

  otroViaje() { localStorage.removeItem(CLAVE_VIAJE); this.e = null; this.mostrar(); }
}
