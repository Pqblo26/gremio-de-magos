// IA de la batalla campal (Examen y Viaje en tiempo real).
// Primero piensa el grupo: un plan (avanzar, aguantar o ir al sello), una línea de frente común y un rival al que
// ir todos a la vez. Después cada uno hace su papel sin separarse de esa línea: la vanguardia delante, los magos
// detrás a su distancia y la retaguardia cubriendo al más herido. Las órdenes del jugador mandan siempre.
import { DATA } from '../core/data.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R_SELLO = 26;
const APOYO = new Set(['heal', 'barrier', 'buff']);

/** ¿Esta unidad la maneja la IA por completo (rival, o todo en simulación)? */
const esIA = (b, u) => u.equipo === 'R' || b.simular;
/** ¿La IA puede lanzar hechizos por esta unidad? */
const hechizosAuto = (b, u) => esIA(b, u) || b.hechizosAuto !== false;
const vida = (u) => u.vida / u.vidaMax;
const apoya = (u) => u.carta.habilidades.some((h) => APOYO.has(DATA.habilidades[h]?.tipo));

function masCercano(b, u, max = Infinity, desde = u) {
  let mejor = null, md = max;
  for (const e of b.enemigos(u.equipo)) {
    if (!b.visible(e, u)) continue;
    const d = dist(e, desde);
    if (d < md) { md = d; mejor = e; }
  }
  return mejor;
}

// ===== El grupo =====
/** Decide el plan, el rival al que ir y mueve la línea de frente. Se llama una vez por equipo y paso. */
export function pensarGrupo(b, lado, dt) {
  const g = b.grupos[lado], yo = b.aliados(lado), ellos = b.enemigos(lado), dir = lado === 'L' ? 1 : -1;
  const mio = b.selloPropio(lado), suyo = b.selloRival(lado);
  g.t -= dt;
  if (g.t <= 0) {
    g.t = 0.4;
    const dif = yo.length - ellos.length;
    g.plan = g.orden || (dif >= 2 || ellos.length <= 1 ? 'sello' : dif <= -2 ? 'aguantar' : 'avanzar');
    if (g.fijo?.ko) g.fijo = null;
    // Todos a por el mismo: el que esté a mano y más tocado. Cambiar de idea cuesta, para no ir dando bandazos.
    const nota = (e) => vida(e) + dist(e, g) / 480 - (e === g.foco ? 0.2 : 0) - (e.rol === 'retaguardia' ? 0.08 : 0);
    const a = ellos.filter((e) => !e.oculto && dist(e, g) < 460).sort((p, q) => nota(p) - nota(q));
    g.foco = g.fijo || a[0] || null;
  }
  // La línea de frente se queda a un paso del rival más adelantado
  const frente = ellos.filter((e) => !e.oculto).reduce((m, e) => (m === null || (e.x - m) * dir < 0 ? e.x : m), null);
  let x = g.plan === 'sello' ? suyo.x - dir * 120 : g.plan === 'aguantar' ? mio.x + dir * 250 : (frente ?? suyo.x) - dir * 110;
  x = dir > 0 ? clamp(x, mio.x + 150, suyo.x - 120) : clamp(x, suyo.x + 120, mio.x - 150);
  const atras = (x - g.x) * dir < 0, paso = (atras ? 95 : 62) * dt;
  g.x += clamp(x - g.x, -paso, paso);
  const cerca = ellos.filter((e) => Math.abs(e.x - g.x) < 320), y = cerca.length ? cerca.reduce((s, e) => s + e.y, 0) / cerca.length : mio.y;
  g.y += clamp(clamp(y, mio.y - 110, mio.y + 110) - g.y, -40 * dt, 40 * dt);
}

/** El sitio de cada uno en la formación, alrededor de la línea de frente. */
function sitio(b, u) {
  const g = b.grupos[u.equipo], dir = u.equipo === 'L' ? 1 : -1;
  const dx = u.rol === 'vanguardia' ? 40 : u.rol === 'media' ? -85 : -165;
  return b.dentro({ x: g.x + dir * dx, y: g.y + (u.slot.y - 0.5) * 390 });
}

