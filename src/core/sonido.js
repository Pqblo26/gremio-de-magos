// Sonido del juego:
// - efectos sintetizados con Web Audio (golpes, hechizos, menús...),
// - música original por pasos (título, gremio y combate) como respaldo,
// - música en archivos: si en public/musica hay un archivo con el nombre de la pista
//   (titulo.mp3, gremio.mp3...), suena ese archivo.
// Prioridad: archivo de la pista > archivo de la pista parecida > música generada.

const CLAVE = 'gremio_audio';
// Si estas pistas no tienen archivo, suena el de otra parecida
const PARECIDA = { torre: 'gremio', semanal: 'gremio', aula: 'gremio', banners: 'gremio', examen_menu: 'gremio' };
// Si una pista no tiene archivo, qué música generada la sustituye (null = silencio)
const RESPALDO = { titulo: 'titulo', gremio: 'gremio', aldea: 'gremio', viaje: 'titulo', torre: 'gremio', semanal: 'gremio', aula: 'gremio', banners: 'gremio', examen_menu: 'gremio', combate: 'combate', jefe: 'combate', examen: 'combate', victoria: null, derrota: null };
// Pistas que no se repiten en bucle
const SIN_BUCLE = new Set(['victoria', 'derrota']);

const conf = Object.assign({ musica: 0.5, efectos: 0.7, mudo: false }, leer());
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } }
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(conf)); } catch { /* nada */ } }

let ctx = null, master = null, busMusica = null, busEfectos = null, ruido = null;

function iniciar() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  busMusica = ctx.createGain(); busMusica.connect(master);
  busEfectos = ctx.createGain(); busEfectos.connect(master);
  // Pequeña reverb para que suene a sala de piedra
  const rev = ctx.createConvolver();
  const len = ctx.sampleRate * 1.6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  rev.buffer = buf;
  const envio = ctx.createGain(); envio.gain.value = 0.22;
  busMusica.connect(envio); busEfectos.connect(envio); envio.connect(rev); rev.connect(master);
  ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  aplicarVolumen();
  return ctx;
}

function aplicarVolumen() {
  if (!ctx) return;
  master.gain.value = conf.mudo ? 0 : 1;
  busMusica.gain.value = conf.musica * 0.55;
  busEfectos.gain.value = conf.efectos * 0.8;
  nivelar();
}

// Los navegadores solo dejan sonar audio tras un gesto del jugador.
for (const ev of ['pointerdown', 'keydown']) {
  window.addEventListener(ev, () => {
    if (!iniciar()) return;
    const seguir = () => { if (pendiente && ctx.state === 'running') { const p = pendiente; pendiente = null; musica(p); } };
    if (ctx.state === 'suspended') ctx.resume().then(seguir).catch(() => {});
    else seguir();
  }, { capture: true });
}

/** ¿Puede sonar ya la música o el navegador espera a que el jugador pulse algo? */
export async function puedeSonar() {
  if (!iniciar()) return true; // sin audio no hay nada que esperar
  if (ctx.state === 'running') return true;
  await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 200))]);
  return ctx.state === 'running';
}

export function opciones() { return { ...conf }; }
export function cambiar(clave, valor) { conf[clave] = valor; guardar(); aplicarVolumen(); }

