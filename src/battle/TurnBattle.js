// Batalla 5v5 por turnos (por menús, sin moverse). La usan la liga y la batalla rápida.
// Cada ronda se eligen las acciones de los 10 personajes y se resuelven por velocidad.
// No dibuja nada: la escena (TurnBattleScene) consume this.eventos para animar.
import { DATA, media } from '../core/data.js';
import { multEscuela, reduccion } from './rules.js';
import { CAMPO } from './Battle.js';
import { esApoyo, puedeApoyar } from '../core/auto.js';
import { estilo, preferidos } from '../core/ordenes.js';

const VIDA_MULT = 1.1;
const SELLO_VIDA = 230;
const RESONANCIA_MAX = 100;
export const MAX_RONDAS = 30;
const FILA = { vanguardia: 0, media: 1, retaguardia: 2 };

let uid = 0;

export class TurnBattle {
  /** cfg: { simular, L: { nombre, cartas, formacion, mods, bonus }, R: {...} } */
  constructor(cfg, rnd = Math.random) {
    this.rnd = rnd;
    this.simular = !!cfg.simular;
    this.equipos = { L: cfg.L, R: cfg.R };
    this.unidades = [];
    this.ronda = 1;
    this.resonancia = { L: 0, R: 0 };
    this.stats = { L: { kos: 0, duelos: 0, danoSello: 0 }, R: { kos: 0, duelos: 0, danoSello: 0 } };
    this.fin = null;
    this.eventos = [];
    this.bonus = { L: cfg.L.bonus || {}, R: cfg.R.bonus || {} };
    const cy = CAMPO.y + CAMPO.h / 2;
    this.sellos = {};
    for (const lado of ['L', 'R']) {
      const max = Math.round(SELLO_VIDA * (this.bonus[lado].sello || 1));
      this.sellos[lado] = { sello: true, equipo: lado, x: lado === 'L' ? CAMPO.x + 46 : CAMPO.x + CAMPO.w - 46, y: cy, vida: max, max, defensa: 20 };
      this.crearEquipo(lado, cfg[lado]);
      this.stats[lado].detalle = this.unidades.filter(u => u.equipo === lado).map(u => {
        u.registro = { id:u.id, dano:0, sello:0, cura:0, escudo:0, recibido:0, kos:0 };
        return u.registro;
      });
    }
  }

  crearEquipo(lado, eq) {
    const slots = DATA.formaciones[eq.formacion] || DATA.formaciones['2-2-1'];
    const libres = [...eq.cartas];
    const mods = eq.mods || {};
    const asignados = slots.map((slot) => {
      let i = libres.findIndex((id) => DATA.personajes[id].rol === slot.rol);
      if (i < 0) i = 0;
      return { id: libres.splice(i, 1)[0], slot };
    }).filter((a) => a.id);
    const bases = asignados.map((a) => DATA.personajes[a.id].base);
    for (const { id, slot } of asignados) {
      const m = mods[id] || {};
      const base = DATA.personajes[id];
      const carta = m.habilidades ? { ...base, habilidades: m.habilidades } : base;
      const extra = m.extra || {};
      const s = Object.fromEntries(Object.entries(carta.stats).map(([k, v]) => [k, v + (extra[k] || 0)]));
      const vinculos = DATA.vinculos.filter((v) => (v.a === carta.base && bases.includes(v.b)) || (v.b === carta.base && bases.includes(v.a)));
      const fueraDeRol = carta.rol !== slot.rol;
      const nivel = m.nivel || 0;
      const mult = (fueraDeRol ? 0.9 : 1) * (1 + vinculos.reduce((t, v) => t + 0.06 + (eq.bonus?.lazos?.[v.a + '/' + v.b] || 0), 0)) * (1 + 0.08 * nivel);
      const hx = lado === 'L' ? slot.x : 1 - slot.x;
      this.unidades.push({
        uid: ++uid, id, carta, equipo: lado, rol: slot.rol, fila: FILA[slot.rol], fueraDeRol, vinculos, nivel,
        x: CAMPO.x + hx * CAMPO.w, y: CAMPO.y + slot.y * CAMPO.h,
        vidaMax: Math.round(s.vida * mult * VIDA_MULT), vida: Math.round(s.vida * mult * VIDA_MULT),
        manaMax: s.mana, mana: Math.round(s.mana * 0.6),
        poder: s.poder * mult, defensa: s.defensa * mult, velocidad: s.velocidad, control: s.control,
        media: Math.min(99, Math.round(media(s) * (1 + 0.08 * nivel))),
        cds: [0, 0, 0], aturdido: 0, lento: 0, debil: 0, defBuff: 0, velBuff: 0, escudo: 0, escudoT: 0,
        provocadoPor: null, provocadoT: 0, oculto: false, cargas: 0, defendiendo: false, ko: false,
      });
    }
  }