// ===== Pelear =====
function atacarSiPuede(b, u, obj) {
  if (u.atkT > 0 || u.oculto) return;
  const alc = u.alcance + 22;
  const e = obj && !obj.sello && dist(u, obj) < alc ? obj : masCercano(b, u, alc);
  if (e) return b.ataqueBasico(u, e);
  const s = b.selloRival(u.equipo);
  if (dist(u, s) < u.alcance + 6 + R_SELLO) b.ataqueBasico(u, s);
}

function perseguir(b, u, obj, dt) {
  if (u.carta.basico === 'melee') {
    // Cada uno le entra por su lado, para rodearlo en vez de amontonarse
    const a = (u.slot.y - 0.5) * 2.4, dir = u.equipo === 'L' ? -1 : 1, r = Math.min(46, u.alcance - 4);
    if (dist(u, obj) > u.alcance - 2 || dist(u, obj) < 40) b.mover(u, b.dentro({ x: obj.x + dir * Math.cos(a) * r, y: obj.y + Math.sin(a) * r }), dt, 3);
  } else if (dist(u, obj) > u.alcance * 0.9) b.mover(u, obj, dt, u.alcance * 0.85);
  atacarSiPuede(b, u, obj);
}

function atacarSello(b, u, dt) {
  const s = b.selloRival(u.equipo);
  b.mover(u, s, dt, u.carta.basico === 'melee' ? u.alcance + R_SELLO - 8 : u.alcance * 0.8);
  atacarSiPuede(b, u, s);
}

/** Alguien está pegando a nuestro sello: van los dos que estén más cerca. */
function defensa(b, u) {
  const propio = b.selloPropio(u.equipo);
  const intruso = b.enemigos(u.equipo).filter((e) => dist(e, propio) < 190).sort((p, q) => dist(p, propio) - dist(q, propio))[0];
  if (!intruso) return null;
  const van = b.aliados(u.equipo).filter((a) => a.rol !== 'retaguardia').sort((p, q) => dist(p, intruso) - dist(q, intruso)).slice(0, 2);
  return van.includes(u) ? intruso : null;
}

function cuerpoACuerpo(b, u, dt) {
  const g = b.grupos[u.equipo], p = sitio(b, u), correa = g.plan === 'aguantar' ? 170 : 240;
  const vale = (e, k = 1) => e && !e.ko && b.visible(e, u) && Math.min(dist(e, p), dist(e, u) * 1.4) < correa * k;
  if (g.fijo && vale(g.fijo, 1.8)) u.objetivo = g.fijo;
  else if (!vale(u.objetivo, 1.25) || u.objT <= 0) {
    // Se reparten: cada compañero que ya va a por uno lo hace menos apetecible, salvo que sea el elegido
    const nota = (e) => dist(e, u) - (e === g.foco ? 90 : 0) + 45 * b.aliados(u.equipo).filter((a) => a !== u && a.carta.basico === 'melee' && a.objetivo === e).length;
    u.objetivo = b.enemigos(u.equipo).filter((e) => vale(e)).sort((q, r) => nota(q) - nota(r))[0] || null;
    u.objT = 2.2;
  }
  if (g.plan === 'sello' && !masCercano(b, u, 120)) return atacarSello(b, u, dt);
  if (u.objetivo) return perseguir(b, u, u.objetivo, dt);
  b.mover(u, p, dt, 14);
  atacarSiPuede(b, u);
}

