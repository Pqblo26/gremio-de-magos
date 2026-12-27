// Modelo de la batalla 5v5 en tiempo real. No dibuja nada: la escena (BattleScene)
// lee este estado y lo pinta. Así la lógica se puede probar y simular sin gráficos.
import { DATA, media } from '../core/data.js';
import { multEscuela, reduccion, resolverDuelo, eleccionIA, eleccionDe, habitos, TEC, TECNICAS } from './rules.js';
import { decidir, pensarGrupo } from './ai.js';

export const CAMPO = { x: 40, y: 104, w: 1200, h: 520 };
export const DURACION = 120; // segundos
const SELLO_VIDA = 260;
// El sello se abre ganando la pelea: daño que recibe según cuántos defensores están fuera de combate.
const SELLO_ABIERTO = [0.15, 0.45, 1.7, 2.05, 2.4, 2.75];
// Quien recibe un golpe deja de ir a por el sello y tarda un poco en poder volver a intentarlo.
const SELLO_ESPERA = 12;
// Al acabar el tiempo, el sello solo decide si la diferencia es clara. Si no, deciden las bajas.
const SELLO_VENTAJA = 0.15;
// Las técnicas firma están hechas para tumbar magos: contra el sello solo hacen parte del daño.
const SELLO_FIRMA = 0.4;
const RADIO_UNIDAD = 16;
const CONTACTO = 50;
const VIDA_MULT = 6; // la vida de las cartas se multiplica en batalla para que duren más
export const REAPARICION = 25; // segundos fuera tras caer
export const TIEMPO_DUELO = 7;
const RESONANCIA_MAX = 100;

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function distSegmento(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1);
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

let uid = 0;

export class Battle {
  /**
   * @param {object} cfg
   * cfg.L / cfg.R: { nombre, cartas: [ids], formacion, color }
   * cfg.simular: true = las dos IA juegan y los duelos se resuelven solos.
   */
  constructor(cfg, rnd = Math.random) {
    this.rnd = rnd;
    this.simular = !!cfg.simular;
    this.t = 0;
    this.restante = DURACION;
    this.equipos = { L: cfg.L, R: cfg.R };
    this.unidades = [];
    this.proyectiles = [];
    this.barreras = [];
    this.areas = [];
    this.fx = []; // eventos visuales que la escena consume
    this.textos = []; // números y avisos flotantes
    this.resonancia = { L: 0, R: 0 };
    this.stats = { L: { kos: 0, duelos: 0, danoSello: 0 }, R: { kos: 0, duelos: 0, danoSello: 0 } };
    this.duelo = null;
    this.dueloCd = 6;
    this.fin = null; // { ganador: 'L' | 'R' | 'empate', motivo }
    const cy = CAMPO.y + CAMPO.h / 2;
    this.sellos = {
      L: { sello: true, equipo: 'L', x: CAMPO.x + 46, y: cy, vida: SELLO_VIDA, max: SELLO_VIDA, defensa: 20 },
      R: { sello: true, equipo: 'R', x: CAMPO.x + CAMPO.w - 46, y: cy, vida: SELLO_VIDA, max: SELLO_VIDA, defensa: 20 },
    };
    // Bonos de equipo (modo historia): sello = multiplicador de vida del sello, coste = de maná de los hechizos.
    this.bonus = { L: cfg.L.bonus || {}, R: cfg.R.bonus || {} };
    for (const lado of ['L', 'R']) {
      const m = this.bonus[lado].sello || 1;
      this.sellos[lado].vida = this.sellos[lado].max = Math.round(SELLO_VIDA * m);
    }
    // Lo que hace cada grupo a la vez: plan, línea de frente (x, y) y rival elegido. orden y fijo son del jugador.
    const grupo = (x) => ({ plan: 'avanzar', orden: null, x, y: cy, foco: null, fijo: null, t: 0 });
    this.grupos = { L: grupo(CAMPO.x + 300), R: grupo(CAMPO.x + CAMPO.w - 300) };
    this.lleno = { L: null, R: null }; // desde cuándo está lista la Ulti
    this.banquillo = { L: [], R: [] };
    this.relevos = { L: 0, R: 0 };
    this.pendientes = [];
    this.crearEquipo('L', cfg.L);
    this.crearEquipo('R', cfg.R);
  }