  // ===== Consultas =====
  aliados(lado) { return this.unidades.filter((u) => u.equipo === lado && !u.ko); }
  enemigos(lado) { return this.unidades.filter((u) => u.equipo !== lado && !u.ko); }
  rival(lado) { return lado === 'L' ? 'R' : 'L'; }
  habilidad(u, acc) { return acc.tipo === 'firma' ? DATA.habilidades[u.carta.firma] : acc.tipo === 'hab' ? DATA.habilidades[u.carta.habilidades[acc.i]] : null; }
  coste(u, h) { return Math.round(h.coste * (this.bonus[u.equipo].coste || 1)); }

  /** ¿Necesita esta acción ir al frente? (cuerpo a cuerpo solo alcanza la primera fila viva). */
  esCuerpoACuerpo(u, acc) {
    if (acc.tipo === 'basico') return u.carta.basico === 'melee';
    const h = this.habilidad(u, acc);
    return h?.tipo === 'strike';
  }

  /** Fila más adelantada con alguien en pie. */
  frente(lado) {
    const vivos = this.aliados(lado);
    return vivos.length ? Math.min(...vivos.map((v) => v.fila)) : null;
  }

  /** El sello solo se puede atacar si su vanguardia ha caído. */
  selloExpuesto(lado) {
    return !this.aliados(lado).some((u) => u.fila === 0);
  }

  /** Objetivos válidos para una acción ofensiva de u. */
  objetivosValidos(u, acc) {
    const lado = this.rival(u.equipo);
    let vivos = this.enemigos(u.equipo);
    if (u.provocadoPor && !u.provocadoPor.ko && u.provocadoT > 0) return [u.provocadoPor];
    const visibles = vivos.filter((e) => !e.oculto);
    if (visibles.length) vivos = visibles;
    if (this.esCuerpoACuerpo(u, acc)) {
      const f = Math.min(...vivos.map((v) => v.fila));
      vivos = vivos.filter((v) => v.fila === f);
    }
    return vivos.concat(this.selloExpuesto(lado) ? [this.sellos[lado]] : []);
  }

  /** ¿La acción apunta a un aliado, a uno mismo o a un enemigo? */
  apunta(u, acc) {
    if (acc.tipo === 'basico') return 'enemigo';
    if (acc.tipo === 'ocultar' || acc.tipo === 'defender') return 'nadie';
    const h = this.habilidad(u, acc);
    if (['heal', 'barrier'].includes(h.tipo)) return h.radio ? 'nadie' : 'aliado';
    if (['buff', 'taunt'].includes(h.tipo)) return 'nadie';
    return 'enemigo';
  }

  puedeUsar(u, acc) {
    if (u.ko) return false;
    if (acc.tipo === 'hab') {
      const h = this.habilidad(u, acc);
      return u.cds[acc.i] <= 0 && u.mana >= this.coste(u, h);
    }
    if (acc.tipo === 'firma') return !!u.carta.firma && this.resonancia[u.equipo] >= RESONANCIA_MAX;
    if (acc.tipo === 'ocultar') return !u.oculto;
    return true;
  }

  // ===== Resolver una ronda =====
  /** acciones: Map uid -> { tipo: 'basico'|'hab'|'firma'|'ocultar'|'defender', i, objetivo } */
  resolverRonda(acciones) {
    if (this.fin) return [];
    this.eventos = [];
    const firmasUsadas = { L: false, R: false };
    const orden = this.unidades.filter((u) => !u.ko).map((u) => {
      const v = u.velocidad * (u.velBuff > 0 ? 1.3 : 1) * (u.lento > 0 ? 0.7 : 1) * (0.9 + this.rnd() * 0.2);
      return { u, v };
    }).sort((a, b) => b.v - a.v).map((x) => x.u);

    for (const u of this.unidades) u.defendiendo = acciones.get(u.uid)?.tipo === 'defender' && !u.aturdido; // quien pierde el turno no se protege

    for (const u of orden) {
      if (this.fin) break;
      if (u.ko) continue;
      let acc = acciones.get(u.uid) || { tipo: 'basico' };
      if (u.aturdido > 0) { u.aturdido--; this.ev({ tipo: 'aturdido', u }); continue; }
      if (acc.tipo === 'firma' && (firmasUsadas[u.equipo] || !this.puedeUsar(u, acc))) acc = { tipo: 'basico', objetivo: acc.objetivo };
      if (acc.tipo === 'hab' && !this.puedeUsar(u, acc)) acc = { tipo: 'basico', objetivo: acc.objetivo };
      if (acc.tipo === 'firma') { firmasUsadas[u.equipo] = true; this.resonancia[u.equipo] = 0; }
      this.ejecutar(u, acc);
    }
    this.finRonda();
    return this.eventos;
  }

