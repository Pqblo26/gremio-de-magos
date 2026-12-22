import { texto, boton, panel, COL, HEX } from './ui.js';
import { DATA } from './data.js';
import { texturaDe, escalar } from './sprites.js';

// Reutilizado por la pantalla de resultado y el archivo de la liga.
export function mostrarEstadisticas(s,nombres,stats) {
  const capa = s.add.container(0,0).setDepth(110);
  const add = o => { capa.add(o); return o; };
  const t = (x,y,msg,size = 16,color = HEX.tinta) => add(texto(s,x,y,msg,size,color));
  add(s.add.rectangle(640,360,1280,720,0x080c1a,0.98).setInteractive());
  t(68,29,'Informe de combate',30,HEX.oro);
  const cerrar = () => capa.destroy();
  add(boton(s,1115,51,190,42,'Cerrar informe',cerrar,{size:16}));
  const columnas = [['Daño','dano'],['Sello','sello'],['Curación','cura'],['Protección','escudo'],['Recibido','recibido'],['KO','kos']];
  const maximos = columnas.map(([,k]) => Math.max(...[...stats.L.detalle,...stats.R.detalle].map(r => r[k])));
  for (const [i,lado] of ['L','R'].entries()) {
    const y = 93 + i*266, color = i ? '#ff9c9c' : '#9fc4ff';
    add(panel(s,62,y,1156,250,COL.panel,COL.borde,1,0));
    const nombre = t(88,y+15,nombres[lado],18,color);
    if (nombre.width > 330) nombre.setScale(330/nombre.width);
    columnas.forEach(([label],k) => t(486+130*k,y+28,label,15,HEX.tenue).setOrigin(0.5));
    stats[lado].detalle.forEach((f,j) => {
      const cy = y+69+37*j;
      if (!(j%2)) add(s.add.rectangle(640,cy,1122,36,COL.panel2));
      if (DATA.personajes[f.id]) add(escalar(s.add.image(105,cy,texturaDe(s,f.id)),2.1));
      t(137,cy,DATA.personajes[f.id]?.nombre || f.id,16).setOrigin(0,0.5);
      columnas.forEach(([,k],n) => {
        const destacado = f[k] > 0 && f[k] === maximos[n];
        t(486+130*n,cy,String(f[k]),16,destacado ? HEX.oro : HEX.tinta).setOrigin(0.5);
      });
    });
  }
  t(72,629,'En dorado, los valores más altos. Daño y curación cuentan solo los puntos de vida realmente perdidos o recuperados.',16,HEX.tenue);
  t(72,657,'Protección mide el daño absorbido por las barreras que lanzó cada personaje. El sello se contabiliza aparte.',16,HEX.tenue);
  return capa;
}
