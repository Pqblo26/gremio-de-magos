// Modo Viaje: del sur a Aureole en cuatro eras. Cada parada cuesta años; los humanos envejecen,
// rinden menos y se retiran dejando un recuerdo. Los combates son por turnos (TurnBattle).
import Phaser from 'phaser';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { ganarCristales, CRISTALES } from '../core/cristales.js';
import { icono } from '../core/iconos.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';
import { consejo } from '../core/consejos.js';
import { preparacionActiva, modsCampamento, cerrarCampamento, demoraCombate } from '../core/campamentoViaje.js';
import { mostrarCampamento } from '../core/vistaCampamentoViaje.js';
import { mentorDe, repartirVictoria } from '../core/aprendizViaje.js';
import { mostrarAprendices } from '../core/vistaAprendizViaje.js';
import { iniciarHistoria, desvio, resolverDesvio, epilogo } from '../core/historiasViaje.js';
import { mostrarHistorias } from '../core/vistaHistoriasViaje.js';
import { mostrarRelevos } from '../core/relevosViaje.js';
import { avisoMejora, relevo, encuentro, decisionPueblo, impedimento, efectoPueblo, elegirPueblo, preverEdad, resumenMejora } from '../core/puebloViaje.js';
import { mostrarPueblos } from '../core/guiaPueblosViaje.js';
import { mostrarCartas } from '../core/correo.js';
import { texto, boton, COL, HEX, panel, marco, mezcla, FILA } from '../core/ui.js';
import { hornacina, tarjeta, vitrina, mediaCon, resumenHabilidades, ROL } from '../core/tarjeta.js';
import { abrirFicha } from '../core/ficha.js';
import { texturaDe, escalar, busto, voltearBusto } from '../core/sprites.js';
import { musica, sfx } from '../core/sonido.js';
import { fondo, entrada, ventana } from '../core/fondos.js';
import { dibujarMapa, posNodo, tramo, medalla } from '../core/mapaViaje.js';
import {
  CLAVE_VIAJE, CLAVE_RECORD_VIAJE, INICIALES, MAX_GRUPO, ETAPAS_POR_ERA, INTENTOS, ERAS, TIPOS,
  viajeNuevo, nuevoMiembro, ofertasPorRol, generarOpciones, pasarAnos, ofertasGrimorio, precioRecluta,
  avanzar, completarTitulares, entrenar, entrenosLibres, VENTAJAS, formacionPara, anosHastaRetiro, etapaVital, nivelEdad, especie, extraRecuerdos,
} from '../core/viaje.js';

const guardar = (e) => { try { localStorage.setItem(CLAVE_VIAJE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } };
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE_VIAJE)); } catch { return null; } };
const ICONO = { combate: 'espadas', atajo: 'rayo', pueblo: 'aldea', ruinas: 'ruinas', entrenar: 'entreno', festival: 'farolillo', jefe: 'calavera' };

export class ViajeScene extends Phaser.Scene {
  constructor() { super('Viaje'); }

  create(data) {
    data = recogerPendiente('viaje', data);
    musica('viaje');
    entrada(this);
    this.escenario = this.add.container(0, 0);
    this.lugar = null;
    this.capa = this.add.container(0, 0);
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
    this.mostrar();
  }

  add2(...objs) { objs.forEach((o) => this.capa.add(o)); return objs[0]; }

  /** El paisaje cambia con la era: sur, bosque, tierras de demonios y nieve. */
  ponerEscenario() {
    const e = this.e;
    const lugar = !e ? 'sur' : ['sur', 'bosque', 'paramo', 'nieve'][Math.min(e.era, 3)];
    if (this.lugar === lugar) return;
    this.lugar = lugar;
    this.escenario.removeAll(true);
    this.escenario.add(fondo(this, lugar, { velo: 0.16 }));
  }

  mostrar() {
    this.ponerEscenario();
    this.capa.removeAll(true);
    const e = this.e;
    if (!e) return this.pantallaInicio();
    if (e.fase === 'cartas' || (e.fase === 'fin' && this.leerCartas)) return mostrarCartas(this, guardar);
    if (e.fase === 'mapa' && e.viajando) return this.pantallaMundo(e.viajando);
    ({
      draft: () => this.pantallaDraft(), mapa: () => this.pantallaMapa(), mundo: () => this.pantallaMundo(), pueblo: () => this.pantallaPueblo(),
      ruinas: () => this.pantallaRuinas(), reclutar: () => this.pantallaReclutar(), grupo: () => this.pantallaGrupo(),
      fin: () => this.pantallaFin(),
    })[e.fase]?.();
    if (e.aviso && e.fase !== 'fin' && e.fase !== 'mundo') {
      this.add2(panel(this, 640, 690, 1200, 46, 0x2a3a2a, COL.vida, 0.95));
      this.add2(texto(this, 640, 690, e.aviso, 15, HEX.vida, { align: 'center', wordWrap: { width: 1170 } }).setOrigin(0.5));
    }
    if (e.fase === 'mapa') { const k = consejo(this, 'viaje', e.grupo[0]?.id, 138); if (k) this.add2(k); }
  }

