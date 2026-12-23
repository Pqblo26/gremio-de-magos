// Escenario vivo: vive detrás del lienzo de Phaser y pinta los fondos de pixel art con WebGL
// (el agua se mueve, la hierba se mece, las luces parpadean; admite hora del día y estación)
// y, encima, una capa de partículas a la misma resolución. Todos los menús lo usan mediante
// fondo() (core/fondos.js). La máscara de cada fondo dice qué se mueve: rojo = agua,
// verde = vegetación, azul = telas (valores bajos) o fuego y luces (valores altos).
const VS = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D T,M;uniform vec2 R;uniform float t,noche,oto,inv,pri,tinte;uniform vec3 color;
uniform vec3 luz[24];uniform int nl;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=floor(v*R);vec4 m=texture2D(M,(q+.5)/R);vec2 o=vec2(0.);
 if(m.g>.05)o.x+=floor(.5+sin(t*1.6+q.x*.045+q.y*.05)*2.6*m.g*n(vec2(q.x*.03-t*.5,q.y*.05)));
 if(m.r>.5)o.x+=floor(.5+sin(t*1.8+q.y*.55)*1.25);
 if(m.b>.05&&m.b<.3){float s0=min(1.,mod(q.x,25.)*.12+.3);o.y+=floor(.5+sin(t*4.5-q.x*.42)*1.5*s0);}
 vec2 u=(q+o+.5)/R;vec4 m2=texture2D(M,u);if(m.r>.5&&m2.r<.5)u=(q+.5)/R;
 // Solo ondea la tela: el cielo y las montañas que tiene detrás se quedan quietos
 if(m.b>.05&&m.b<.3&&m.b<.17&&m2.b<.17)u=(q+.5)/R;
 vec3 c=texture2D(T,u).rgb;
 if(m.r>.5){float w=n(vec2(q.x*.09+t*.35,q.y*.5-t*.9));float w2=n(vec2(q.x*.16-t*.5,q.y*.7+t*.3));c+=vec3(.16,.24,.26)*step(.74,w)+vec3(.35,.4,.4)*step(.86,w*.55+w2*.5);}
 // estaciones
 float verde=smoothstep(.012,.045,c.g-c.r)*step(c.b-c.g,.035)*step(m.r,.5);float l=dot(c,vec3(.3,.59,.11));
 float z=n(q*.045);
 vec3 co=mix(vec3(.93,.52,.16),vec3(.78,.24,.14),step(.52,z))*(l*2.1+.05);c=mix(c,co,verde*oto*.9);
 vec3 cp=c*vec3(1.12,1.22,1.)+vec3(.02,.03,.02);cp=mix(cp,vec3(.98,.66,.78)*(l*1.9+.25),step(.6,n(q*.06+9.))*step(.5,h(floor(q/2.)))*.9);c=mix(c,cp,verde*pri);
 float nieve=inv*step(m.r,.5);vec3 ci=vec3(.86,.92,1.)*(l*1.25+.38);c=mix(c,ci,nieve*clamp(verde*.85+smoothstep(.36,.5,l)*.6,0.,.92));if(m.r>.5)c=mix(c,vec3(.62,.8,.9)*(l+.45),inv*.55);
 // hora del día
 vec3 cn=c*mix(vec3(.62,.6,.86),vec3(.24,.32,.62),noche)+vec3(.0,.01,.05)*noche;c=mix(c,cn,min(1.,noche*1.4));
 float ar=max(0.,1.-abs(noche-.42)*3.2);c=mix(c,c*vec3(1.28,.93,.8)+vec3(.07,.02,.03),ar);
 vec3 L=vec3(0.);for(int i=0;i<24;i++){if(i>=nl)break;float d=length((q-luz[i].xy)*vec2(1.,1.25));float f=.88+.12*sin(t*7.+float(i)*2.3)*n(vec2(t*3.,float(i)));L+=vec3(1.,.66,.28)*exp(-d*d/(luz[i].z*luz[i].z))*f;}
 c+=L*(.12+l*1.5)*smoothstep(.25,.7,noche);
 if(m.b>.3){float f=.75+.45*n(vec2(t*2.2+q.x*.02,q.y*.02));c*=f+.15;}
 c=mix(c,color*(l*1.5+.06),tinte);gl_FragColor=vec4(c,1.);}`;

class Escenario {
  constructor() {
    this.caja = document.createElement('div'); this.caja.id = 'escenario'; document.body.prepend(this.caja);
    this.lz = document.createElement('div'); this.lz.className = 'lienzo';
    this.c = document.createElement('canvas'); this.c2 = document.createElement('canvas');
    // Lo que va sujeto al dibujo pero se puede pulsar (rótulos, vecinos) vive por encima de Phaser
    this.pin = document.createElement('div'); this.pin.className = 'pin';
    this.lz.append(this.c, this.c2); this.caja.append(this.lz);
    const g = this.g = this.c.getContext('webgl', { antialias: false });
    if (!g) this.plano = this.c.getContext('2d');
    this.x = this.c2.getContext('2d');
    this.u = { noche: 0, oto: 0, inv: 0, pri: 0, tinte: 0, color: [1, 1, 1] }; this.luces = []; this.p = []; this.clima = null; this.capas = []; this.golpe = 0; this.mx = 0; this.my = 0; this.tx = {};
    if (g) {
      const pr = this.pr = g.createProgram();
      for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); g.attachShader(pr, o); }
      g.linkProgram(pr); g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr); g.useProgram(pr); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      this.loc = (k) => (this.tx[k] ??= g.getUniformLocation(pr, k));
      this.ts = [0, 1].map(() => { const t = g.createTexture(); return t; });
    }
    new ResizeObserver(() => this.medir()).observe(this.caja);
    addEventListener('pointermove', (e) => { this.mx = e.clientX / innerWidth - .5; this.my = e.clientY / innerHeight - .5; });
    this.t0 = performance.now(); this.ult = this.t0;
    const paso = (a) => { this.pintar(a); requestAnimationFrame(paso); }; requestAnimationFrame(paso);
  }
  /** f: imagen del fondo; m: su máscara (o nada). op: clima, noche, oto, inv, pri, luces, ancla, capas. */
  poner(nombre, f, m, op = {}) {
    this.pausa = false; this.caja.style.display = '';
    this.w = f.width; this.h = f.height; this.nom = nombre;
    for (const c of [this.c, this.c2]) { c.width = this.w; c.height = this.h; }
    Object.assign(this.u, { noche: 0, oto: 0, inv: 0, pri: 0, tinte: 0, ancla: undefined }, op); this.luces = op.luces || []; this.clima = op.clima || null; this.p = []; this.capas = op.capas || [];
    const g = this.g;
    if (g) { g.viewport(0, 0, this.w, this.h);[f, m || this.negro()].forEach((im, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.ts[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); }); }
    else this.plano.drawImage(f, 0, 0);
    this.medir();
  }
  apagar() { this.pausa = true; this.capas = []; this.caja.style.display = 'none'; }
  negro() { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillRect(0, 0, 1, 1); return c; }
  medir() {
    if (!this.w) return; const W = this.caja.clientWidth, H = this.caja.clientHeight, k = this.k = Math.max(W / this.w, H / this.h) * 1.015;
    for (const e of [this.lz, this.pin]) { Object.assign(e.style, { width: this.w * k + 'px', height: this.h * k + 'px', left: (W - this.w * k) / 2 + 'px', top: (H - this.h * k) * (this.u.ancla ?? .5) + 'px' }); e.style.setProperty('--k', k + 'px'); }
  }
  pintar(a) {
    if (!this.w || this.pausa) return; const dt = Math.min(.05, (a - this.ult) / 1000); this.ult = a; const t = this.t = (a - this.t0) / 1000, g = this.g, u = this.u;
    if (g) { g.uniform1i(this.loc('T'), 0); g.uniform1i(this.loc('M'), 1); g.uniform2f(this.loc('R'), this.w, this.h); g.uniform1f(this.loc('t'), t); for (const k of ['noche', 'oto', 'inv', 'pri', 'tinte']) g.uniform1f(this.loc(k), u[k]); g.uniform3fv(this.loc('color'), u.color); g.uniform1i(this.loc('nl'), this.luces.length); if (this.luces.length) g.uniform3fv(this.loc('luz[0]'), this.luces.flat()); g.drawArrays(g.TRIANGLES, 0, 3); }
    const r = this.golpe > 0 ? this.golpe : 0; this.golpe = Math.max(0, this.golpe - dt * 2.4);
    const q = Math.round(Math.sin(t * 91) * r * 5), q2 = Math.round(Math.cos(t * 77) * r * 4);
    this.lz.style.transform = this.pin.style.transform = `translate(${(-this.mx * .012 * this.w * this.k * .5 + q * this.k).toFixed(1)}px,${(-this.my * .008 * this.h * this.k * .5 + q2 * this.k).toFixed(1)}px)`;
    const x = this.x; x.clearRect(0, 0, this.w, this.h); CLIMA[this.clima]?.(this, dt);
    for (const c of this.capas) c(x, t, dt, this);
    this.p = this.p.filter((o) => { o.v -= dt; if (o.v <= 0) return false; o.x += o.dx * dt; o.y += o.dy * dt; o.dy += (o.g || 0) * dt; x.globalAlpha = Math.min(1, o.v / (o.f || .4)) * (o.a || 1); x.fillStyle = o.c; const s = o.s || 1; x.fillRect(Math.round(o.x), Math.round(o.y), s, o.s2 || s); return true; }); x.globalAlpha = 1;
  }
  chispa(x, y, n, cs, vel = 60, op = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = vel * (.3 + Math.random()); this.p.push({ x, y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, v: .3 + Math.random() * .6, c: cs[i % cs.length], s: Math.random() < .3 ? 2 : 1, ...op }); } }
}
const R = Math.random, uno = (a) => a[R() * a.length | 0];
const CLIMA = {
  mana(e, dt) { if (R() < dt * 9) e.p.push({ x: R() * e.w, y: e.h * .4 + R() * e.h * .6, dx: 0, dy: -8 - R() * 12, v: 4, f: 1.6, c: uno(['#ffe08a', '#9fd4ff', '#fff']), s: 1 + (R() < .3) }); },
  polvo(e, dt) { if (R() < dt * 5) e.p.push({ x: R() * e.w, y: R() * e.h, dx: (R() - .5) * 5, dy: (R() - .5) * 5, v: 5, f: 2, a: .8, c: uno(['#fff0c0', '#ffe09a']) }); },
  brasas(e, dt) { if (R() < dt * 5) e.p.push({ x: R() * e.w, y: e.h, dx: (R() - .5) * 6, dy: -12 - R() * 14, v: 6, f: 2, c: uno(['#ffb050', '#ffd98a']) }); },
  petalos(e, dt) { if (R() < dt * 9) e.p.push({ x: R() * e.w * 1.2 - 20, y: -4, dx: -14 - R() * 16, dy: 16 + R() * 14, v: 14, c: uno(['#fff', '#cfe6ff', '#8fc4ff', '#ffd9ec']), s: R() < .4 ? 2 : 1 }); for (const o of e.p) o.dx += Math.sin(e.t * 2 + o.y * .1) * .6; },
  meteoros(e, dt) { if (R() < dt * 2.2) { const x = R() * e.w * 1.3, l = 26 + R() * 40; e.capas.push(meteoro(x, -10 + R() * 60, l, e.t)); } e.capas = e.capas.filter((c) => !c.fin); brillo(e, dt, 0, 200); },
  luciernagas(e, dt) { if (R() < dt * 7) e.p.push({ x: R() * e.w, y: e.h * .45 + R() * e.h * .5, dx: (R() - .5) * 8, dy: -4 - R() * 6, v: 4, f: 2, c: uno(['#ffe28a', '#ffd15c', '#fff3c4']) }); },
  nieve(e, dt) { for (let i = 0; i < 3; i++) if (R() < dt * 26) e.p.push({ x: R() * e.w * 1.2, y: -3, dx: -10 - R() * 8, dy: 22 + R() * 22, v: 16, c: '#fff', a: .9, s: R() < .25 ? 2 : 1 }); },
  hojas(e, dt) { if (R() < dt * 12) e.p.push({ x: R() * e.w * 1.2, y: -4, dx: -12 - R() * 18, dy: 14 + R() * 16, v: 16, c: uno(['#e8892f', '#c8452b', '#f2b84b']), s: 2, s2: R() < .5 ? 1 : 2 }); for (const o of e.p) o.dx += Math.sin(e.t * 2 + o.y * .1) * .8; },
  flores(e, dt) { if (R() < dt * 10) e.p.push({ x: R() * e.w * 1.2, y: -4, dx: -10 - R() * 12, dy: 10 + R() * 12, v: 18, c: uno(['#ffb7d5', '#ffd9e8', '#fff']), s: 1 + (R() < .4) }); },
  ascuas(e, dt) { if (R() < dt * 16) e.p.push({ x: R() * e.w, y: e.h, dx: (R() - .5) * 12, dy: -18 - R() * 26, v: 5, f: 2, c: uno(['#ffb35c', '#ff7a3c', '#ffe08a']) }); },
  runas(e, dt) { if (R() < dt * 10) e.p.push({ x: R() * e.w, y: e.h * .5 + R() * e.h * .5, dx: 0, dy: -8 - R() * 14, v: 4, f: 1.6, c: uno(['#7ff7ff', '#4bd8e8', '#d9ffff']), s: 1 + (R() < .3) }); },
  chispas(e, dt) { if (R() < dt * 10) e.p.push({ x: R() * e.w, y: R() * e.h, dx: 0, dy: -5 - R() * 8, v: 3, f: 1.4, c: uno(['#ffe9a8', '#ffc93c', '#fff']) }); },
};
function brillo(e, dt, y0, y1) { if (R() < dt * 14) e.p.push({ x: R() * e.w, y: y0 + R() * (y1 - y0), dx: 0, dy: 0, v: .7, f: .6, c: '#fff' }); }
function meteoro(x, y, l, t0) {
  const f = (c, t) => { const a = (t - t0) * 260, X = x - a, Y = y + a * .62; if (Y > 258 || X < -80) { f.fin = 1; return; } for (let i = 0; i < l; i++) { c.globalAlpha = (1 - i / l) * .95; c.fillStyle = i < 4 ? '#fffbe6' : i < l * .4 ? '#ffe6a0' : '#d9a94e'; const s = i < 3 ? 3 : i < l * .3 ? 2 : 1; c.fillRect(Math.round(X + i), Math.round(Y - i * .62), s, s); } c.globalAlpha = .25; c.fillStyle = '#ffe6a0'; c.fillRect(Math.round(X), Math.round(516 - Y), 6, 1); c.globalAlpha = 1; };
  return f;
}
// Nubes que proyectan sombra, humo de chimeneas y pájaros, para el mapa y la aldea
export const humo = (lista, col = '#e9eef5') => (c, t) => { for (const [i, [x, y]] of lista.entries()) for (let j = 0; j < 6; j++) { const f = (t * .22 + j / 6 + i * .37) % 1; c.globalAlpha = (1 - f) * .55; c.fillStyle = col; const s = 1 + Math.round(f * 4); c.fillRect(Math.round(x + Math.sin(f * 5 + i) * 3 + f * 8), Math.round(y - f * 24), s, s); } c.globalAlpha = 1; };
export const nubes = (n, w, h, al = .16) => { const N = Array.from({ length: n }, (_, i) => ({ x: i * w / n * 1.3, y: (i * 97) % h, s: 30 + (i * 37) % 40 })); return (c, t) => { c.fillStyle = '#0b1430'; c.globalAlpha = al; for (const o of N) { const X = Math.round((o.x + t * 6) % (w + 160) - 120); for (const [a, b, r] of [[0, 0, 1], [.7, .15, .8], [-.6, .2, .7], [.2, -.3, .7]]) { const rr = o.s * r; for (let y = -rr * .45; y < rr * .45; y += 2) { const m = Math.sqrt(1 - (y / (rr * .45)) ** 2) * rr; c.fillRect(Math.round(X + a * o.s - m), Math.round(o.y + b * o.s + y), Math.round(m * 2), 2); } } } c.globalAlpha = 1; }; };
export const pajaros = (w, h) => (c, t) => { c.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const x = Math.round((t * 22 + i * 9 + (i > 4 ? 300 : 0)) % (w + 60) - 30), y = Math.round(h + Math.abs(i % 5 - 2) * 6 + Math.sin(t + i) * 2), a = Math.sin(t * 9 + i) > 0 ? -1 : 1; c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y + a, 1, 1); c.fillRect(x + 1, y + a, 1, 1); c.fillRect(x - 2, y + a, 1, 1); c.fillRect(x + 2, y + a, 1, 1); } };

/** Mariposas que revolotean por la hierba. */
export const mariposas = (n) => { const M = Array.from({ length: n }, () => ({ x: R() * 640, y: 230 + R() * 90, f: R() * 9, c: uno(['#8fd0ff', '#fff', '#ffd9ec']) })); return (c, t, dt) => { for (const m of M) { m.x += Math.sin(t * .7 + m.f) * 14 * dt + 5 * dt; m.y += Math.cos(t * 1.3 + m.f * 2) * 12 * dt; if (m.x > 650) m.x = -8; const a = Math.sin(t * 16 + m.f) > 0, X = Math.round(m.x), Y = Math.round(m.y); c.fillStyle = '#1c2340'; c.fillRect(X, Y, 1, 3); c.fillStyle = m.c; if (a) { c.fillRect(X - 3, Y - 1, 3, 2); c.fillRect(X + 1, Y - 1, 3, 2); c.fillRect(X - 2, Y + 1, 2, 1); c.fillRect(X + 1, Y + 1, 2, 1); } else { c.fillRect(X - 1, Y - 2, 1, 4); c.fillRect(X + 1, Y - 2, 1, 4); } } }; };
/** El reloj de la torre de la aldea marca la hora de verdad. */
export const reloj = (c, t, dt, e) => { const d = new Date(), n = e.u.noche > .5, X = 615, Y = 124; c.fillStyle = n ? '#c9b98a' : '#f1ead2'; for (let y = -7; y <= 7; y++) { const w = Math.round(Math.sqrt(52 - y * y)); c.fillRect(X - w, Y + y, w * 2 + 1, 1); } const ag = (a, l, col, g) => { c.fillStyle = col; for (let i = 0; i <= l; i += .5) c.fillRect(Math.round(X + Math.sin(a) * i), Math.round(Y - Math.cos(a) * i), g, g); }; const m = d.getMinutes() / 60, h = (d.getHours() % 12 + m) / 12; ag(h * 6.283, 5, '#1c1626', 2); ag(m * 6.283, 8, '#7a2c1c', 1); };

let unico = null;
/** El escenario se crea la primera vez que hace falta: solo hay uno en toda la página. */
export const escenario = () => (unico ??= new Escenario());
export const apagarEscenario = () => unico?.apagar();