// ===================== Efectos =====================
function tono(t0, { f = 440, f2 = null, tipo = 'sine', dur = 0.15, vol = 0.3, ataque = 0.005, destino = busEfectos }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(destino);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function soplo(t0, { dur = 0.2, vol = 0.3, desde = 3000, hasta = 300, q = 1, tipo = 'lowpass' }) {
  const s = ctx.createBufferSource(); s.buffer = ruido;
  const fl = ctx.createBiquadFilter(); fl.type = tipo; fl.Q.value = q;
  fl.frequency.setValueAtTime(desde, t0); fl.frequency.exponentialRampToValueAtTime(Math.max(40, hasta), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(busEfectos);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
}

const EFECTOS = {
  menu: (t) => tono(t, { f: 880, tipo: 'triangle', dur: 0.05, vol: 0.12 }),
  ok: (t) => { tono(t, { f: 660, tipo: 'triangle', dur: 0.07, vol: 0.16 }); tono(t + 0.06, { f: 990, tipo: 'triangle', dur: 0.1, vol: 0.16 }); },
  atras: (t) => tono(t, { f: 520, f2: 330, tipo: 'triangle', dur: 0.12, vol: 0.14 }),
  golpe: (t) => { soplo(t, { dur: 0.12, vol: 0.5, desde: 2200, hasta: 200 }); tono(t, { f: 160, f2: 60, tipo: 'square', dur: 0.1, vol: 0.18 }); },
  fuerte: (t) => { soplo(t, { dur: 0.25, vol: 0.6, desde: 3000, hasta: 120 }); tono(t, { f: 120, f2: 40, tipo: 'sawtooth', dur: 0.22, vol: 0.25 }); },
  magia: (t) => { tono(t, { f: 500, f2: 1400, tipo: 'sine', dur: 0.18, vol: 0.18 }); tono(t + 0.03, { f: 750, f2: 2000, tipo: 'triangle', dur: 0.16, vol: 0.1 }); },
  rayo: (t) => { tono(t, { f: 220, f2: 880, tipo: 'sawtooth', dur: 0.25, vol: 0.1 }); soplo(t + 0.15, { dur: 0.4, vol: 0.35, desde: 6000, hasta: 800, tipo: 'bandpass', q: 2 }); tono(t + 0.15, { f: 1200, f2: 300, tipo: 'square', dur: 0.35, vol: 0.08 }); },
  explosion: (t) => { soplo(t, { dur: 0.7, vol: 0.8, desde: 1800, hasta: 60 }); tono(t, { f: 90, f2: 30, tipo: 'sine', dur: 0.6, vol: 0.5 }); },
  cura: (t) => [523, 659, 784, 1047].forEach((f, i) => tono(t + i * 0.06, { f, tipo: 'sine', dur: 0.35, vol: 0.12 })),
  escudo: (t) => { tono(t, { f: 300, f2: 600, tipo: 'triangle', dur: 0.3, vol: 0.16 }); tono(t, { f: 450, f2: 900, tipo: 'sine', dur: 0.3, vol: 0.1 }); },
  ocultar: (t) => tono(t, { f: 700, f2: 200, tipo: 'sine', dur: 0.4, vol: 0.14 }),
  ko: (t) => { tono(t, { f: 400, f2: 80, tipo: 'square', dur: 0.5, vol: 0.14 }); soplo(t + 0.3, { dur: 0.3, vol: 0.3, desde: 800, hasta: 100 }); },
  firma: (t) => { [262, 330, 392, 523, 659].forEach((f, i) => tono(t + i * 0.05, { f, tipo: 'sawtooth', dur: 0.6, vol: 0.07 })); soplo(t, { dur: 0.9, vol: 0.3, desde: 200, hasta: 6000, tipo: 'bandpass', q: 1.5 }); },
  sello: (t) => { tono(t, { f: 1800, f2: 1700, tipo: 'sine', dur: 0.3, vol: 0.12 }); tono(t, { f: 2400, f2: 2300, tipo: 'sine', dur: 0.25, vol: 0.08 }); },
  roto: (t) => { for (let i = 0; i < 8; i++) tono(t + i * 0.03, { f: 1500 + Math.random() * 2500, tipo: 'triangle', dur: 0.2, vol: 0.08 }); soplo(t, { dur: 0.8, vol: 0.5, desde: 8000, hasta: 500, tipo: 'highpass' }); },
  moneda: (t) => { tono(t, { f: 988, tipo: 'square', dur: 0.08, vol: 0.08 }); tono(t + 0.07, { f: 1319, tipo: 'square', dur: 0.2, vol: 0.08 }); },
  construir: (t) => { for (let i = 0; i < 3; i++) { soplo(t + i * 0.14, { dur: 0.08, vol: 0.4, desde: 1500, hasta: 300 }); tono(t + i * 0.14, { f: 200, f2: 120, tipo: 'square', dur: 0.06, vol: 0.12 }); } tono(t + 0.45, { f: 784, tipo: 'triangle', dur: 0.3, vol: 0.14 }); },
  victoria: (t) => [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [988, 0.6], [1047, 0.72]].forEach(([f, d]) => { tono(t + d, { f, tipo: 'square', dur: 0.22, vol: 0.09 }); tono(t + d, { f: f / 2, tipo: 'triangle', dur: 0.25, vol: 0.1 }); }),
  derrota: (t) => [[392, 0], [349, 0.3], [311, 0.6], [262, 0.9]].forEach(([f, d]) => tono(t + d, { f, tipo: 'triangle', dur: 0.4, vol: 0.14 })),
};

export function sfx(nombre) {
  if (!iniciar() || ctx.state !== 'running' || conf.mudo || conf.efectos <= 0) return;
  const fn = EFECTOS[nombre];
  if (fn) fn(ctx.currentTime + 0.01);
}

// ===================== Música =====================
// Composición original en pasos de corchea. Notas en semitonos MIDI; null = silencio.
const N = (s) => s.split(' ').map((x) => (x === '.' ? null : Number(x)));
const CANCIONES = {
  // Lenta y melancólica (re menor dórico), como un viaje que dura mil años.
  titulo: {
    bpm: 76,
    acordes: [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 58, 62], [45, 52, 57, 61]],
    melodia: N('74 . 72 . 69 . . . 72 . 74 . 77 . 76 . 74 . . . 72 . 69 . 67 . 69 . . . 70 . 69 . 67 . 65 . . . 64 . 65 . 67 . 69 . . . . . . .'),
    arpegio: true, lead: 'sine',
  },
  // Tranquila y cálida (fa mayor): el gremio y sus menús.
  gremio: {
    bpm: 96,
    acordes: [[53, 60, 65, 69], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64]],
    melodia: N('77 . 76 . 74 . 72 . 74 . . . 69 . . . 70 . 72 . 74 . 70 . 69 . . . 67 . 69 . 70 . 72 . 74 . 72 . 70 . 69 . 67 . . . 65 . . . . . . .'),
    arpegio: true, lead: 'triangle',
  },
  // Más rápida y con tensión (la menor), para los combates.
  combate: {
    bpm: 138,
    acordes: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]],
    melodia: N('69 . 72 76 . 74 72 . 71 . 72 . 74 . . . 72 . 76 79 . 77 76 . 74 . 72 . 71 . . . 69 . 72 76 . 81 79 . 77 . 76 . 74 . 72 . 71 . 72 . 74 . 76 . . . . . . .'),
    arpegio: true, lead: 'square', bajo: true, percusion: true,
  },
};

