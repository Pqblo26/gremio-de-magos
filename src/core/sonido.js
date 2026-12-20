// Sonido del juego:
// - efectos sintetizados con Web Audio (golpes, hechizos, menús...),
// - música original por pasos (título, gremio y combate) como respaldo,
// - música en archivos: si public/musica/pistas.json dice que hay un archivo para una pista,
//   suena ese archivo (lo pone el dueño del juego en la carpeta),
// - y la opción de que cada jugador cargue su propia música desde su PC. Esos archivos
//   se guardan solo en su navegador (IndexedDB) y mandan sobre todo lo demás.
// Prioridad: música propia del jugador > archivo de la carpeta > música generada.

const CLAVE = 'gremio_audio';
const PISTAS = ['titulo', 'gremio', 'aldea', 'viaje', 'combate', 'jefe', 'examen', 'victoria', 'derrota'];
export const NOMBRE_PISTA = {
  titulo: 'Pantalla de título', gremio: 'Gremio y menús', aldea: 'Aldea', viaje: 'Viaje al norte', combate: 'Combates por turnos', jefe: 'Jefes demonio',
  examen: 'Examen de magos', victoria: 'Victoria', derrota: 'Derrota',
};
// Si una pista no tiene archivo, qué música generada la sustituye (null = silencio)
const RESPALDO = { titulo: 'titulo', gremio: 'gremio', aldea: 'gremio', viaje: 'titulo', combate: 'combate', jefe: 'combate', examen: 'combate', victoria: null, derrota: null };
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
  if (audioPropio) audioPropio.volume = conf.mudo ? 0 : conf.musica;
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
let audioPropio = null;

export function musica(nombre) {
  if (pista === nombre) return;
  parar();
  pista = nombre;
  if (!nombre) return;
  if (!iniciar() || ctx.state !== 'running') { pendiente = nombre; pista = null; return; }
  buscarArchivo(nombre).then((url) => {
    if (pista !== nombre) return;
    if (url) {
      audioPropio = new Audio(url);
      audioPropio.loop = !SIN_BUCLE.has(nombre);
      audioPropio.volume = conf.mudo ? 0 : conf.musica;
      audioPropio.play().catch(() => {});
      return;
    }
    if (!CANCIONES[RESPALDO[nombre]]) return;
    paso = 0; siguiente = ctx.currentTime + 0.1;
    temporizador = setInterval(programar, 50);
  });
}

function parar() {
  if (temporizador) { clearInterval(temporizador); temporizador = null; }
  if (audioPropio) { audioPropio.pause(); audioPropio = null; }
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
let manifiesto = null;
function leerManifiesto() {
  if (!manifiesto) {
    manifiesto = fetch(`${import.meta.env.BASE_URL}musica/pistas.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return manifiesto;
}
async function archivoCarpeta(nombre) {
  const m = await leerManifiesto();
  const f = m?.[nombre];
  return typeof f === 'string' && f.trim() ? `${import.meta.env.BASE_URL}musica/${encodeURI(f.trim())}` : null;
}
/** Dice si la carpeta del juego trae un archivo para esa pista. */
export async function tieneArchivo(nombre) { return !!(await archivoCarpeta(nombre)); }
async function buscarArchivo(nombre) {
  return (await cargarPropia(nombre)) || (await archivoCarpeta(nombre));
}

// ===================== Música propia (IndexedDB local) =====================
function bd() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('gremio_musica', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pistas');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

const urls = {};
async function cargarPropia(nombre) {
  if (urls[nombre] !== undefined) return urls[nombre];
  try {
    const db = await bd();
    const blob = await new Promise((res) => { const q = db.transaction('pistas').objectStore('pistas').get(nombre); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
    urls[nombre] = blob ? URL.createObjectURL(blob) : null;
  } catch { urls[nombre] = null; }
  return urls[nombre];
}

export async function tienePropia(nombre) { return !!(await cargarPropia(nombre)); }

/** Abre el selector de archivos y guarda la canción elegida para esa pista. */
export function elegirPropia(nombre) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'audio/*';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return resolve(false);
      const db = await bd();
      await new Promise((res) => { const tx = db.transaction('pistas', 'readwrite'); tx.objectStore('pistas').put(f, nombre); tx.oncomplete = res; tx.onerror = res; });
      if (urls[nombre]) URL.revokeObjectURL(urls[nombre]);
      delete urls[nombre];
      if (pista === nombre) { parar(); musica(nombre); }
      resolve(f.name);
    };
    input.click();
  });
}

export async function quitarPropia(nombre) {
  const db = await bd();
  await new Promise((res) => { const tx = db.transaction('pistas', 'readwrite'); tx.objectStore('pistas').delete(nombre); tx.oncomplete = res; tx.onerror = res; });
  if (urls[nombre]) URL.revokeObjectURL(urls[nombre]);
  delete urls[nombre];
  if (pista === nombre) { parar(); musica(nombre); }
}

export { PISTAS };