  // ===== Montaje =====
  crearEquipo(lado, eq) {
    const slots = DATA.formaciones[eq.formacion] || DATA.formaciones['2-2-1'];
    // mods: mejoras de la run ({ id: { nivel, habilidades } }); cada nivel suma un 8 %.
    this.mods = this.mods || {};
    this.mods[lado] = eq.mods || {};
    const cartas = eq.cartas.map((id) => ({ id, carta: this.cartaDe(lado, id) }));
    const libres = [...cartas];
    const asignados = slots.map((slot) => {
      let i = libres.findIndex((c) => c.carta.rol === slot.rol);
      if (i < 0) i = 0;
      const c = libres.splice(i, 1)[0];
      return { ...c, slot };
    });
    const bases = asignados.map((a) => a.carta.base);
    for (const a of asignados) this.unidades.push(this.crearUnidad(lado, a.id, a.slot, bases));
    // Banquillo: hasta 3 relevos, como los cambios de PokeSoccer.
    this.banquillo[lado] = [...(eq.banquillo || [])];
    this.relevos[lado] = Math.min(3, this.banquillo[lado].length);
  }

  cartaDe(lado, id) {
    const base = DATA.personajes[id];
    const mod = this.mods?.[lado]?.[id];
    return mod?.habilidades ? { ...base, habilidades: mod.habilidades } : base;
  }

  crearUnidad(lado, id, slot, bases) {
    const carta = this.cartaDe(lado, id);
    const nivel = this.mods?.[lado]?.[id]?.nivel || 0;
    {
      const a = { id, carta, slot };
      const vinculos = DATA.vinculos.filter((v) => (v.a === a.carta.base && bases.includes(v.b)) || (v.b === a.carta.base && bases.includes(v.a)));
      const fueraDeRol = a.carta.rol !== a.slot.rol;
      const mult = (fueraDeRol ? 0.9 : 1) * (1 + 0.06 * vinculos.length) * (1 + 0.08 * nivel);
      // extra: puntos ganados entrenando o con comidas (modo historia).
      const extra = this.mods?.[lado]?.[id]?.extra || {};
      const s = Object.fromEntries(Object.entries(a.carta.stats).map(([k, v]) => [k, v + (extra[k] || 0)]));
      const hx = lado === 'L' ? a.slot.x : 1 - a.slot.x;
      const casa = { x: CAMPO.x + hx * CAMPO.w, y: CAMPO.y + a.slot.y * CAMPO.h };
      const u = {
        uid: ++uid, id: a.id, carta: a.carta, equipo: lado, rol: a.slot.rol, slot: a.slot, fueraDeRol, vinculos,
        x: casa.x, y: casa.y, casa,
        vidaMax: Math.round(s.vida * mult * VIDA_MULT), vida: Math.round(s.vida * mult * VIDA_MULT),
        manaMax: Math.round(s.mana), mana: Math.round(s.mana * 0.6),
        poder: s.poder * mult, defensa: s.defensa * mult, velocidad: s.velocidad * (fueraDeRol ? 0.95 : 1), control: s.control,
        alcance: a.carta.alcance, media: Math.min(99, Math.round(media(s) * (1 + 0.08 * nivel))), nivel,
        cds: [0, 0, 0], atkT: this.rnd(), aturdido: 0, lento: 0, debil: 0, defBuff: 0, velBuff: 0,
        provocadoPor: null, provocadoT: 0, oculto: false, cargas: 0, cargaT: 0,
        orden: null, selloCd: 0, dueloCd: 3, decisionT: this.rnd() * 0.3, objetivo: null, ko: false,
        mirando: lado === 'L' ? 1 : -1, golpeT: 0,
      };
      return u;
    }
  }

  reaparecer(u) {
    const s = this.sellos[u.equipo];
    u.ko = false;
    u.reaparece = null;
    u.vida = Math.round(u.vidaMax * 0.7);
    u.mana = u.manaMax * 0.5;
    u.x = s.x + (u.equipo === 'L' ? 60 : -60);
    u.y = s.y + (this.rnd() - 0.5) * 120;
    u.aturdido = 0; u.lento = 0; u.debil = 0; u.orden = null; u.objetivo = null;
    this.fx.push({ tipo: 'onda', x: u.x, y: u.y, radio: 50, color: '#ffffff', t: 0.6, t0: 0.6 });
    this.texto(u.x, u.y - 40, `${u.carta.nombre} vuelve`, u.equipo === 'L' ? '#9fc4ff' : '#ff9c9c');
  }

  /** Saca a un suplente para ocupar el hueco de una unidad caída. */
  entrarRelevo(lado, slot) {
    const banco = this.banquillo[lado];
    if (!banco.length) return;
    let i = banco.findIndex((id) => DATA.personajes[id].rol === slot.rol);
    if (i < 0) i = 0;
    const id = banco.splice(i, 1)[0];
    const bases = this.aliados(lado).map((u) => u.carta.base).concat(DATA.personajes[id].base);
    const u = this.crearUnidad(lado, id, slot, bases);
    u.mana = u.manaMax * 0.8;
    this.unidades.push(u);
    this.texto(u.x, u.y - 46, `¡Relevo! Entra ${u.carta.nombre}`, lado === 'L' ? '#9fc4ff' : '#ff9c9c');
    this.fx.push({ tipo: 'onda', x: u.x, y: u.y, radio: 60, color: '#ffffff', t: 0.6, t0: 0.6 });
  }