let pista = null, pendiente = null, temporizador = null, paso = 0, siguiente = 0;
let audioArchivo = null;
// Fundidos: al cambiar de pista la anterior se apaga poco a poco y la nueva entra despacio. Las que
// se repiten recuerdan por dónde iban, para que el gremio no empiece de cero tras cada batalla.
const FUNDIDO = 700, enFundido = new Map(), porDonde = new Map();
let relojFundido = null;
function fundir(audio, hacia, ms = FUNDIDO) {
  const f = enFundido.get(audio) || { v: hacia ? 0 : 1 };
  enFundido.set(audio, Object.assign(f, { hacia, paso: 40 / ms }));
  relojFundido ??= setInterval(() => {
    for (const [a, x] of enFundido) {
      x.v = x.hacia > x.v ? Math.min(x.hacia, x.v + x.paso) : Math.max(x.hacia, x.v - x.paso);
      if (x.v === 0 && !x.hacia) { a.pause(); enFundido.delete(a); }
      if (x.v === 1 && x.hacia) enFundido.delete(a);
      if (a === audioArchivo || x.v) a.volume = conf.mudo ? 0 : conf.musica * x.v;
    }
    if (!enFundido.size) { clearInterval(relojFundido); relojFundido = null; }
  }, 40);
}
function nivelar() {
  if (audioArchivo) audioArchivo.volume = conf.mudo ? 0 : conf.musica * (enFundido.get(audioArchivo)?.v ?? 1);
}
// Con la pestaña escondida no suena nada; al volver, sigue donde estaba.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { audioArchivo?.pause(); ctx?.suspend().catch(() => {}); return; }
  if (ctx && !pendiente) ctx.resume().catch(() => {});
  if (audioArchivo && !audioArchivo.ended) audioArchivo.play().catch(() => {});
});

export function musica(nombre) {
  if (pista === nombre) return;
  // Si la pista nueva usa el mismo archivo, la canción sigue sin cortarse
  const url = nombre && buscarArchivo(nombre);
  if (url && audioArchivo && url === buscarArchivo(pista)) { pista = nombre; return; }
  parar();
  pista = nombre;
  if (!nombre) return;
  if (!url && (!iniciar() || ctx.state !== 'running')) { pendiente = nombre; pista = null; return; }
  if (url) {
    const audio = audioArchivo = new Audio(bajadas.get(url) || url);
    audio.loop = !SIN_BUCLE.has(nombre);
    if (audio.loop) {
      if (porDonde.has(url)) audio.currentTime = porDonde.get(url);
      audio.volume = 0;
      fundir(audio, 1);
    } else nivelar();
    // Si el archivo no se puede cargar, suena la música generada
    audio.onerror = () => { if (audioArchivo === audio) { audioArchivo = null; generar(nombre); } };
    // Si el navegador aún no deja sonar nada, queda pendiente del primer clic o tecla
    audio.play().then(adelantar).catch((e) => {
      if (e?.name === 'NotAllowedError' && audioArchivo === audio) { audioArchivo = null; pista = null; pendiente = nombre; }
    });
  } else generar(nombre);
}

