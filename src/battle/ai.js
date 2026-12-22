// IA de las unidades. Cada unidad sigue su orden (si el jugador le ha dado una)
// y si no, se comporta según su rol: vanguardia, media o retaguardia.
import { DATA } from '../core/data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const R_SELLO = 26;

/** ¿Esta unidad la maneja la IA por completo (rival, o todo en simulación)? */
function esIA(b, u) {
  return u.equipo === 'R' || b.simular;
}

/** ¿La IA puede lanzar hechizos por esta unidad? */
function hechizosAuto(b, u) {
  if (esIA(b, u)) return true;
  return b.hechizosAuto !== false && b.seleccion !== u;
}

function enemigoMasCercano(b, u, max = Infinity) {
  let mejor = null, md = max;
  for (const e of b.enemigos(u.equipo)) {
    if (!b.visible(e, u)) continue;
    const d = dist(e, u);
    if (d < md) { md = d; mejor = e; }
  }
  return mejor;
}

function elegirObjetivo(b, u) {
  if (u.provocadoPor && !u.provocadoPor.ko) return u.provocadoPor;
  if (u.objetivo && !u.objetivo.ko && b.visible(u.objetivo, u) && dist(u, u.objetivo) < 480) return u.objetivo;
  let obj;
  if (u.rol === 'media') {
    // Los magos prefieren rematar a quien tenga poca vida.
    const cerca = b.enemigos(u.equipo).filter((e) => b.visible(e, u) && dist(e, u) < 460);
    cerca.sort((a, c) => (a.vida / a.vidaMax + dist(a, u) / 900) - (c.vida / c.vidaMax + dist(c, u) / 900));
    obj = cerca[0] || null;
  } else {
    obj = enemigoMasCercano(b, u, u.rol === 'vanguardia' ? 340 : 300);
  }
  u.objetivo = obj;
  return obj;
}

function atacarSiPuede(b, u) {
  if (u.atkT > 0 || u.oculto) return;
  const alc = u.alcance + 6;
  const e = enemigoMasCercano(b, u, alc + 16);
  if (e) return b.ataqueBasico(u, e);
  const s = b.selloRival(u.equipo);
  if (dist(u, s) < alc + R_SELLO) b.ataqueBasico(u, s);
}

function perseguir(b, u, obj, dt) {
  const d = dist(u, obj);
  if (u.carta.basico === 'melee') {
    b.mover(u, obj, dt, u.alcance - 6);
  } else if (d > u.alcance * 0.9) {
    b.mover(u, obj, dt, u.alcance * 0.85);
  } else if (d < u.alcance * 0.45) {
    // Retroceder hacia su lado para mantener la distancia.
    const atras = u.equipo === 'L' ? -1 : 1;
    b.mover(u, b.dentro({ x: u.x + atras * 60, y: u.y + (u.y > obj.y ? 30 : -30) }), dt, 2);
  }
  atacarSiPuede(b, u);
}

function atacarSello(b, u, dt) {
  const s = b.selloRival(u.equipo);
  const alc = u.carta.basico === 'melee' ? u.alcance + R_SELLO - 8 : u.alcance * 0.8;
  b.mover(u, s, dt, alc);
  atacarSiPuede(b, u);
}

// ===== Hechizos de la IA =====
function usarHabilidades(b, u) {
  if (!hechizosAuto(b, u)) return;
  // Firma: la IA la usa en cuanto puede.
  if (esIA(b, u) && b.puedeFirma(u)) {
    const obj = elegirObjetivo(b, u) || b.selloRival(u.equipo);
    b.lanzarFirma(u, { x: obj.x, y: obj.y, unidad: obj.sello ? null : obj });
    return;
  }
  // Ocultando maná: espera a tener cargas o a que alguien se acerque.
  if (u.oculto && u.cargas < 3 && !enemigoMasCercano(b, u, 180)) return;
  if (b.rnd() < 0.55) return;
  const obj = elegirObjetivo(b, u);
  const aliados = b.aliados(u.equipo);
  for (let i = 0; i < 3; i++) {
    if (!b.puedeLanzar(u, i)) continue;
    const id = u.carta.habilidades[i];
    const h = DATA.habilidades[id];
    switch (h.tipo) {
      case 'heal': {
        const herido = aliados.filter((a) => dist(a, u) <= h.alcance && a.vida / a.vidaMax < 0.6).sort((a, c) => a.vida / a.vidaMax - c.vida / c.vidaMax)[0];
        if (herido) return void b.lanzar(u, i, { x: herido.x, y: herido.y, unidad: herido });
        break;
      }
      case 'buff': {
        const n = aliados.filter((a) => dist(a, u) <= h.radio).length;
        if (n >= 2 && enemigoMasCercano(b, u, 360)) return void b.lanzar(u, i, null);
        break;
      }
      case 'taunt': {
        const n = b.enemigos(u.equipo).filter((e) => dist(e, u) <= h.radio).length;
        if (n >= 2 && u.vida / u.vidaMax > 0.4) return void b.lanzar(u, i, null);
        break;
      }
      case 'barrier': {
        // Protege al aliado más amenazado por proyectiles cercanos.
        const amenazado = aliados.find((a) => b.proyectiles.some((p) => p.equipo !== u.equipo && !p.basico && dist(p, a) < 160) || (a.vida / a.vidaMax < 0.45 && enemigoMasCercano(b, a, 260)));
        if (amenazado && dist(amenazado, u) <= h.alcance + 40) return void b.lanzar(u, i, { x: amenazado.x, y: amenazado.y });
        break;
      }
      case 'beam': case 'bolt': case 'area': {
        if (obj && dist(obj, u) <= h.alcance * 0.95) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        const s = b.selloRival(u.equipo);
        if (!obj && dist(s, u) <= h.alcance * 0.9) return void b.lanzar(u, i, { x: s.x, y: s.y });
        break;
      }
      case 'dash': {
        if (obj && dist(obj, u) > 60 && dist(obj, u) <= h.alcance) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        break;
      }
      case 'strike': {
        if (obj && dist(obj, u) <= h.alcance + 10) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        break;
      }
      default: break;
    }
  }
}