  enemigos(lado) { return this.unidades.filter((u) => u.equipo !== lado && !u.ko); }
  aliados(lado) { return this.unidades.filter((u) => u.equipo === lado && !u.ko); }
  selloRival(lado) { return this.sellos[lado === 'L' ? 'R' : 'L']; }
  selloPropio(lado) { return this.sellos[lado]; }
  esJugador(u) { return u.equipo === 'L' && !this.simular; }

  /** Un enemigo oculto no se ve salvo que esté muy cerca. */
  visible(u, desde) { return !u.oculto || dist(u, desde) < 70; }

  // ===== Órdenes del jugador =====
  ordenCamino(u, pts) {
    if (u.ko || !pts.length) return;
    u.orden = { tipo: 'camino', pts: pts.map((p) => this.dentro(p)), i: 0 };
  }
  ordenMover(u, p) { this.ordenCamino(u, [p]); }
  ordenPresionar(u, enemigo) {
    if (u.ko || !enemigo || enemigo.ko) return;
    u.orden = { tipo: 'presion', objetivo: enemigo, t: 7 };
    // Los compañeros cercanos también presionan (como en PokeSoccer).
    for (const a of this.aliados(u.equipo)) {
      if (a !== u && !a.orden && dist(a, u) < 200 && a.rol !== 'retaguardia') a.orden = { tipo: 'presion', objetivo: enemigo, t: 5 };
    }
  }
  /** Manda a la unidad a por el sello rival. Devuelve false si acaban de cortarle el paso. */
  ordenSello(u) {
    if (u.ko) return false;
    if (u.selloCd > 0) {
      this.texto(u.x, u.y - 40, '¡Le cortan el paso!', '#ee6b6b');
      return false;
    }
    u.orden = { tipo: 'sello', t: 10 };
    return true;
  }
  /** Plan para todo tu grupo: 'avanzar', 'aguantar', 'sello' o null (a su aire). */
  ordenGrupo(plan, lado = 'L') { const g = this.grupos[lado]; g.orden = plan; g.t = 0; }
  /** Todos a por ese rival hasta que caiga. Repetirlo sobre el mismo lo quita. */
  marcarFoco(u, lado = 'L') { const g = this.grupos[lado]; g.fijo = g.fijo === u || u?.ko ? null : u; g.t = 0; return !!g.fijo; }
  alternarOculto(u) {
    if (u.ko) return;
    u.oculto = !u.oculto;
    if (!u.oculto) { u.cargas = 0; this.texto(u.x, u.y - 40, 'Deja de ocultar', '#9fd0f0'); }
    else { u.cargaT = 0; this.texto(u.x, u.y - 40, 'Oculta su maná', '#9fd0f0'); }
  }

  dentro(p) {
    return { x: clamp(p.x, CAMPO.x + 14, CAMPO.x + CAMPO.w - 14), y: clamp(p.y, CAMPO.y + 14, CAMPO.y + CAMPO.h - 14) };
  }

  // ===== Habilidades =====
  puedeLanzar(u, i) {
    const id = u.carta.habilidades[i];
    const h = DATA.habilidades[id];
    return !!h && !u.ko && u.aturdido <= 0 && u.cds[i] <= 0 && u.mana >= this.coste(u, h);
  }

  /** Lanza la habilidad i hacia destino {x, y, unidad?}. Devuelve true si se lanzó. */
  lanzar(u, i, destino) {
    if (!this.puedeLanzar(u, i)) return false;
    const h = DATA.habilidades[u.carta.habilidades[i]];
    u.mana -= this.coste(u, h);
    u.cds[i] = h.cd;
    this.aplicar(u, h, destino);
    return true;
  }

  coste(u, h) { return h.coste * (this.bonus[u.equipo].coste || 1); }

  puedeFirma(u) {
    return !u.ko && u.carta.firma && this.resonancia[u.equipo] >= RESONANCIA_MAX && u.aturdido <= 0;
  }

  lanzarFirma(u, destino) {
    if (!this.puedeFirma(u)) return false;
    const h = DATA.habilidades[u.carta.firma];
    this.resonancia[u.equipo] = 0;
    this.fx.push({ tipo: 'firma', x: u.x, y: u.y, equipo: u.equipo, nombre: h.nombre, t: 1.6 });
    this.aplicar(u, h, destino);
    return true;
  }

  /** Liberación: si estaba ocultando maná, este hechizo sale multiplicado. */
  liberar(u) {
    if (!u.oculto) return 1;
    const m = 1 + 0.5 * u.cargas;
    if (u.cargas) this.texto(u.x, u.y - 52, `¡Maná liberado ×${m}!`, '#e8bd5e');
    u.oculto = false;
    u.cargas = 0;
    return m;
  }