function generar(nombre) {
  if (!CANCIONES[RESPALDO[nombre]]) return;
  paso = 0; siguiente = ctx.currentTime + 0.1;
  temporizador = setInterval(programar, 50);
}

function parar() {
  if (temporizador) { clearInterval(temporizador); temporizador = null; }
  if (audioArchivo) {
    const a = audioArchivo;
    audioArchivo = null;
    if (a.loop) porDonde.set(buscarArchivo(pista), a.currentTime);
    if (a.paused) enFundido.delete(a); else fundir(a, 0);
  }
  pista = null;
}

function nota(t, midi, dur, tipo, vol) {
  tono(t, { f: 440 * Math.pow(2, (midi - 69) / 12), tipo, dur, vol, ataque: 0.02, destino: busMusica });
}

function programar() {
  const c = CANCIONES[RESPALDO[pista]];
  if (!c || !ctx) return;
  const corchea = 60 / c.bpm / 2;
  while (siguiente < ctx.currentTime + 0.25) {
    const t = siguiente;
    const largo = c.melodia.length;
    const i = paso % largo;
    const compas = Math.floor(paso / 8) % c.acordes.length;
    const acorde = c.acordes[compas];
    // Colchón: el acorde al empezar cada compás
    if (paso % 8 === 0) for (const m of acorde) nota(t, m, corchea * 8, 'sine', 0.035);
    // Arpegio suave
    if (c.arpegio) nota(t, acorde[(paso % 4)] + 12, corchea * 0.9, 'triangle', 0.025);
    // Bajo
    if (c.bajo && paso % 2 === 0) nota(t, acorde[0] - 12, corchea * 1.6, 'triangle', 0.08);
    // Percusión: bombo y caja de ruido
    if (c.percusion) {
      if (paso % 4 === 0) tono(t, { f: 110, f2: 40, tipo: 'sine', dur: 0.12, vol: 0.18, destino: busMusica });
      if (paso % 4 === 2) {
        const s = ctx.createBufferSource(); s.buffer = ruido;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
        s.connect(f); f.connect(g); g.connect(busMusica); s.start(t); s.stop(t + 0.1);
      }
    }
    // Melodía (en la segunda vuelta, una octava arriba a ratos)
    const m = c.melodia[i];
    if (m !== null && m !== undefined) {
      let dur = 1;
      while (c.melodia[(i + dur) % largo] === null && dur < 8) dur++;
      const octava = Math.floor(paso / largo) % 2 && i > largo / 2 ? 12 : 0;
      nota(t, m + octava, corchea * dur * 0.95, c.lead, c.lead === 'square' ? 0.035 : 0.07);
    }
    paso++;
    siguiente += corchea;
  }
}

// ===================== Música de la carpeta public/musica =====================
// La lista { pista: archivo } la prepara vite.config.js mirando qué hay en la carpeta.
const ARCHIVOS = typeof __MUSICA__ === 'undefined' ? {} : __MUSICA__;
function buscarArchivo(nombre) {
  const f = ARCHIVOS[nombre] || ARCHIVOS[PARECIDA[nombre]];
  return f ? `${import.meta.env.BASE_URL}musica/${encodeURIComponent(f)}` : null;
}

// Al sonar la primera canción se descargan las demás de una en una, sin prisa, para que al entrar
// en cada sitio su música empiece al momento. Con el ahorro de datos activado o sin sonido, no.
const bajadas = new Map();
let adelantando = false;
async function adelantar() {
  if (adelantando || conf.mudo || !conf.musica || navigator.connection?.saveData) return;
  adelantando = true;
  await new Promise((r) => setTimeout(r, 3000));
  for (const f of new Set(['gremio', 'aldea', 'combate', 'victoria', 'derrota', ...Object.keys(ARCHIVOS)])) {
    const url = ARCHIVOS[f] && buscarArchivo(f);
    if (!url || bajadas.has(url)) continue;
    try {
      const r = await fetch(url, { priority: 'low' });
      if (r.ok) bajadas.set(url, URL.createObjectURL(await r.blob()));
    } catch { adelantando = false; return; } // sin conexión: se reintenta con la siguiente canción
  }
}