  cabecera(titulo, sub) {
    this.add2(texto(this, 40, 18, titulo, 34, HEX.oro));
    if (sub) this.add2(texto(this, 40, 66, sub, 16, HEX.tenue, { wordWrap: { width: 1000 } }));
    this.add2(boton(this, 1180, 36, 160, 40, 'Menú', () => this.scene.start('Title'), { size: 16 }));
  }

  // ===== Inicio =====
  pantallaInicio() {
    const rec = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_RECORD_VIAJE)); } catch { return null; } })();
    this.cabecera('Viaje al norte', 'Cuatro eras hasta Aureole. Cada parada cuesta años: los humanos envejecen y acaban retirándose, pero sus recuerdos os harán más fuertes. Elige con quién empiezas.');
    INICIALES.forEach((id, i) => {
      const { nota } = VENTAJAS[id];
      this.add2(vitrina(this, 240 + i * 400, id, {
        cy: 430, nota,
        onClick: () => { this.e = viajeNuevo(id); this.e.ofertas = ofertasPorRol(this.e, ['bronce', 'plata']); guardar(this.e); this.mostrar(); },
        onFicha: () => abrirFicha(this, id, { tiene: true }),
      }));
    });
    this.add2(texto(this, 640, 652, 'Después eliges 4 compañeros para el camino. Haz clic en un personaje para ver su ficha.', 16, HEX.tinta).setOrigin(0.5));
    if (rec) this.add2(texto(this, 640, 684, `Tu mejor viaje: llegaste a Aureole en ${rec.anos} años con ${rec.recuerdos} recuerdos.`, 16, HEX.oro).setOrigin(0.5));
  }

  // ===== Draft inicial y reclutas gratis =====
  pantallaDraft() {
    const e = this.e;
    this.cabecera(`Compañeros de viaje (${e.draft + 1}/4)`, 'Cada vez te ofrecen una vanguardia, una media y una retaguardia. Fíjate en la edad: los jóvenes aguantan más años de camino.');
    this.ofertas(e.ofertas, (id) => {
      e.grupo.push(nuevoMiembro(id));
      if (e.titulares.length < 5) e.titulares.push(id);
      e.draft++;
      if (e.draft >= 4) { e.fase = 'mapa'; e.opciones = generarOpciones(e); e.aviso = 'Empieza el viaje. Año 0 tras la muerte del héroe.'; } else e.ofertas = ofertasPorRol(e, ['bronce', 'plata']);
      guardar(e); this.mostrar();
    });
    this.filaGrupo(470);
  }

  pantallaReclutar() {
    const e = this.e;
    this.cabecera('Un hueco en el grupo', `Necesitáis ${5 - e.grupo.length} compañero${5 - e.grupo.length > 1 ? 's' : ''} más para seguir. Esta vez no cuesta oro.`);
    this.ofertas(e.ofertas, (id) => {
      e.grupo.push(nuevoMiembro(id));
      completarTitulares(e);
      if (e.grupo.length >= 5) e.fase = 'mapa'; else e.ofertas = ofertasPorRol(e, ERAS[Math.min(e.era, ERAS.length - 1)].rarezas.concat('plata'));
      guardar(e); this.mostrar();
    });
    this.filaGrupo(470);
  }

  ofertas(ids, elegir, precio = null) {
    ids.forEach((id, i) => {
      if (!id) return;
      const edad = nuevoEdadTexto(id, this.e);
      const coste = precio ? precio(id) : 0;
      const c = this.add2(tarjeta(this, 240 + i * 400, 270, 360, 200, id, {
        escala: 6, detalle: `${resumenHabilidades(id)}\n${edad}${coste ? ` · ${coste} de oro` : ''}`,
        onClick: () => { if (coste && this.e.oro < coste) { sfx('atras'); return; } sfx('ok'); elegir(id, coste); },
      }));
      if (coste && this.e.oro < coste) c.setAlpha(0.5);
    });
  }

  // ===== Mapa: elegir la siguiente parada =====
  pantallaMapa() {
    const e = this.e;
    if (e.grupo.length < 5) { e.fase = 'reclutar'; e.ofertas = ofertasPorRol(e, ERAS[e.era].rarezas.concat('plata')); guardar(e); return this.mostrar(); }
    if (e.aprendiz && !mentorDe(e, e.aprendiz)) { delete e.aprendiz; guardar(e); }
    if (iniciarHistoria(e)) guardar(e);
    const era = ERAS[e.era];
    this.cabecera(`${era.nombre}`, `${era.desc}`);
    this.add2(texto(this, 40, 96, `Año ${e.anos}  ·  Oro ${e.oro}  ·  Intentos ${'♥'.repeat(e.intentos)}${'♡'.repeat(INTENTOS - e.intentos)}  ·  Recuerdos ${e.recuerdos.length}`, 18, HEX.tinta));
    this.recorrido(780, 108);
    this.add2(boton(this, 765, 36, 180, 40, 'Pueblos', () => mostrarPueblos(this), { size: 16 }));
    this.add2(boton(this, 977, 36, 210, 40, e.cartas?.[e.era] ? 'Leer el diario' : 'Carta del norte', () => {
      e.fase = 'cartas'; this.mostrar();
    }, { size: 16, fill: e.cartas?.[e.era] ? COL.panel2 : 0x3a3218 }));
    this.add2(texto(this, 40, 136, e.etapa === ETAPAS_POR_ERA - 1 ? 'Hay que vencer al jefe para avanzar. Entrenar (dos veces por era) o visitar el pueblo cuesta años.' : '¿Por dónde seguís?', 18, HEX.oro));
    e.opciones.forEach((o, i) => this.cartaOpcion(o, 240 + i * 400, 270));
    this.filaGrupo(452);
    const historia = e.historias[e.era];
    const titulo = historia.eleccion == null ? 'Nueva historia' : desvio(e) ? 'Desvío secreto' : 'Historias';
    this.add2(boton(this, 470, 408, 246, 40, titulo, () => mostrarHistorias(this, guardar),
      { size: 15, fill: titulo === 'Historias' ? COL.panel2 : 0x3a3218 }));
    const plan = preparacionActiva(e);
    const etiqueta = plan?.nombre || (e.campamentos?.[e.era] ? 'Campamento usado' : 'Campamento');
    this.add2(boton(this, 744, 408, 260, 40, etiqueta, () => mostrarCampamento(this, guardar),
      { size: 15, fill: plan ? 0x3a3218 : COL.panel2 }));
    this.add2(boton(this, 1150, 408, 220, 40, 'Ordenar el grupo', () => { e.fase = 'grupo'; this.mostrar(); }, { size: 15 }));
    this.add2(boton(this, 960, 408, 140, 40, 'Mapa', () => { e.fase = 'mundo'; this.mostrar(); }, { size: 15 }));
  }

  // ===== Mapa del mundo (pixel art) =====
  pantallaMundo(viaje = null) {
    const e = this.e;
    const aqui = e.era * ETAPAS_POR_ERA + e.etapa;
    this.add2(dibujarMapa(this));
    const pos = posNodo;
    const senda = this.add2(this.add.graphics());
    tramo(0, viaje ? viaje.de : aqui).forEach(([x, y], k) => { if (k % 2 === 0) senda.fillStyle(0x24130c, 1).fillRect(x - 5, y - 5, 10, 10).fillStyle(0xf2c764, 1).fillRect(x - 3, y - 3, 6, 6); });
    for (let i = 0; i < ERAS.length * ETAPAS_POR_ERA; i++) {
      const [x, y] = pos(i);
      const jefe = i % ETAPAS_POR_ERA === ETAPAS_POR_ERA - 1;
      const hecho = i < (viaje ? viaje.a : aqui);
      const n = this.add2(this.add.graphics({ x, y }));
      medalla(n, 0, 0, jefe ? 11 : 8, hecho ? COL.oro : i === aqui ? 0x5f92e8 : jefe ? COL.granate : 0xcbb48c, jefe ? 'x' : hecho ? 'v' : '');
      if (i === aqui && !viaje) this.tweens.add({ targets: n, scale: 1.25, yoyo: true, repeat: -1, duration: 500 });
    }
    // Nombres de las eras al margen
    const cartelas = [[558, 150], [216, 462], [862, 588], [1146, 640]];
    ERAS.forEach((era, i) => {
      const [cx, cy] = cartelas[i], w = i === 0 ? 240 : 208;
      this.add2(panel(this, cx, cy, w, 52, i === e.era ? FILA : COL.panel, i === e.era ? COL.oro : COL.borde, 1));
      this.add2(texto(this, cx, cy - 10, era.nombre, 16, HEX.oro).setOrigin(0.5));
      this.add2(texto(this, cx, cy + 11, `${i < e.era ? 'Vencido' : 'Jefe'}: ${era.jefe.nombre}`, 14, i < e.era ? HEX.vida : '#ff9c9c').setOrigin(0.5));
    });
    this.add2(texto(this, 30, 20, 'Viaje al norte', 38, HEX.oro));
    this.add2(texto(this, 30, 76, `Año ${e.anos} tras la muerte del héroe`, 18, HEX.tinta));
    // El grupo: el primero de la lista hace de ficha
    const lider = e.grupo[0]?.id || 'frieren_inicio';
    const [x0, y0] = pos(viaje ? viaje.de : aqui);
    const sombra = this.add2(this.add.ellipse(x0, y0 - 4, 44, 12, 0x000000, 0.4));
    const ficha = this.add2(escalar(this.add.image(x0, y0 - 2, texturaDe(this, lider)), 5).setOrigin(0.5, 1));
    if (viaje) {
      const seguir = () => { if (!ficha.active || e.viajando !== viaje) return; e.viajando = null; guardar(e); this.mostrar(); };
      // La ficha sigue las curvas del camino dando pasitos
      const ruta = tramo(viaje.de, Math.min(viaje.a, ERAS.length * ETAPAS_POR_ERA - 1)), paso = { k: 0 };
      this.tweens.add({
        targets: paso, k: ruta.length - 1, duration: 1300, ease: 'Sine.InOut',
        onUpdate: () => {
          if (!ficha.active) return;
          const n = Math.floor(paso.k), f = paso.k - n, a = ruta[n], b = ruta[Math.min(n + 1, ruta.length - 1)];
          const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
          if (Math.abs(b[0] - a[0]) > 0.5) ficha.setFlipX(b[0] < a[0]);
          ficha.setPosition(x, y - 2 - Math.abs(Math.sin(paso.k * 1.1)) * 6);
          sombra.setPosition(x, y - 4);
        },
        onComplete: () => this.time.delayedCall(450, seguir),
      });
      this.add2(texto(this, 640, 700, 'Haz clic para continuar', 15, HEX.tenue).setOrigin(0.5, 1));
      this.input.once('pointerdown', seguir);
      ficha.once('destroy', () => this.input.off('pointerdown', seguir));
    } else {
      this.add2(boton(this, 1180, 40, 160, 44, 'Volver', () => { e.fase = 'mapa'; this.mostrar(); }, { size: 16 }));
    }
  }

  recorrido(x, y) {
    const e = this.e;
    this.add2(panel(this, x - 22, y - 20, 4 * 110 + 4, 54, COL.panel, COL.borde, 0.9, 0));
    const g = this.add2(this.add.graphics());
    g.fillStyle(0xa8743c, 0.7).fillRect(x, y - 1, 3 * 110 + 3 * 22, 2);
    ERAS.forEach((era, i) => {
      for (let k = 0; k < ETAPAS_POR_ERA; k++) {
        const hecho = i < e.era || (i === e.era && k < e.etapa);
        const aqui = i === e.era && k === e.etapa;
        const cx = x + i * 110 + k * 22;
        const jefe = k === ETAPAS_POR_ERA - 1;
        medalla(g, cx, y, jefe ? 8 : aqui ? 7 : 5, hecho ? COL.oro : aqui ? 0x5f92e8 : jefe ? COL.granate : 0xcbb48c);
      }
    });
    this.add2(texto(this, x - 8, y + 12, 'Sur', 12, HEX.tenue));
    this.add2(texto(this, x + 3 * 110 + 3 * 22 + 8, y + 12, 'Aureole', 12, HEX.oro).setOrigin(1, 0));
  }

  cartaOpcion(o, x, y) {
    const e = this.e;
    const T = TIPOS[o.tipo];
    const c = this.add.container(x, y);
    const jefe = o.tipo === 'jefe';
    const r = this.add.rectangle(0, 0, 360, 220, 0x000000, 0.001);
    const g = this.add.graphics();
    const bordeBase = jefe ? 0xee6b6b : COL.borde;
    const pintar = (col) => { g.clear(); marco(g, -180, -110, 360, 220, jefe ? 0x3a1e28 : COL.panel2, col, 0.95); };
    pintar(bordeBase);
    c.add([g, r]);
    if (o.rival) c.add(hornacina(this.add.graphics(), -168, 35, 336, 74, jefe ? 0x8a3030 : 0x4a5a78, jefe ? 0xc8483e : 0xb98a4a));
    c.add(this.add.image(-144, -80, icono(this, ICONO[o.tipo])));
    c.add(texto(this, -124, -98, jefe ? ERAS[e.era].jefe.nombre : T.nombre, 21, jefe ? HEX.mal : HEX.oro));
    c.add(texto(this, 164, -96, o.anos ? `+${o.anos} ${o.anos === 1 ? 'año' : 'años'}` : '0 años', 15, o.anos >= 4 ? HEX.mal : HEX.hielo).setOrigin(1, 0));
    c.add(texto(this, -164, -64, jefe ? ERAS[e.era].jefe.desc : T.desc, 14, HEX.tenue, { wordWrap: { width: 328 }, lineSpacing: 3 }));
    if (o.rival) {
      const medias = o.rival.titulares.map((id) => mediaCon(id, o.rival.mods[id]?.nivel || 0));
      const med = Math.round(medias.reduce((a, b) => a + b, 0) / medias.length);
      c.add(texto(this, -164, -14, `Rival: ${o.rival.nombre}`, 15, '#ff9c9c'));
      c.add(texto(this, -164, 8, `Media ${med} · tu grupo ${this.mediaGrupo()}`, 14, med > this.mediaGrupo() + 4 ? HEX.mal : HEX.tenue));
      o.rival.titulares.forEach((id, k) => {
        c.add(voltearBusto(busto(this, -129.6 + k * 64.8, 72, id, 62, 62, 0.55)));
      });
    } else {
      const vista = { pueblo: ['posada', 108, 188], ruinas: ['bosque', 440, 148], entrenar: ['patio', 318, 232], festival: ['posada', 220, 148] }[o.tipo];
      if (vista) c.add(ventana(this, vista[0], [vista[1], vista[2], 162, 32], -162, 34));
      const previa = texto(this, -164, -24, this.vistaPrevia(o), 14, HEX.tinta, { wordWrap: { width: 328 } });
      if (previa.height > 50) previa.setScale(50 / previa.height);
      c.add(previa);
    }
    if (o.tipo === 'entrenar' && !entrenosLibres(e)) { c.setAlpha(0.5); this.add2(c); return; }
    r.setInteractive({ useHandCursor: true });
    r.on('pointerover', () => pintar(COL.oro));
    r.on('pointerout', () => pintar(bordeBase));
    r.on('pointerdown', () => { sfx('ok'); this.elegirOpcion(o); });
    this.add2(c);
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

  filaGrupo(y) {
    const e = this.e;
    this.add2(texto(this, 40, y - 30, `Tu grupo (${e.grupo.length}/${MAX_GRUPO})`, 18, HEX.oro));
    const rec = extraRecuerdos(e);
    if (e.recuerdos.length) {
      const t = Object.entries(rec).map(([k, v]) => `+${v} ${k}`).join(', ');
      this.add2(texto(this, 260, y - 28, `Recuerdos: ${e.recuerdos.map((r) => r.de).join(', ')} (${t})`, 13, HEX.hielo, { wordWrap: { width: 760 } }));
    }
    e.grupo.forEach((m, i) => {
      const x = 40 + (i % 4) * 300, yy = y + Math.floor(i / 4) * 96;
      this.add2(this.miniMiembro(m, x, yy, 290, 88));
    });
  }

  miniMiembro(m, x, y, w, h, onClick = null) {
    const e = this.e;
    const c = this.add.container(x, y);
    const tit = e.titulares.includes(m.id);
    const r = this.add.rectangle(0, 0, w, h, 0x000000, 0.001).setOrigin(0);
    const g = marco(this.add.graphics(), 0, 0, w, h, COL.panel, tit ? COL.oro : COL.borde, 0.95);
    g.fillStyle(0x24130c, 1).fillRect(4, 4, 76, h - 8).fillStyle(tit ? COL.oro : COL.borde, 1).fillRect(5, 5, 74, h - 10).fillStyle(mezcla(parseInt(DATA.escuelas.escuelas[DATA.personajes[m.id].escuela].color.slice(1), 16), 0x1c1016, 0.55), 1).fillRect(6, 8, 72, h - 16);
    const carta = DATA.personajes[m.id];
    const img = busto(this, 42, h / 2, m.id, 72, h - 16, 0.62);
    const nv = m.nivel + nivelEdad(m);
    const v = etapaVital(m);
    c.add([g, r, img,
      texto(this, 88, 6, carta.nombre, 17, tit ? HEX.oro : HEX.tinta),
      texto(this, 88, 29, `${m.edad} años · nv ${m.nivel}${nivelEdad(m) ? ` → ${nv} por la edad` : ''}`, 13),
      texto(this, 88, 47, `${ROL[carta.rol]} · xp ${m.xp}/3`, 12, HEX.tenue),
      texto(this, 88, 63, v.texto, 12, v.color),
    ]);
    if (tit) c.add(texto(this, w - 14, 8, 'Titular', 12, HEX.oro).setOrigin(1, 0));
    else if (e.aprendiz === m.id && mentorDe(e, m.id)) c.add(texto(this, w - 14, 8, 'Aprendiz', 12, HEX.vida).setOrigin(1, 0));
    if (onClick) {
      r.setInteractive({ useHandCursor: true });
      r.on('pointerdown', onClick);
    }
    return c;
  }

  // ===== Ordenar el grupo =====
  pantallaGrupo() {
    const e = this.e;
    this.cabecera('Ordenar el grupo', 'Haz clic para poner o quitar titulares (5). Los demás esperan en la retaguardia del viaje.');
    e.grupo.forEach((m, i) => {
      const x = 40 + (i % 4) * 300, y = 130 + Math.floor(i / 4) * 110;
      this.add2(this.miniMiembro(m, x, y, 290, 96, () => {
        if (e.titulares.includes(m.id)) e.titulares = e.titulares.filter((id) => id !== m.id);
        else if (e.titulares.length < 5) e.titulares.push(m.id);
        sfx('menu'); guardar(e); this.mostrar();
      }));
    });
    this.add2(texto(this, 40, 380, `Titulares ${e.titulares.length}/5 · formación ${formacionPara(e.titulares)} · media ${this.mediaGrupo()}`, 18));
    const mentor = mentorDe(e, e.aprendiz);
    const estado = mentor ? `${DATA.personajes[mentor.id].nombre} → ${DATA.personajes[e.aprendiz].nombre} · 1 XP por victoria`
      : 'Recluta a un suplente de menor nivel que un titular de su mismo rol para compartir experiencia.';
    this.add2(texto(this, 640, 553, estado, 16, HEX.hielo).setOrigin(0.5));
    this.add2(boton(this, 845, 470, 310, 52, 'Aprendiz de viaje', () => mostrarAprendices(this, guardar)).setActivo(e.titulares.length === 5));
    this.add2(boton(this, 435, 470, 260, 52, 'Volver al camino', () => {
      if (e.titulares.length < 5) completarTitulares(e);
      if (!mentorDe(e, e.aprendiz)) delete e.aprendiz;
      e.fase = 'mapa'; guardar(e); this.mostrar();
    }, { size: 18, fill: 0x3a3218 }));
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

  pantallaPueblo() {
    const e = this.e;
    this.cabecera('Pueblo', `Aspirantes que quieren unirse. Tienes ${e.oro} de oro y ${e.grupo.length}/${MAX_GRUPO} en el grupo.`);
    if (e.recuerdos.length && e.grupo.length) {
      const usado = e.relevos?.[e.era];
      if (usado) this.add2(texto(this, 40, 116, `Relevo formado · ${DATA.personajes[usado.id].nombre} · +${usado.niveles} nv.`, 16, HEX.vida));
      else this.add2(boton(this, 175, 125, 270, 42, relevo.titulo, () => mostrarRelevos(this, guardar), { size: 16 }));
    }
    if (e.grupo.length >= MAX_GRUPO) this.add2(texto(this, 640, 140, 'El grupo está completo.', 18, HEX.mal).setOrigin(0.5));
    else {
      this.ofertas(e.ofertas, (id, coste) => {
        e.oro -= coste;
        e.grupo.push(nuevoMiembro(id));
        e.ofertas = e.ofertas.map((x) => (x === id ? null : x));
        completarTitulares(e);
        guardar(e); this.mostrar();
      }, precioRecluta);
    }
    this.filaGrupo(470);
    const elegida = decisionPueblo(e);
    if (elegida) {
      const destino = elegida.id ? ' · ' + DATA.personajes[elegida.id].nombre : '';
      this.add2(texto(this, 40, 402, `${elegida.opcion.nombre}${destino} · ${efectoPueblo(elegida.opcion)}`, 16, HEX.vida));
    } else if (e.grupo.length) {
      this.add2(boton(this, 180, 410, 280, 40, encuentro(e).titulo, () => this.pantallaEncuentro(), { size: 16 }));
      this.add2(texto(this, 340, 400, 'Encuentro opcional · Una elección por era', 16, HEX.tenue));
    }
    this.add2(boton(this, 1150, 418, 220, 40, 'Seguir el viaje', () => { avanzar(e); guardar(e); this.mostrar(); }, { size: 15, fill: 0x3a3218 }));
  }

  pantallaEncuentro(indice = null, id = null) {
    const e = this.e;
    const { titulo, texto: relato, opciones } = encuentro(e);
    const seleccion = opciones[indice];
    const miembro = e.grupo.find(m => m.id === id);
    this.capa.removeAll(true);
    this.cabecera(titulo, `Año ${e.anos} · ${e.oro} de oro · ${e.intentos}/${INTENTOS} intentos · Una elección por era`);
    const centrar = (x, y, frase, tam, color, ancho) => this.add2(texto(this, x, y, frase, tam, color,
      { align: 'center', wordWrap: { width: ancho } }).setOrigin(0.5));
    this.add2(panel(this, 640, 138, 1180, 76));
    centrar(640, 138, relato, 18, HEX.tinta, 1100);
    const confirmar = (i, objetivo) => {
      if (!elegirPueblo(e, i, objetivo)) return;
      guardar(e);
      this.mostrar();
    };
    opciones.forEach((o, i) => {
      const x = 340 + 600 * i;
      const motivo = impedimento(e, o);
      const alcance = o.individual ? 'Elige a un miembro' : o.extra ? (o.anos ? 'Grupo tras los retiros' : 'Grupo actual') : 'Expedición';
      this.add2(panel(this, x, 267, 580, 156, COL.panel, seleccion === o ? COL.oro : COL.borde));
      centrar(x, 220, efectoPueblo(o), 18, HEX.oro, 550);
      centrar(x, 256, motivo || `${alcance} · Saldo final: ${e.oro + (o.oro || 0)} de oro`, 15, motivo ? HEX.mal : HEX.tenue, 550);
      this.add2(boton(this, x, 303, 350, 44, o.nombre, () => this.pantallaEncuentro(i)).setActivo(!motivo));
    });
    this.add2(boton(this, 185, 387, 270, 42, 'Volver al pueblo', () => this.mostrar(), { size: 16 }));
    const tiempo = seleccion || opciones.find(o => o.anos);
    const riesgos = tiempo?.anos ? preverEdad(e, tiempo.anos) : [];
    if (seleccion) {
      let resumen = efectoPueblo(seleccion);
      if (seleccion.individual) {
        resumen = miembro ? `${DATA.personajes[id].nombre} · ${resumen}` : 'Elige una ficha del grupo para aplicar la mejora.';
      } else if (seleccion.anos) {
        const bajas = riesgos.filter(r => r.retiro).length;
        resumen += ` · Retiros: ${bajas} · Quedan ${e.grupo.length - bajas} en el grupo`;
      }
      const retiro = miembro && avisoMejora(miembro);
      centrar(630, retiro ? 372 : 388, resumen, 16, HEX.oro, 590);
      if (retiro) centrar(630, 401, retiro, 15, anosHastaRetiro(miembro) <= 5 ? HEX.mal : HEX.tenue, 590);
      this.add2(boton(this, 1090, 387, 280, 42, 'Confirmar', () => confirmar(indice, id)).setActivo(!seleccion.individual || !!miembro));
    } else {
      const aviso = tiempo ? `«${tiempo.nombre}» hace pasar otro año. Abajo se indican los retiros y el declive.` : 'Elige una opción para ver sus efectos antes de confirmar.';
      centrar(790, 387, aviso, 16, HEX.hielo, 870);
    }
    e.grupo.forEach((m, i) => {
      const x = 50 + (i % 4) * 300, y = 436 + Math.floor(i / 4) * 132;
      const bloqueo = seleccion?.individual && impedimento(e, seleccion, m);
      const elegir = seleccion?.individual && !bloqueo ? () => this.pantallaEncuentro(indice, m.id) : null;
      const ficha = this.add2(this.miniMiembro(m, x, y, 280, 88, elegir));
      if (bloqueo) ficha.setAlpha(0.5);
      const alerta = bloqueo || riesgos[i]?.texto;
      const detalle = alerta || ((seleccion?.extra || seleccion?.xp) && resumenMejora(e, m, seleccion, riesgos[i]));
      if (detalle) centrar(x + 140, y + 106, detalle, 15, alerta ? HEX.mal : m === miembro ? HEX.oro : HEX.vida, 280);
    });
  }

  pantallaRuinas() {
    const e = this.e;
    this.cabecera('Ruinas antiguas', 'Entre los escombros hay un grimorio. Solo os da tiempo a estudiar una página.');
    if (!e.grimorio.some(g => e.grupo.some(m => m.id === g.id))) {
      // Si se retiraron todos al llegar, salimos al mapa para que se active el reclutamiento.
      this.add2(boton(this, 640, 290, 360, 56, 'Salir de las ruinas', () => {
        avanzar(e); guardar(e); this.mostrar();
      }));
    }
    e.grimorio.forEach((g, i) => {
      if (!e.grupo.some((m) => m.id === g.id)) return;
      this.add2(tarjeta(this, 240 + i * 400, 270, 360, 200, g.id, {
        escala: 6, detalle: `Aprende: ${g.t}`,
        onClick: () => {
          const m = e.grupo.find((x) => x.id === g.id);
          m.extra[g.k] = (m.extra[g.k] || 0) + g.n;
          e.aviso = `${DATA.personajes[g.id].nombre}: ${g.t} para siempre.`;
          sfx('magia');
          avanzar(e); guardar(e); this.mostrar();
        },
      }));
    });
    this.filaGrupo(470);
  }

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
      const rec = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_RECORD_VIAJE)); } catch { return null; } })();
      if (!rec || e.anos < rec.anos) localStorage.setItem(CLAVE_RECORD_VIAJE, JSON.stringify({ anos: e.anos, recuerdos: e.recuerdos.length }));
    }
    guardar(e);
  }

  // ===== Final =====
  pantallaFin() {
    const e = this.e;
    this.add2(boton(this, 182, 36, 286, 40, 'Leer el desenlace', () => mostrarHistorias(this, guardar), { size: 16, fill: 0x3a3218 }));
    this.add2(texto(this, 640, 31, epilogo(e).titulo, 21, HEX.hielo).setOrigin(0.5));
    this.add2(texto(this, 640, 90, e.ganado ? 'Habéis llegado a Aureole' : 'El viaje termina aquí', 46, e.ganado ? HEX.oro : HEX.mal).setOrigin(0.5));
    const sub = e.ganado
      ? `${e.anos} años de camino, ${e.victorias} ${e.victorias === 1 ? 'combate ganado' : 'combates ganados'}.`
      : `Llegasteis hasta ${ERAS[Math.min(e.era, ERAS.length - 1)].nombre} tras ${e.anos} años.`;
    this.add2(texto(this, 640, 150, sub + (e.cristales ? ` Ganasteis ${e.cristales} cristales de maná para los banners.` : ''), 20, HEX.tinta).setOrigin(0.5));
    const alto = e.grupo.length + e.retirados.length > 6 ? 372 : 226;
    this.add2(panel(this, 640, 184 + alto / 2, 1240, alto));
    this.add2(texto(this, 640, 208, 'Quienes os acompañaron', 20, HEX.oro).setOrigin(0.5));
    const todos = [...e.grupo.map((m) => ({ id: m.id, edad: m.edad, nota: 'Llegó al final' })), ...e.retirados.map((r) => ({ id: r.id, edad: r.edad, nota: `Se retiró en el año ${r.ano}` }))];
    todos.slice(0, 12).forEach((t, i) => {
      const x = 120 + (i % 6) * 210, y = 300 + Math.floor(i / 6) * 150;
      this.add2(this.add.ellipse(x, y + 29, 70, 12, 0x6e5038, 0.35));
      this.add2(escalar(this.add.image(x, y + 32, texturaDe(this, t.id)), 7.6).setOrigin(0.5, 1));
      this.add2(texto(this, x, y + 38, DATA.personajes[t.id].nombre, 16, HEX.tinta).setOrigin(0.5, 0));
      this.add2(texto(this, x, y + 58, `${t.edad} años · ${t.nota}`, 12, HEX.tenue).setOrigin(0.5, 0));
    });
    if (e.aviso) this.add2(texto(this, 640, 600, e.aviso, 14, HEX.tenue, { align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5));
    this.add2(boton(this, 1018, 668, 276, 52, 'Pueblos', () => mostrarPueblos(this)));
    if (e.cartas) this.add2(boton(this, 262, 668, 276, 52, 'Leer el diario', () => { this.leerCartas = true; this.mostrar(); }));
    this.add2(boton(this, 640, 668, 300, 52, 'Nuevo viaje', () => { localStorage.removeItem(CLAVE_VIAJE); this.e = null; this.mostrar(); }, { size: 20, fill: 0x3a3218 }));
    this.add2(boton(this, 1180, 36, 160, 40, 'Menú', () => this.scene.start('Title'), { size: 16 }));
  }
}

function nuevoEdadTexto(id) {
  const esp = especie(id);
  const nombre = { humano: 'Humano', enano: 'Enano', elfo: 'Elfo', demonio: 'Demonio' }[esp] || 'Humano';
  return `${nombre}${esp === 'humano' ? ' · se retira a los 68' : esp === 'enano' ? ' · vive siglos' : ' · no envejece'}`;
}