function quizaOcultar(b, u) {
  if (!esIA(b, u) || u.oculto || u.rol !== 'media' || u.control < 34) return;
  if (u.mana < u.manaMax * 0.7 && !enemigoMasCercano(b, u, 300) && b.rnd() < 0.25) b.alternarOculto(u);
}

// ===== Comportamiento por rol =====
/** Si nadie defiende el sello rival, media y retaguardia van a por él en vez de perseguir a nadie. */
function contraataque(b, u, dt) {
  if (u.rol === 'vanguardia') return false;
  const s = b.selloRival(u.equipo);
  if (b.enemigos(u.equipo).some((e) => dist(e, s) < 380) || enemigoMasCercano(b, u, 120)) return false;
  atacarSello(b, u, dt);
  return true;
}

function vanguardia(b, u, dt) {
  const propio = b.selloPropio(u.equipo);
  // Defender el sello si hay un enemigo cerca y soy el vanguardia más cercano.
  const amenaza = b.enemigos(u.equipo).find((e) => dist(e, propio) < 280);
  if (amenaza) {
    const vang = b.aliados(u.equipo).filter((a) => a.rol === 'vanguardia');
    const yo = vang.sort((a, c) => dist(a, amenaza) - dist(c, amenaza))[0];
    if (yo === u) return perseguir(b, u, amenaza, dt);
  }
  if (ventaja(b, u) && !enemigoMasCercano(b, u, 90)) return atacarSello(b, u, dt);
  const obj = elegirObjetivo(b, u);
  if (obj) return perseguir(b, u, obj, dt);
  atacarSello(b, u, dt);
}

/** Con ventaja de dos o más, los atacantes van a por el sello expuesto. */
function ventaja(b, u) {
  return b.aliados(u.equipo).length - b.enemigos(u.equipo).length >= 2;
}

function media(b, u, dt) {
  if (ventaja(b, u) && !enemigoMasCercano(b, u, 110)) return atacarSello(b, u, dt);
  const obj = elegirObjetivo(b, u);
  if (obj) return perseguir(b, u, obj, dt);
  // Sin enemigos a la vista: avanza hasta tener el sello rival a tiro.
  atacarSello(b, u, dt);
}

function retaguardia(b, u, dt) {
  const aliados = b.aliados(u.equipo).filter((a) => a !== u);
  const dir = u.equipo === 'L' ? 1 : -1;
  // Se queda detrás del grupo, entre su casa y el centro de los aliados.
  let cx = u.casa.x, cy = u.casa.y;
  if (aliados.length) {
    const mx = aliados.reduce((s, a) => s + a.x, 0) / aliados.length;
    const my = aliados.reduce((s, a) => s + a.y, 0) / aliados.length;
    cx = (u.casa.x + mx) / 2 - dir * 70;
    cy = (u.casa.y + my) / 2;
  }
  const amenaza = enemigoMasCercano(b, u, 130);
  if (amenaza) {
    // Si le atacan de cerca, se aparta.
    b.mover(u, b.dentro({ x: u.x - dir * 80, y: u.y + (u.y > amenaza.y ? 40 : -40) }), dt, 2);
  } else {
    b.mover(u, b.dentro({ x: cx, y: cy }), dt, 10);
  }
  atacarSiPuede(b, u);
}

export function decidir(b, u, dt) {
  u.decisionT -= dt;
  const toca = u.decisionT <= 0;
  if (toca) {
    u.decisionT = 0.45 + b.rnd() * 0.2;
    usarHabilidades(b, u);
    quizaOcultar(b, u);
  }

  const o = u.orden;
  if (o) {
    if (o.tipo === 'camino') {
      const p = o.pts[o.i];
      if (b.mover(u, p, dt, 6)) {
        o.i++;
        if (o.i >= o.pts.length) u.orden = { tipo: 'mantener', x: p.x, y: p.y, t: 4 };
      }
      atacarSiPuede(b, u);
      return;
    }
    if (o.tipo === 'mantener') {
      o.t -= dt;
      if (o.t > 0) {
        const obj = enemigoMasCercano(b, u, u.alcance + 10);
        if (obj && u.carta.basico === 'melee') b.mover(u, obj, dt, u.alcance - 6);
        else b.mover(u, o, dt, 6);
        atacarSiPuede(b, u);
        return;
      }
      u.orden = null;
    } else if (o.tipo === 'presion') {
      o.t -= dt;
      if (o.t > 0 && !o.objetivo.ko) {
        u.objetivo = o.objetivo;
        perseguir(b, u, o.objetivo, dt);
        return;
      }
      u.orden = null;
    } else if (o.tipo === 'sello') {
      o.t -= dt;
      if (o.t > 0) return atacarSello(b, u, dt);
      u.orden = null;
    }
  }

  if (contraataque(b, u, dt)) return;
  if (u.rol === 'vanguardia') vanguardia(b, u, dt);
  else if (u.rol === 'media') media(b, u, dt);
  else retaguardia(b, u, dt);
}