function aDistancia(b, u, dt) {
  const g = b.grupos[u.equipo], dir = u.equipo === 'L' ? 1 : -1, p = sitio(b, u);
  // La retaguardia que cura se acerca por detrás a quien peor esté
  if (u.rol === 'retaguardia' && apoya(u)) {
    const mal = b.aliados(u.equipo).filter((a) => a !== u && vida(a) < 0.7).sort((q, r) => vida(q) - vida(r))[0];
    if (mal && dist(mal, u) > 150) Object.assign(p, b.dentro({ x: mal.x - dir * 90, y: mal.y }));
  }
  const encima = masCercano(b, u, 95);
  const obj = (u.objetivo = g.foco && dist(g.foco, u) < u.alcance * 1.1 ? g.foco : masCercano(b, u, u.alcance + 16));
  if (encima) {
    // Se aparta en diagonal hacia los suyos sin dejar de disparar
    const l = dist(encima, u) || 1;
    b.mover(u, b.dentro({ x: u.x + ((u.x - encima.x) / l) * 50 - dir * 35, y: u.y + ((u.y - encima.y) / l || 1) * 45 }), dt, 2);
  } else if (g.plan === 'sello' && !obj) return atacarSello(b, u, dt);
  else if (obj && dist(u, p) < 130) { /* bien colocado: quieto y a disparar */ } else if (g.foco && !obj && u.rol === 'media' && (g.x - u.x) * dir > -20) b.mover(u, g.foco, dt, u.alcance * 0.9);
  else b.mover(u, p, dt, 14);
  atacarSiPuede(b, u, obj);
}

// ===== Hechizos =====
/** El mejor sitio para un hechizo con radio: donde pille a más, y mejor si está el elegido. */
function mejorBlanco(b, u, alcance, radio) {
  const g = b.grupos[u.equipo], todos = b.enemigos(u.equipo).filter((e) => b.visible(e, u) && dist(e, u) <= alcance);
  const nota = (e) => todos.filter((x) => dist(x, e) < radio).length + (e === g.foco ? 0.9 : 0) + (1 - vida(e)) * 0.6;
  return todos.sort((p, q) => nota(q) - nota(p))[0] || null;
}

function usarHabilidades(b, u) {
  if (!hechizosAuto(b, u)) return;
  const aliados = b.aliados(u.equipo), g = b.grupos[u.equipo];
  if (b.puedeFirma(u) && (esIA(b, u) || b.t - (b.lleno?.[u.equipo] ?? b.t) > 7)) {
    const h = DATA.habilidades[u.carta.firma];
    if (h.tipo === 'heal' || h.tipo === 'buff' || h.tipo === 'barrier') {
      const mal = aliados.filter((a) => vida(a) < 0.6).sort((p, q) => vida(p) - vida(q));
      if (mal.length >= 2) return void b.lanzarFirma(u, { x: mal[0].x, y: mal[0].y, unidad: mal[0] });
    } else {
      const obj = mejorBlanco(b, u, (h.alcance || 200) * 0.95, h.radio || 90);
      if (obj && (vida(obj) < 0.6 || b.enemigos(u.equipo).filter((e) => dist(e, obj) < (h.radio || 90)).length > 1 || b.t - (b.lleno?.[u.equipo] ?? b.t) > 5)) return void b.lanzarFirma(u, { x: obj.x, y: obj.y, unidad: obj });
    }
  }
  // Ocultando maná: espera a tener cargas o a que alguien se acerque.
  if (u.oculto && u.cargas < 3 && !masCercano(b, u, 180)) return;
  if (b.rnd() < 0.2) return; // un respiro, para que no lancen todos a la vez
  for (let i = 0; i < 3; i++) {
    if (!b.puedeLanzar(u, i)) continue;
    const h = DATA.habilidades[u.carta.habilidades[i]];
    switch (h.tipo) {
      case 'heal': {
        const mal = aliados.filter((a) => dist(a, u) <= (h.radio || h.alcance) && vida(a) < 0.68).sort((p, q) => vida(p) - vida(q))[0];
        if (mal) return void b.lanzar(u, i, { x: mal.x, y: mal.y, unidad: mal });
        break;
      }
      case 'buff':
        if (aliados.filter((a) => dist(a, u) <= h.radio).length >= Math.min(3, aliados.length) && aliados.length > 1 && masCercano(b, u, 330)) return void b.lanzar(u, i, null);
        break;
      case 'taunt':
        if (vida(u) > 0.45 && b.enemigos(u.equipo).filter((e) => dist(e, u) <= h.radio).length >= 2) return void b.lanzar(u, i, null);
        break;
      case 'barrier': {
        // Protege a quien le venga encima un hechizo o esté tocado y con alguien cerca
        const mal = aliados.filter((a) => dist(a, u) <= h.alcance + 40 && !b.barreras.some((x) => x.equipo === u.equipo && dist(x, a) < x.radio))
          .find((a) => b.proyectiles.some((p) => p.equipo !== u.equipo && !p.basico && dist(p, a) < 170) || b.areas.some((x) => x.equipo !== u.equipo && dist(x, a) < x.radio) || (vida(a) < 0.5 && masCercano(b, u, 240, a)));
        if (mal) return void b.lanzar(u, i, { x: mal.x, y: mal.y });
        break;
      }
      case 'beam': case 'bolt': case 'area': {
        const obj = mejorBlanco(b, u, h.alcance * 0.95, h.tipo === 'area' ? h.radio : 60);
        if (obj) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        const s = b.selloRival(u.equipo);
        if (g.plan === 'sello' && dist(s, u) <= h.alcance * 0.9) return void b.lanzar(u, i, { x: s.x, y: s.y });
        break;
      }
      case 'dash': {
        // Nadie se lanza solo contra todo el grupo rival
        const obj = u.objetivo;
        if (obj && !obj.ko && dist(obj, u) > 60 && dist(obj, u) <= h.alcance && dist(obj, g) < 280) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        break;
      }
      case 'strike': {
        const obj = u.objetivo && dist(u.objetivo, u) <= h.alcance + 10 ? u.objetivo : masCercano(b, u, h.alcance + 10);
        if (obj && !obj.ko) return void b.lanzar(u, i, { x: obj.x, y: obj.y, unidad: obj });
        break;
      }
      default: break;
    }
  }
}

