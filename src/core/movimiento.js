import { pixelar } from './pantalla.js';
import { DATA } from './data.js';

// Hojas de ataque de los personajes: cuadrícula sin margen, con celdas de 64 px o del tamaño que diga `celda`.
// En cada celda el muñeco de 64 px va centrado y apoyado abajo; lo demás es sitio para la capa y el arma.
// Los índices empiezan por cero y avanzan de izquierda a derecha por filas.
export function fichaMovimiento(id) {
  const carta = DATA.personajes[id];
  const base = (carta?.origen || 'obra') === 'obra' ? carta?.base : null;
  const clave = DATA.animaciones[id] ? id : base;
  return clave && DATA.animaciones[clave] ? { clave, ...DATA.animaciones[clave] } : null;
}

export function valida(f,w,h) {
  const [cw,ch] = f?.celda || [64,64];
  const n = (w/cw)*(h/ch);
  if (!f?.ruta || !n || w % cw || h % ch || (!f.reposo && !f.ataque)) return false;
  return [f.reposo,f.ataque,f.correr].every(a => a === undefined || (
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
          const t = texturas.addSpriteSheet(k,png,{frameWidth:(f.celda || [64])[0],frameHeight:(f.celda || [64,64])[1]});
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
    for (const tipo of ['reposo','ataque','correr']) {
      const pista = f[tipo], nombre = key + '_' + tipo;
      if (!pista || anims.exists(nombre)) continue;
      anims.create({ key:nombre, frames:pista.cuadros.map(frame => ({key,frame})),
        frameRate:pista.fps, repeat:tipo === 'ataque' ? 0 : -1 });
    }
    // El apoyo de los pies no se mueve al pasar del PNG de 64 px a una celda más alta
    const suelo = img.originY, alto = (f.celda || [64,64])[1];
    const enHoja = () => img.setOrigin(0.5,(alto - 64 + 64 * suelo) / alto);
    const quieto = () => {
      if (!img.active || img.sinMovimiento) return;
      img.stop();
      img.anims.timeScale = 1;
      if (f.reposo) { enHoja(); img.play(key + '_reposo'); }
      else if (f.gigante) { img.setTexture(key,0); enHoja(); }
      else img.setTexture(estatica).setOrigin(0.5,suelo);
    };
    const poner = (tipo,velocidad,desde = 0) => {
      if (img.sinMovimiento || !img.active) return;
      enHoja();
      img.anims.timeScale = velocidad;
      img.play({key:key + '_' + tipo,startFrame:desde},tipo === 'correr');
    };
    img.quieto = quieto;
    if (f.gigante) img.altura = 128;
    if (f.correr) img.correr = (velocidad = 1) => poner('correr',velocidad);
    if (f.ataque) {
      const { fps, impacto = 0, cuadros } = f.ataque;
      img.on('animationcomplete-' + key + '_ataque',quieto);
      // Golpe corto: arranca justo antes del impacto y vuelve al reposo enseguida. La animación entera es la Ulti.
      // Devuelve cuánto tarda en llegar el golpe y cuánto dura todo, a velocidad normal.
      let turno = 0;
      img.atacar = (velocidad = 1) => {
        const antes = fps >= 20 ? 4 : 3, desde = Math.max(0,impacto - antes), hasta = Math.min(cuadros.length,impacto + antes), mio = ++turno;
        poner('ataque',velocidad,desde);
        const total = (hasta - desde) * 1000 / fps;
        img.scene?.time.delayedCall(total / velocidad,() => { if (mio === turno && img.active && img.anims?.currentAnim?.key === key + '_ataque') quieto(); });
        return { impacto:(impacto - desde) * 1000 / fps, total };
      };
      img.impacto = impacto;
    }
    quieto();
  });
}