  aplicar(u, h, destino) {
    u.gesto = (u.gesto || 0) + 1;
    const m = this.liberar(u);
    const alSello = h.dmg * m * (h.firma ? SELLO_FIRMA : 1);
    const d = destino ? this.dentro(destino) : { x: u.x + u.mirando * 100, y: u.y };
    const ang = Math.atan2(d.y - u.y, d.x - u.x);
    const fin = (alc) => {
      const l = Math.min(alc, Math.max(40, dist(u, d)));
      return this.dentro({ x: u.x + Math.cos(ang) * l, y: u.y + Math.sin(ang) * l });
    };
    const color = DATA.escuelas.escuelas[u.carta.escuela]?.color || '#ffffff';
    u.mirando = d.x >= u.x ? 1 : -1;
    switch (h.tipo) {
      case 'beam': {
        const f = { x: u.x + Math.cos(ang) * h.alcance, y: u.y + Math.sin(ang) * h.alcance };
        this.fx.push({ tipo: 'rayo', x1: u.x, y1: u.y, x2: f.x, y2: f.y, ancho: h.ancho, color, t: 0.35, t0: 0.35 });
        for (const e of this.enemigos(u.equipo)) {
          if (distSegmento(e, u, f) < h.ancho / 2 + RADIO_UNIDAD) {
            this.danar(u, e, h.dmg * m, { perfora: h.perfora });
            if (h.aturde) e.aturdido = Math.max(e.aturdido, h.aturde);
          }
        }
        const s = this.selloRival(u.equipo);
        if (distSegmento(s, u, f) < h.ancho / 2 + 26) this.danarSello(u, s, alSello);
        // Un rayo atraviesa barreras enemigas pero las debilita.
        for (const b of this.barreras) if (b.equipo !== u.equipo && distSegmento(b, u, f) < b.radio) b.t -= 1.5;
        break;
      }
      case 'bolt': {
        const n = h.num || 1;
        for (let k = 0; k < n; k++) {
          const a = ang + (n > 1 ? (k / (n - 1) - 0.5) * (h.abanico || 0) : 0);
          this.proyectiles.push({
            x: u.x, y: u.y, vx: Math.cos(a) * h.vel, vy: Math.sin(a) * h.vel, equipo: u.equipo, autor: u,
            dmg: h.dmg * m, alSello, vida: h.alcance / h.vel + 0.05, radio: n > 6 ? 5 : 7, color,
            ralentiza: h.ralentiza || 0, drena: h.drena || 0, aturde: h.aturde || 0, perfora: h.perfora || 0,
          });
        }
        break;
      }
      case 'area': {
        const p = fin(h.alcance);
        this.areas.push({ x: p.x, y: p.y, radio: h.radio, t: h.retardo || 0.4, t0: h.retardo || 0.4, autor: u, equipo: u.equipo, dmg: h.dmg * m, alSello, aturde: h.aturde || 0, ralentiza: h.ralentiza || 0, debilita: h.debilita || 0, color });
        break;
      }
      case 'barrier': {
        const p = fin(h.alcance);
        this.barreras.push({ x: p.x, y: p.y, radio: h.radio, t: h.dur * (m > 1 ? 1.5 : 1), equipo: u.equipo });
        break;
      }
      case 'heal': {
        if (h.radio) {
          const v = Math.round(u.poder * h.heal * m);
          for (const a of this.aliados(u.equipo)) {
            if (dist(a, u) > h.radio) continue;
            a.vida = Math.min(a.vidaMax, a.vida + v);
            this.texto(a.x, a.y - 30, `+${v}`, '#7be3a0');
            this.fx.push({ tipo: 'cura', x: a.x, y: a.y, t: 0.5 });
          }
          this.fx.push({ tipo: 'onda', x: u.x, y: u.y, radio: h.radio, color: '#7be3a0', t: 0.6, t0: 0.6 });
          break;
        }
        let obj = destino?.unidad && destino.unidad.equipo === u.equipo && !destino.unidad.ko ? destino.unidad : null;
        if (!obj) obj = this.aliados(u.equipo).filter((a) => dist(a, u) <= h.alcance).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0];
        if (!obj) obj = u;
        const v = Math.round(u.poder * h.heal * m);
        obj.vida = Math.min(obj.vidaMax, obj.vida + v);
        this.texto(obj.x, obj.y - 30, `+${v}`, '#7be3a0');
        this.fx.push({ tipo: 'cura', x: obj.x, y: obj.y, t: 0.5 });
        break;
      }
      case 'buff': {
        for (const a of this.aliados(u.equipo)) {
          if (dist(a, u) > h.radio) continue;
          if (h.def) a.defBuff = h.dur;
          if (h.vel) a.velBuff = h.dur;
        }
        this.fx.push({ tipo: 'onda', x: u.x, y: u.y, radio: h.radio, color, t: 0.6, t0: 0.6 });
        this.texto(u.x, u.y - 40, h.nombre, color);
        break;
      }
      case 'dash': {
        const p = fin(h.alcance);
        this.fx.push({ tipo: 'estela', x1: u.x, y1: u.y, x2: p.x, y2: p.y, color, t: 0.4, t0: 0.4 });
        for (const e of this.enemigos(u.equipo)) {
          if (distSegmento(e, u, p) < RADIO_UNIDAD * 2) {
            this.danar(u, e, h.dmg * m);
            if (h.aturde) e.aturdido = Math.max(e.aturdido, h.aturde);
          }
        }
        const s = this.selloRival(u.equipo);
        if (distSegmento(s, u, p) < 40) this.danarSello(u, s, alSello);
        u.x = p.x; u.y = p.y;
        break;
      }
      case 'strike': {
        let obj = destino?.unidad && destino.unidad.equipo !== u.equipo && !destino.unidad.ko && dist(destino.unidad, u) <= h.alcance + 30 ? destino.unidad : null;
        if (!obj) obj = this.enemigos(u.equipo).filter((e) => dist(e, u) <= h.alcance + 30).sort((a, b) => dist(a, d) - dist(b, d))[0];
        if (obj) {
          this.danar(u, obj, h.dmg * m);
          if (h.aturde) obj.aturdido = Math.max(obj.aturdido, h.aturde);
          this.fx.push({ tipo: 'impacto', x: obj.x, y: obj.y, t: 0.3 });
        } else {
          const s = this.selloRival(u.equipo);
          if (dist(s, u) < h.alcance + 40) this.danarSello(u, s, alSello);
          else {
            // No llega a nadie: se devuelve lo gastado
            if (h.firma) this.resonancia[u.equipo] = RESONANCIA_MAX;
            else { u.mana += this.coste(u, h); const i = u.carta.habilidades.findIndex((k) => DATA.habilidades[k] === h); if (i >= 0) u.cds[i] = 0.5; }
            this.texto(u.x, u.y - 30, 'Está muy lejos', '#ffd166');
          }
        }
        break;
      }
      case 'taunt': {
        for (const e of this.enemigos(u.equipo)) {
          if (dist(e, u) <= h.radio) { e.provocadoPor = u; e.provocadoT = h.dur; }
        }
        this.fx.push({ tipo: 'onda', x: u.x, y: u.y, radio: h.radio, color: '#e8bd5e', t: 0.6, t0: 0.6 });
        this.texto(u.x, u.y - 40, '¡Venid a por mí!', '#e8bd5e');
        break;
      }
      default:
        break;
    }
  }

  // ===== Daño =====
  danar(autor, obj, multDmg, opts = {}) {
    if (obj.ko) return 0;
    const debil = autor.debil > 0 ? 0.7 : 1;
    // perfora: fracción de la defensa que se ignora (p. ej. el corte de Übel).
    const def = obj.defensa * (obj.defBuff > 0 ? 1.4 : 1) * (1 - (opts.perfora || 0));
    const esc = multEscuela(autor.carta.escuela, obj.carta.escuela);
    let n = autor.poder * multDmg * debil * esc * reduccion(def) * (0.92 + this.rnd() * 0.16);
    n = Math.max(1, Math.round(n));
    obj.vida -= n;
    obj.golpeT = 0.2;
    if (obj.orden?.tipo === 'sello') {
      obj.orden = null;
      obj.objetivo = autor;
      obj.selloCd = SELLO_ESPERA;
      this.texto(obj.x, obj.y - 44, '¡Le cortan el paso!', '#ee6b6b');
    }
    // Un golpe saca de la ocultación.
    if (obj.oculto && n > 6) { obj.oculto = false; obj.cargas = 0; }
    const col = esc > 1 ? '#ffd166' : esc < 1 ? '#9aa3c0' : '#ffffff';
    this.textos.push({ x: obj.x + (this.rnd() - 0.5) * 16, y: obj.y - 26, s: `${n}${esc > 1 ? '!' : ''}`, color: col, n, de: obj.uid });
    if (opts.drena) autor.vida = Math.min(autor.vidaMax, autor.vida + Math.round(n * opts.drena));
    if (obj.vida <= 0) this.ko(obj, autor);
    return n;
  }

  danarSello(autor, sello, multDmg) {
    const caidos = this.unidades.filter((x) => x.equipo === sello.equipo && x.ko).length;
    const n = Math.max(1, Math.round(autor.poder * multDmg * reduccion(sello.defensa) * (autor.debil > 0 ? 0.7 : 1) * SELLO_ABIERTO[Math.min(caidos, SELLO_ABIERTO.length - 1)]));
    sello.vida = Math.max(0, sello.vida - n);
    sello.golpeT = 0.2;
    this.stats[autor.equipo].danoSello += n;
    this.resonancia[autor.equipo] = Math.min(RESONANCIA_MAX, this.resonancia[autor.equipo] + n * 0.06);
    this.textos.push({ x: sello.x, y: sello.y - 40, s: `${n}`, color: '#ffe9a8', n, de: 'sello' + sello.equipo });
    if (sello.vida <= 0 && !this.fin) this.terminar(autor.equipo, 'sello');
  }

  ko(u, autor) {
    u.vida = 0;
    u.ko = true;
    u.oculto = false;
    u.orden = null;
    this.stats[autor.equipo].kos++;
    this.resonancia[autor.equipo] = Math.min(RESONANCIA_MAX, this.resonancia[autor.equipo] + 12);
    this.fx.push({ tipo: 'ko', x: u.x, y: u.y, t: 0.8 });
    this.texto(u.x, u.y - 46, '¡Fuera de combate!', '#ee6b6b');
    for (const x of this.unidades) {
      if (x.provocadoPor === u) x.provocadoPor = null;
      if (x.orden?.objetivo === u) x.orden = null;
      if (x.objetivo === u) x.objetivo = null;
    }
    // Vuelve a su círculo mágico a recuperarse y reaparece al rato.
    u.reaparece = REAPARICION;
    // Si cae todo el grupo a la vez, gana el rival.
    if (!this.fin && this.aliados(u.equipo).length === 0) this.terminar(autor.equipo, 'ko');
  }

  terminar(ganador, motivo) {
    this.fin = { ganador, motivo };
  }

  texto(x, y, s, color = '#ffffff') {
    this.textos.push({ x, y, s, color });
  }

  // ===== Ataque básico =====
  ataqueBasico(u, obj) {
    u.atkT = 1.0 + this.rnd() * 0.25;
    u.mirando = obj.x >= u.x ? 1 : -1;
    if (u.oculto) return; // ocultando maná no ataca
    u.gesto = (u.gesto || 0) + 1;
    const color = DATA.escuelas.escuelas[u.carta.escuela]?.color || '#fff';
    if (u.carta.basico === 'melee') {
      this.fx.push({ tipo: 'tajo', x: obj.x, y: obj.y, t: 0.18 });
      if (obj.sello) this.danarSello(u, obj, 0.6);
      else this.danar(u, obj, 0.6);
    } else {
      const ang = Math.atan2(obj.y - u.y, obj.x - u.x);
      const vel = 520;
      this.proyectiles.push({ x: u.x, y: u.y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, equipo: u.equipo, autor: u, dmg: 0.45, vida: (u.alcance + 60) / vel, radio: 5, color, basico: true });
    }
  }

  // ===== Duelos =====
  buscarDuelo() {
    if (this.dueloCd > 0 || this.duelo) return;
    for (const a of this.aliados('L')) {
      if (a.dueloCd > 0 || a.aturdido > 0) continue;
      for (const b of this.aliados('R')) {
        if (b.dueloCd > 0 || b.aturdido > 0 || dist(a, b) > CONTACTO) continue;
        // Hace falta algo de intención: una orden, un vanguardia o estar cerca de un sello.
        const cercaSello = dist(a, this.sellos.L) < 300 || dist(b, this.sellos.R) < 300;
        if (a.orden || b.orden || a.rol === 'vanguardia' || b.rol === 'vanguardia' || cercaSello) {
          this.abrirDuelo(a, b);
          return;
        }
      }
    }
  }

  abrirDuelo(a, b) {
    const ladoL = [a, ...this.aliados('L').filter((x) => x !== a && dist(x, a) < 140 && x.aturdido <= 0).slice(0, 2)];
    const ladoR = [b, ...this.aliados('R').filter((x) => x !== b && dist(x, b) < 140 && x.aturdido <= 0).slice(0, 2)];
    this.duelo = { L: ladoL, R: ladoR, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tiempo: TIEMPO_DUELO, elegidaL: null, elegidaR: null, resultado: null, habitos: { L: habitos(a, this.rnd), R: habitos(b, this.rnd) } };
    if (this.simular) this.elegirDuelo(eleccionIA(this.duelo.habitos.R, this.rnd));
  }

  fuerzaLado(lado) {
    const lider = lado[0];
    let f = lider.poder * (1 + 0.22 * (lado.length - 1)) * (lider.vida / lider.vidaMax * 0.4 + 0.6);
    if (lider.oculto) f *= 1 + 0.3 * lider.cargas; // el maná escondido sale de golpe
    return f;
  }

  /** El jugador (o la IA en simulación) elige técnica para el lado L. */
  elegirDuelo(tecL) {
    const d = this.duelo;
    if (!d || d.resultado) return;
    const tecR = eleccionDe(d.habitos.R, this.rnd);
    d.elegidaL = tecL;
    d.elegidaR = tecR;
    const fL = this.fuerzaLado(d.L);
    const fR = this.fuerzaLado(d.R);
    const r = resolverDuelo(tecL, tecR);
    d.resultado = r;
    for (const [x] of [d.L, d.R]) { x.oculto = false; x.cargas = 0; }
    if (r === 'empate') {
      this.danar(d.R[0], d.L[0], 0.4);
      this.danar(d.L[0], d.R[0], 0.4);
    } else {
      const ganan = r === 'L' ? d.L : d.R;
      const pierden = r === 'L' ? d.R : d.L;
      const fuerza = (r === 'L' ? fL : fR) / ganan[0].poder;
      this.danar(ganan[0], pierden[0], 0.9 * fuerza);
      for (const p of pierden.slice(1)) this.danar(ganan[0], p, 0.35 * fuerza);
      // Empujón y aturdimiento corto para el perdedor.
      const dir = r === 'L' ? 1 : -1;
      for (const p of pierden) {
        if (p.ko) continue;
        const q = this.dentro({ x: p.x + dir * 70, y: p.y });
        p.x = q.x; p.y = q.y;
        p.aturdido = Math.max(p.aturdido, 0.9);
      }
      this.stats[ganan[0].equipo].duelos++;
      this.resonancia[ganan[0].equipo] = Math.min(RESONANCIA_MAX, this.resonancia[ganan[0].equipo] + 18);
    }
    for (const u of [...d.L, ...d.R]) u.dueloCd = 10;
    this.dueloCd = 20;
    d.mostrar = this.simular ? 0 : 1.9; // tiempo que la escena enseña el resultado
  }

  // ===== Bucle =====
  update(dt) {
    if (this.fin) return;
    // Durante un duelo el campo se congela.
    if (this.duelo) {
      const d = this.duelo;
      if (!d.resultado) {
        d.tiempo -= dt;
        if (d.tiempo <= 0) this.elegirDuelo(TECNICAS[Math.floor(this.rnd() * TECNICAS.length)].id);
      } else {
        d.mostrar -= dt;
        if (d.mostrar <= 0) this.duelo = null;
      }
      return;
    }

    this.t += dt;
    this.restante = Math.max(0, DURACION - this.t);
    this.dueloCd -= dt;
    for (const l of ['L', 'R']) { pensarGrupo(this, l, dt); this.lleno[l] = this.resonancia[l] >= RESONANCIA_MAX ? this.lleno[l] ?? this.t : null; }

    for (const u of this.unidades) {
      if (u.ko) continue;
      for (let i = 0; i < 3; i++) u.cds[i] = Math.max(0, u.cds[i] - dt);
      u.aturdido = Math.max(0, u.aturdido - dt);
      u.lento = Math.max(0, u.lento - dt);
      u.debil = Math.max(0, u.debil - dt);
      u.defBuff = Math.max(0, u.defBuff - dt);
      u.velBuff = Math.max(0, u.velBuff - dt);
      u.dueloCd = Math.max(0, u.dueloCd - dt);
      u.golpeT = Math.max(0, u.golpeT - dt);
      u.selloCd = Math.max(0, u.selloCd - dt);
      u.atkT -= dt;
      if (u.provocadoT > 0) { u.provocadoT -= dt; if (u.provocadoT <= 0) u.provocadoPor = null; }
      // Maná: ocultarlo regenera más rápido y acumula cargas.
      const regen = 3 + u.control * 0.08;
      u.mana = Math.min(u.manaMax, u.mana + regen * (u.oculto ? 2.5 : 1) * dt);
      if (u.oculto) {
        u.cargaT += dt;
        const cada = Math.max(1.4, 3.2 - u.control / 30);
        if (u.cargaT >= cada && u.cargas < 4) { u.cargaT = 0; u.cargas++; }
      }
      if (u.aturdido > 0) continue;
      decidir(this, u, dt);
    }
    for (const u of this.unidades) {
      if (!u.ko || u.reaparece == null) continue;
      u.reaparece -= dt;
      if (u.reaparece <= 0) this.reaparecer(u);
    }
    for (const p of this.pendientes) {
      p.t -= dt;
      if (p.t <= 0) { p.hecho = true; this.entrarRelevo(p.lado, p.slot); }
    }
    this.pendientes = this.pendientes.filter((p) => !p.hecho);
    this.separar();
    this.moverProyectiles(dt);
    this.actualizarAreas(dt);
    for (const b of this.barreras) b.t -= dt;
    this.barreras = this.barreras.filter((b) => b.t > 0);
    for (const s of Object.values(this.sellos)) s.golpeT = Math.max(0, (s.golpeT || 0) - dt);
    for (const f of this.fx) f.t -= dt;
    this.fx = this.fx.filter((f) => f.t > 0);
    this.buscarDuelo();

    if (!this.fin && this.restante <= 0) {
      const pl = this.sellos.L.vida / this.sellos.L.max;
      const pr = this.sellos.R.vida / this.sellos.R.max;
      if (Math.abs(pl - pr) < SELLO_VENTAJA) {
        const kl = this.stats.L.kos, kr = this.stats.R.kos;
        this.terminar(kl === kr ? 'empate' : kl > kr ? 'L' : 'R', 'tiempo');
      } else this.terminar(pl > pr ? 'L' : 'R', 'tiempo');
    }
  }

  /** Mueve una unidad hacia un punto. Devuelve true si ha llegado. */
  mover(u, p, dt, parar = 4) {
    const d = dist(u, p);
    if (d <= parar) return true;
    const v = u.velocidad * (u.lento > 0 ? 0.55 : 1) * (u.velBuff > 0 ? 1.3 : 1);
    const paso = Math.min(d, v * dt);
    u.x += ((p.x - u.x) / d) * paso;
    u.y += ((p.y - u.y) / d) * paso;
    if (Math.abs(p.x - u.x) > 2) u.mirando = p.x > u.x ? 1 : -1;
    return d - paso <= parar;
  }

  separar() {
    const vivos = this.unidades.filter((u) => !u.ko);
    for (let i = 0; i < vivos.length; i++) {
      for (let j = i + 1; j < vivos.length; j++) {
        const a = vivos[i], b = vivos[j];
        const d = dist(a, b);
        const min = a.equipo === b.equipo ? 56 : 42; // que no se tapen
        if (d > 0 && d < min) {
          const e = (min - d) / 2;
          const nx = (a.x - b.x) / d, ny = (a.y - b.y) / d;
          a.x += nx * e; a.y += ny * e; b.x -= nx * e; b.y -= ny * e;
        }
      }
    }
    for (const u of vivos) { const p = this.dentro(u); u.x = p.x; u.y = p.y; }
  }

  moverProyectiles(dt) {
    for (const p of this.proyectiles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vida -= dt;
      // Las barreras enemigas lo paran.
      for (const b of this.barreras) {
        if (b.equipo !== p.equipo && dist(p, b) < b.radio) { p.muerto = true; b.t -= 0.25; this.fx.push({ tipo: 'bloqueo', x: p.x, y: p.y, t: 0.25 }); break; }
      }
      if (p.muerto) continue;
      for (const e of this.enemigos(p.equipo)) {
        if (dist(p, e) < RADIO_UNIDAD + p.radio) {
          this.danar(p.autor, e, p.dmg, { drena: p.drena, perfora: p.perfora });
          if (p.ralentiza) e.lento = Math.max(e.lento, p.ralentiza);
          if (p.aturde) e.aturdido = Math.max(e.aturdido, p.aturde);
          p.muerto = true;
          break;
        }
      }
      if (p.muerto) continue;
      const s = this.selloRival(p.equipo);
      if (dist(p, s) < 28) { this.danarSello(p.autor, s, p.alSello ?? p.dmg); p.muerto = true; }
      if (p.vida <= 0 || p.x < CAMPO.x - 30 || p.x > CAMPO.x + CAMPO.w + 30 || p.y < CAMPO.y - 30 || p.y > CAMPO.y + CAMPO.h + 30) p.muerto = true;
    }
    this.proyectiles = this.proyectiles.filter((p) => !p.muerto);
  }

  actualizarAreas(dt) {
    for (const a of this.areas) {
      a.t -= dt;
      if (a.t > 0) continue;
      a.hecha = true;
      this.fx.push({ tipo: 'explosion', x: a.x, y: a.y, radio: a.radio, color: a.color, t: 0.4, t0: 0.4 });
      for (const e of this.enemigos(a.equipo)) {
        if (dist(a, e) > a.radio + RADIO_UNIDAD) continue;
        if (a.dmg) this.danar(a.autor, e, a.dmg);
        if (a.aturde) e.aturdido = Math.max(e.aturdido, a.aturde);
        if (a.ralentiza) e.lento = Math.max(e.lento, a.ralentiza);
        if (a.debilita) e.debil = Math.max(e.debil, a.debilita);
      }
      const s = this.selloRival(a.equipo);
      if (a.dmg && dist(a, s) < a.radio + 26) this.danarSello(a.autor, s, a.alSello);
    }
    this.areas = this.areas.filter((a) => !a.hecha);
  }
}

export { dist, TEC };