function quizaOcultar(b, u) {
  if (!esIA(b, u) || u.oculto || u.rol !== 'media' || u.control < 34) return;
  if (u.mana < u.manaMax * 0.7 && !masCercano(b, u, 300) && b.rnd() < 0.25) b.alternarOculto(u);
}

export function decidir(b, u, dt) {
  u.decisionT -= dt;
  u.objT = (u.objT || 0) - dt;
  if (u.decisionT <= 0) {
    u.decisionT = 0.4 + b.rnd() * 0.25;
    usarHabilidades(b, u);
    quizaOcultar(b, u);
  }
  if (u.provocadoPor && !u.provocadoPor.ko && !u.orden) return perseguir(b, u, u.provocadoPor, dt);

  // Órdenes sueltas del jugador
  const o = u.orden;
  if (o) {
    if (o.tipo === 'camino') {
      const p = o.pts[o.i];
      if (b.mover(u, p, dt, 6)) {
        o.i++;
        if (o.i >= o.pts.length) u.orden = { tipo: 'mantener', x: p.x, y: p.y, t: 6 };
      }
      return atacarSiPuede(b, u);
    }
    o.t -= dt;
    if (o.t <= 0 || o.objetivo?.ko) u.orden = null;
    else if (o.tipo === 'mantener') {
      const obj = masCercano(b, u, u.alcance + 10);
      if (obj && u.carta.basico === 'melee') b.mover(u, obj, dt, u.alcance - 6); else b.mover(u, o, dt, 6);
      return atacarSiPuede(b, u);
    } else if (o.tipo === 'presion') { u.objetivo = o.objetivo; return perseguir(b, u, o.objetivo, dt); } else if (o.tipo === 'sello') return atacarSello(b, u, dt);
  }

  const intruso = defensa(b, u);
  if (intruso) return perseguir(b, u, intruso, dt);
  if (u.carta.basico === 'melee') cuerpoACuerpo(b, u, dt); else aDistancia(b, u, dt);
}