  ev(e) { this.eventos.push(e); }

  /** Si el objetivo ya no vale (ha caído, se ha ocultado...), busca otro del mismo tipo. */
  reobjetivo(u, acc) {
    const tipo = this.apunta(u, acc);
    if (tipo === 'enemigo') {
      const validos = this.objetivosValidos(u, acc);
      const o = acc.objetivo;
      if (o && validos.includes(o)) return o;
      const vivos = validos.filter((v) => !v.sello);
      return vivos.length ? vivos[Math.floor(this.rnd() * vivos.length)] : validos[0];
    }
    if (tipo === 'aliado') {
      const o = acc.objetivo;
      if (o && !o.ko && o.equipo === u.equipo) return o;
      return this.aliados(u.equipo).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0];
    }
    return null;
  }

  /** Multiplicador por haber ocultado maná: se gasta al usar un hechizo. */
  liberar(u) {
    if (!u.oculto) return 1;
    const m = 1 + 0.5 * u.cargas;
    u.oculto = false;
    u.cargas = 0;
    this.ev({ tipo: 'liberar', u, m });
    return m;
  }

  ejecutar(u, acc) {
    if (acc.tipo === 'ocultar') {
      u.oculto = true; u.cargas = 0;
      this.ev({ tipo: 'ocultar', u });
      return;
    }
    if (acc.tipo === 'defender') {
      u.mana = Math.min(u.manaMax, u.mana + 10);
      this.ev({ tipo: 'defender', u });
      return;
    }
    const obj = this.reobjetivo(u, acc);
    if (acc.tipo === 'basico') {
      if (!obj) return;
      const m = u.carta.basico === 'melee' ? 0.95 : 0.75;
      const golpes = [this.golpear(u, obj, m)];
      this.ev({ tipo: 'accion', u, nombre: 'Ataque', obj, golpes, estilo: u.carta.basico === 'melee' ? 'golpe' : 'proyectil', color: this.color(u) });
      return;
    }
    const h = this.habilidad(u, acc);
    if (acc.tipo === 'hab') { u.mana -= this.coste(u, h); u.cds[acc.i] = Math.floor(h.cd / 3) + 1; } // cd en segundos -> rondas de espera (cd < 3 s: cada ronda)
    // En tiempo real los hechizos de recarga corta compensaban su poco daño lanzándose a menudo;
    // por turnos cada acción cuenta igual, así que reciben un extra (cd 2 s: +36 %).
    const lib = this.liberar(u) * (1 + 0.12 * Math.max(0, 5 - h.cd));
    const golpes = [];
    const e = { tipo: 'accion', u, nombre: h.nombre, obj, golpes, estilo: h.tipo, color: this.color(u), firma: acc.tipo === 'firma' };
    const extra = { ralentiza: h.ralentiza, debilita: h.debilita, drena: h.drena, perfora: h.perfora, aturde: h.aturde };
    switch (h.tipo) {
      case 'beam': {
        if (!obj) break;
        golpes.push(this.golpear(u, obj, h.dmg * lib, extra));
        // El rayo sigue y alcanza a quien esté detrás (o al sello si está expuesto).
        if (!obj.sello) {
          const detras = this.enemigos(u.equipo).filter((x) => x !== obj && x.fila > obj.fila && !x.oculto)
            .sort((a, b) => Math.abs(a.y - obj.y) - Math.abs(b.y - obj.y))[0];
          if (detras && Math.abs(detras.y - obj.y) < 150) golpes.push(this.golpear(u, detras, h.dmg * lib * 0.7, extra));
          else if (this.selloExpuesto(this.rival(u.equipo)) && h.alcance > 500) golpes.push(this.golpear(u, this.sellos[this.rival(u.equipo)], h.dmg * lib * 0.7));
        }
        break;
      }
      case 'bolt': {
        if (!obj) break;
        const n = h.num || 1;
        if (n === 1) { golpes.push(this.golpear(u, obj, h.dmg * lib, extra)); break; }
        // Varios proyectiles: el primero al objetivo y el resto repartidos.
        const golpesN = Math.min(n, 6), dmg = (h.dmg * n * 0.55 / golpesN) * lib;
        for (let k = 0; k < golpesN; k++) {
          const validos = this.objetivosValidos(u, { tipo: 'hab', i: acc.i }).filter((x) => !x.sello && !x.ko);
          const o = k === 0 && !obj.ko ? obj : validos[Math.floor(this.rnd() * validos.length)];
          if (o) golpes.push(this.golpear(u, o, dmg, extra));
        }
        break;
      }
      case 'area': {
        if (!obj) break;
        const r = (h.radio || 80) * 1.6;
        const centro = obj;
        const afectados = obj.sello ? [obj] : this.enemigos(u.equipo).filter((x) => Math.hypot(x.x - centro.x, x.y - centro.y) <= r);
        for (const x of afectados) golpes.push(this.golpear(u, x, h.dmg * lib * (x === obj ? 1 : 0.75), extra));
        e.radio = r;
        break;
      }
      case 'dash': case 'strike': {
        if (!obj) break;
        golpes.push(this.golpear(u, obj, h.dmg * lib * (h.tipo === 'dash' ? 1.1 : 1), extra));
        break;
      }
      case 'barrier': {
        const objs = h.radio && !obj ? this.aliados(u.equipo) : [obj || u];
        for (const a of objs) { a.escudo = Math.round(u.poder * 2.2 * lib); a.escudoT = 2; a.protector = u.registro; golpes.push({ u: a, escudo: a.escudo }); }
        break;
      }
      case 'heal': {
        const objs = h.radio ? this.aliados(u.equipo) : [obj || u];
        for (const a of objs) {
          const v = Math.round(u.poder * h.heal * lib * (h.radio ? 1.3 : 1.6));
          u.registro.cura += Math.min(v,a.vidaMax-a.vida);
          a.vida = Math.min(a.vidaMax, a.vida + v);
          golpes.push({ u: a, cura: v });
        }
        break;
      }
      case 'buff': {
        for (const a of this.aliados(u.equipo)) {
          if (h.def) a.defBuff = 3;
          if (h.vel) a.velBuff = 3;
          golpes.push({ u: a, buff: h.def ? 'Defensa +' : 'Velocidad +' });
        }
        break;
      }
      case 'taunt': {
        for (const x of this.enemigos(u.equipo)) { x.provocadoPor = u; x.provocadoT = 2; }
        golpes.push({ u, buff: 'Provoca' });
        break;
      }
      default: break;
    }
    this.ev(e);
  }

  color(u) { return DATA.escuelas.escuelas[u.carta.escuela]?.color || '#ffffff'; }

  /** Aplica daño a una unidad o al sello y devuelve el golpe para la animación. */
  golpear(autor, obj, mult, extra = {}) {
    if (obj.sello) {
      const caidos = this.unidades.filter((x) => x.equipo === obj.equipo && x.ko).length;
      const n = Math.max(1, Math.round(autor.poder * mult * reduccion(obj.defensa) * (autor.debil > 0 ? 0.7 : 1) * (1 + 0.35 * caidos)));
      autor.registro.sello += Math.min(obj.vida,n);
      obj.vida = Math.max(0, obj.vida - n);
      this.stats[autor.equipo].danoSello += n;
      this.resonancia[autor.equipo] = Math.min(RESONANCIA_MAX, this.resonancia[autor.equipo] + n * 0.08);
      if (obj.vida <= 0 && !this.fin) this.fin = { ganador: autor.equipo, motivo: 'sello' };
      return { u: obj, n, sello: true };
    }
    if (obj.ko) return { u: obj, n: 0 };
    const esc = multEscuela(autor.carta.escuela, obj.carta.escuela);
    const def = obj.defensa * (obj.defBuff > 0 ? 1.4 : 1) * (obj.defendiendo ? 1.8 : 1) * (1 - (extra.perfora || 0));
    let n = autor.poder * mult * (autor.debil > 0 ? 0.7 : 1) * esc * reduccion(def) * (0.9 + this.rnd() * 0.2);
    n = Math.max(1, Math.round(n));
    let absorbido = 0;
    if (obj.escudo > 0) { absorbido = Math.min(obj.escudo, n); obj.escudo -= absorbido; n -= absorbido; }
    if (absorbido && obj.protector) obj.protector.escudo += absorbido;
    autor.registro.dano += Math.min(n,obj.vida);
    obj.registro.recibido += Math.min(n,obj.vida);
    obj.vida -= n;
    const g = { u: obj, n, esc, absorbido };
    if (obj.oculto && n > 0) { obj.oculto = false; obj.cargas = 0; g.descubre = true; }
    if (extra.drena) {
      const v = Math.min(autor.vidaMax - autor.vida, Math.round(n * extra.drena));
      autor.registro.cura += v; autor.vida += v;
      if (v > 0) { g.drenado = v; g.autor = autor; }
    }
    if (extra.ralentiza) obj.lento = 2;
    if (extra.debilita) obj.debil = 2;
    if (extra.aturde && (extra.aturde >= 1.5 || this.rnd() < 0.5)) { obj.aturdido = 1; g.aturde = true; }
    if (obj.vida <= 0) {
      obj.vida = 0; obj.ko = true; obj.oculto = false;
      this.stats[autor.equipo].kos++;
      autor.registro.kos++;
      this.resonancia[autor.equipo] = Math.min(RESONANCIA_MAX, this.resonancia[autor.equipo] + 12);
      g.ko = true;
      if (!this.aliados(obj.equipo).length && !this.fin) this.fin = { ganador: autor.equipo, motivo: 'ko' };
    }
    return g;
  }

  finRonda() {
    for (const u of this.unidades) {
      if (u.ko) continue;
      const regen = (12 + u.control * 0.15) * (u.oculto ? 2.5 : 1);
      u.mana = Math.min(u.manaMax, u.mana + regen);
      if (u.oculto) u.cargas = Math.min(3, u.cargas + 1);
      u.cds = u.cds.map((c) => Math.max(0, c - 1));
      for (const k of ['lento', 'debil', 'defBuff', 'velBuff', 'provocadoT', 'escudoT']) u[k] = Math.max(0, u[k] - 1);
      if (u.escudoT <= 0) u.escudo = 0;
      u.defendiendo = false;
    }
    for (const l of ['L', 'R']) this.resonancia[l] = Math.min(RESONANCIA_MAX, this.resonancia[l] + 8);
    this.ronda++;
    if (!this.fin && this.ronda > MAX_RONDAS) {
      const salud = (l) => this.aliados(l).reduce((s, u) => s + u.vida / u.vidaMax, 0) + this.sellos[l].vida / this.sellos[l].max;
      const a = salud('L'), b = salud('R');
      this.fin = { ganador: Math.abs(a - b) < 0.05 ? 'empate' : a > b ? 'L' : 'R', motivo: 'tiempo' };
    }
  }

  // ===== IA =====
  /** Elige la acción de una unidad (rival o simulación). */
  decidirIA(u) {
    const mio = this.bonus[u.equipo].auto?.[u.id] || {};
    let papel = mio.papel || 'libre';
    if ((papel === 'cura' || papel === 'cuida') && !puedeApoyar(u.id, u.carta)) papel = 'libre';
    let ritmo = estilo(this.bonus[u.equipo].ordenes);
    if (papel === 'cura') ritmo = { ...ritmo, curar: 0.95, barrera: 0.95 };
    if (papel === 'cuida') ritmo = { ...ritmo, curar: Math.max(0.75, ritmo.curar), barrera: Math.max(0.65, ritmo.barrera) };
    const r = this.rnd;
    const aliados = this.aliados(u.equipo);
    const lado = this.rival(u.equipo);
    if (u.carta.firma && mio.firma !== false && (papel !== 'cura' || esApoyo(u.carta.firma)) && this.puedeUsar(u, { tipo: 'firma' }) && r() < 0.8) {
      const acc = { tipo: 'firma' };
      return { ...acc, objetivo: this.mejorObjetivo(u, acc) };
    }
    const opciones = [];
    u.carta.habilidades.forEach((id, i) => {
      const acc = { tipo: 'hab', i };
      if (!this.puedeUsar(u, acc)) return;
      const h = DATA.habilidades[id];
      if (papel === 'ataca' && (esApoyo(id) || h.tipo === 'taunt')) return;
      if (papel === 'cura' && !esApoyo(id)) return;
      if (h.tipo === 'heal') {
        const herido = aliados.filter((a) => a.vida / a.vidaMax < ritmo.curar).sort((a, b) => a.vida / a.vidaMax - b.vida / b.vidaMax)[0];
        if (herido) opciones.push({ peso: 5, acc: { ...acc, objetivo: herido } });
      } else if (h.tipo === 'barrier') {
        const flojo = aliados.find((a) => a.vida / a.vidaMax < ritmo.barrera && !a.escudo);
        if (flojo) opciones.push({ peso: 3, acc: { ...acc, objetivo: flojo } });
      } else if (h.tipo === 'buff') {
        if (aliados.length >= 3 && r() < (papel === 'cura' ? 0.8 : 0.4)) opciones.push({ peso: 2, acc });
      } else if (h.tipo === 'taunt') {
        if (papel === 'aguanta' ? u.vida / u.vidaMax > 0.3 : u.vida / u.vidaMax > 0.5 && r() < 0.35) opciones.push({ peso: 2, acc });
      } else {
        opciones.push({ peso: 2 + h.dmg, acc: { ...acc, objetivo: this.mejorObjetivo(u, acc) } });
      }
    });
    // Con un papel elegido, ayudar o provocar va antes que cualquier otra cosa
    if (papel === 'cura' || papel === 'cuida' || papel === 'aguanta') {
      const antes = opciones.filter((o) => { const id = u.carta.habilidades[o.acc.i]; return papel === 'aguanta' ? DATA.habilidades[id].tipo === 'taunt' : esApoyo(id); }).sort((a, b) => b.peso - a.peso)[0];
      if (antes) return antes.acc;
      if (papel === 'cura' || (papel === 'aguanta' && u.vida / u.vidaMax < 0.5 && r() < 0.6)) return { tipo: 'defender' };
    }
    if (papel !== 'ataca' && u.rol === 'media' && !u.oculto && u.control >= 34 && u.mana < u.manaMax * 0.4 && r() < 0.3) return { tipo: 'ocultar' };
    if (u.oculto && u.cargas < 2 && r() < 0.6) return { tipo: 'defender' };
    if (opciones.length && r() < ritmo.tecnica) {
      const total = opciones.reduce((s, o) => s + o.peso, 0);
      let x = r() * total;
      for (const o of opciones) { x -= o.peso; if (x <= 0) return o.acc; }
    }
    if (papel !== 'ataca' && u.vida / u.vidaMax < 0.25 && r() < ritmo.defensa) return { tipo: 'defender' };
    const acc = { tipo: 'basico' };
    return { ...acc, objetivo: this.mejorObjetivo(u, acc) || this.sellos[lado] };
  }

  /** Prefiere el sello expuesto, a quien tenga ventaja de escuela y a los heridos. */
  mejorObjetivo(u, acc) {
    const orden = this.bonus[u.equipo].auto?.[u.id]?.objetivo || this.bonus[u.equipo].ordenes?.[u.rol];
    const validos = preferidos(this.objetivosValidos(u, acc),orden);
    if (!validos.length) return null;
    let mejor = null, mp = -Infinity;
    for (const o of validos) {
      let p;
      if (o.sello) p = 1.2 + (1 - o.vida / o.max);
      else p = multEscuela(u.carta.escuela, o.carta.escuela) + (1 - o.vida / o.vidaMax) * 0.8 + (o.rol === 'retaguardia' ? 0.15 : 0);
      p += this.rnd() * 0.3;
      if (p > mp) { mp = p; mejor = o; }
    }
    return mejor;
  }

  /** Acciones de la IA para todo un bando. */
  accionesIA(lado, mapa = new Map()) {
    for (const u of this.aliados(lado)) mapa.set(u.uid, this.decidirIA(u));
    return mapa;
  }
}

// Resuelve la misma secuencia que la escena en «Ver simulación», sin dibujos ni pausas.
// Solo se devuelven números y textos, nunca las unidades ni la cola de animaciones.
export function resolverBatalla(l, r, rnd = Math.random) {
  const bando = g => ({ nombre: g.nombre, cartas: g.titulares, formacion: g.formacion, mods: g.mods, bonus: g.bonus });
  const batalla = new TurnBattle({ simular: true, L: bando(l), R: bando(r) }, rnd);
  while (!batalla.fin && batalla.ronda <= MAX_RONDAS) {
    const acciones = batalla.accionesIA('R');
    batalla.accionesIA('L', acciones);
    batalla.resolverRonda(acciones);
  }
  if (!batalla.fin) throw new Error('El combate excedió el límite de rondas');
  return { ...batalla.fin, stats: batalla.stats, rondas: batalla.ronda - 1 };
}
