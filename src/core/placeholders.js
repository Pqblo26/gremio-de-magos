// Sprites provisionales: se generan a partir de una cuadrícula y la paleta 'aspecto'
// de cada personaje. Cuando Pablo ponga un PNG en public/assets/sprites y lo apunte en
// src/data/sprites.json, se usará ese PNG en lugar de esto.

const HUMANO = [
  '...HHHHHH...',
  '..HHHHHHHH..',
  '.HHSSSSSSHH.',
  '.HHSESSESHH.',
  '.HHSSSSSSHH.',
  'HH.SSSSSS.HH',
  'H..RRAARR..H',
  '..RRRAARRR..',
  '.SRRRRRRRRS.',
  '..RRRRRRRR..',
  '..RRRRRRRR..',
  '..RRRRRRRR..',
  '...BB..BB...',
  '...BB..BB...',
];
const ELFO = HUMANO.map((r, i) => (i === 3 ? 'SHHSESSESHHS' : r));
const ENANO = [
  '............',
  '............',
  '...HHHHHH...',
  '..HSSSSSSH..',
  '..HSESSESH..',
  '..HHSSSSHH..',
  '.HHHHHHHHHH.',
  'SRRHHAAHHRRS',
  'SRRRRAARRRRS',
  '.RRRRRRRRRR.',
  '.RRRRRRRRRR.',
  '.RRRRRRRRRR.',
  '..BBB..BBB..',
  '..BBB..BBB..',
];
// Demonio: como un humano pero con cuernos (color K).
const DEMONIO = HUMANO.map((r, i) => (i === 0 ? '.K.HHHHHH.K.' : i === 1 ? '.KHHHHHHHHK.' : r));
const PLANTILLAS = { humano: HUMANO, elfo: ELFO, enano: ENANO, demonio: DEMONIO };

export const SPRITE_W = 12;
export const SPRITE_H = 14;

/** Crea una textura de Phaser con el placeholder de un personaje. */
export function crearPlaceholder(scene, key, aspecto) {
  const grid = PLANTILLAS[aspecto?.plantilla] || HUMANO;
  const tex = scene.textures.createCanvas(key, SPRITE_W, SPRITE_H);
  const ctx = tex.getContext();
  grid.forEach((fila, y) => {
    [...fila].forEach((ch, x) => {
      const color = aspecto?.[ch] || (ch === 'K' ? '#d9cfb8' : null);
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    });
  });
  tex.refresh();
  tex.setFilter(1); // NEAREST: píxeles nítidos
}

/** Cristal del sello (placeholder). */
export function crearSello(scene, key, color) {
  const g = ['....CC....', '...CWWC...', '..CWCCWC..', '.CWCCCCWC.', 'CWCCCCCCWC', 'CCCCCCCCCC', '.CCCCCCCC.', '..CCCCCC..', '...CCCC...', '....CC....'];
  const tex = scene.textures.createCanvas(key, 10, 10);
  const ctx = tex.getContext();
  g.forEach((fila, y) => [...fila].forEach((ch, x) => {
    if (ch === '.') return;
    ctx.fillStyle = ch === 'W' ? '#ffffff' : color;
    ctx.fillRect(x, y, 1, 1);
  }));
  tex.refresh();
  tex.setFilter(1);
}
