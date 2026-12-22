import { pixelar } from './pantalla.js';
import { DATA } from './data.js';

// Cada ficha corresponde a una cuadrícula de 64 px sin margen.
// Los índices empiezan por cero y avanzan de izquierda a derecha por filas.
export function fichaMovimiento(id) {
  const carta = DATA.personajes[id];
  const base = (carta?.origen || 'obra') === 'obra' ? carta?.base : null;
  const clave = DATA.animaciones[id] ? id : base;
  return clave && DATA.animaciones[clave] ? { clave, ...DATA.animaciones[clave] } : null;
}

export function valida(f,w,h) {
  const n = (w/64)*(h/64);
  if (!f?.ruta || !n || w % 64 || h % 64 || (!f.reposo && !f.ataque)) return false;
  return [f.reposo,f.ataque].every(a => a === undefined || (
    Array.isArray(a.cuadros) && a.cuadros.length > 0 && a.cuadros.every(i => Number.isInteger(i) && i >= 0 && i < n) &&
    Number.isFinite(a.fps) && a.fps > 0 && a.fps <= 60
  ));
}

const pendientes = new WeakMap();
function cargar(texturas,f) {
  const k = 'png_mov_' + f.clave;
  if (texturas.exists(k)) return Promise.resolve(k);
  if (!pendientes.has(texturas)) pendientes.set(texturas,new Map());
  const cargas = pendientes.get(texturas);
  if (!cargas.has(k)) {
    const promesa = new Promise(resolve => {
      const png = new Image();
      png.onerror = () => resolve(null);
      png.onload = () => {
        if (!valida(f,png.naturalWidth,png.naturalHeight)) return resolve(null);
        try {
          const t = texturas.addSpriteSheet(k,png,{frameWidth:64,frameHeight:64});
          pixelar(t);
          resolve(k);
        } catch { resolve(null); }
      };
      png.src = new URL(f.ruta,document.baseURI).href;
    }).catch(() => null).finally(() => cargas.delete(k));
    cargas.set(k,promesa);
  }
  return cargas.get(k);
}

export function conectarMovimiento(img,id) {
  const f = fichaMovimiento(id);
  if (!f || !img.texture.key.startsWith('png_')) return;
  const estatica = img.texture.key;
  cargar(img.scene.textures,f).then(key => {
    if (!key || !img.active || !img.scene || img.sinMovimiento) return;
    const anims = img.scene.anims;
    for (const tipo of ['reposo','ataque']) {
      const pista = f[tipo], nombre = key + '_' + tipo;
      if (!pista || anims.exists(nombre)) continue;
      anims.create({ key:nombre, frames:pista.cuadros.map(frame => ({key,frame})),
        frameRate:pista.fps, repeat:tipo === 'reposo' ? -1 : 0 });
    }
    const volver = () => {
      if (!img.active || img.sinMovimiento) return;
      img.anims.timeScale = 1;
      if (f.reposo) img.play(key + '_reposo');
      else img.setTexture(estatica);
    };
    if (f.ataque) {
      img.on('animationcomplete-' + key + '_ataque',volver);
      img.atacar = (velocidad = 1) => {
        if (img.sinMovimiento) return;
        img.anims.timeScale = velocidad;
        img.play(key + '_ataque');
      };
    }
    volver();
  });
}
