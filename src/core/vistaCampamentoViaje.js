import { boton, panel, texto, HEX, COL } from './ui.js';
import { icono } from './iconos.js';
import { preparaciones, prepararCampamento, preparacionActiva, demoraCombate, modsCampamento } from './campamentoViaje.js';
import { mediaCon } from './tarjeta.js';
import { DATA } from './data.js';

export function mostrarCampamento(s, guardar, elegida = preparacionActiva(s.e)) {
  const e = s.e;
  const registro = e.campamentos?.[e.era];
  s.capa.removeAll(true);
  s.cabecera('Campamento', `Año ${e.anos} · ${e.oro} de oro · Una preparación por era. Se consume al terminar el próximo combate, incluso si pierdes o empatas.`);
  const linea = (x, y, t, tam, color, ancho = 340) => s.add2(texto(s, x, y, t, tam, color,
    { align: 'center', wordWrap: { width: ancho }, lineSpacing: 3 }).setOrigin(0.5));
  preparaciones.forEach((o, i) => {
    const x = 240 + 400 * i;
    const activa = registro ? registro.id === o.id : o === elegida;
    s.add2(panel(s, x, 262, 368, 308, COL.panel, activa ? COL.oro : COL.borde));
    s.add2(s.add.image(x, 147, icono(s, o.icono)).setScale(1.5));
    linea(x, 196, o.nombre, 22, HEX.oro);
    linea(x, 254, o.texto, 16, HEX.tinta);
    const efecto = o.extra ? Object.entries(o.extra).map(([k, n]) => `${n > 0 ? '+' : ''}${n} ${k}`).join(' · ')
      : `+${o.xp} XP al grupo · Ahorro de ${demoraCombate()} años al perder`;
    linea(x, 320, efecto, 16, HEX.vida);
    const etiqueta = registro && activa ? (registro.resultado ? 'Utilizada' : 'Preparada') : `${o.nombre} · ${o.oro} oro`;
    s.add2(boton(s, x, 378, 320, 44, etiqueta, () => mostrarCampamento(s, guardar, o), { size: 16 }).setActivo(!registro));
  });
  const antes = modsCampamento(e, null);
  const despues = modsCampamento(e, elegida);
  linea(640, 449, elegida?.extra ? 'Media de los titulares para este combate' : 'Titulares actuales', 18, HEX.oro, 900);
  e.titulares.forEach((id, i) => {
    const x = 168 + 236 * i;
    const media = m => mediaCon(id, m[id].nivel, m[id].extra);
    s.add2(panel(s, x, 511, 220, 76));
    linea(x, 495, DATA.personajes[id].nombre, 16, HEX.tinta, 214);
    linea(x, 525, elegida?.extra ? `${media(antes)} → ${media(despues)}` : `Media ${media(antes)}`, 16, HEX.hielo);
  });
  let aviso = 'Elige una preparación para ver sus efectos. Volver sin confirmar no cuesta oro ni años.';
  if (registro) {
    const resultado = { L: 'Victoria', R: 'Derrota', empate: 'Empate' }[registro.resultado];
    aviso = resultado ? `${resultado} · Gastaste ${registro.coste} de oro en el año ${registro.ano}. Podrás volver a preparar el campamento en otra era.`
      : 'La preparación se conserva si cambias de grupo o haces otra parada antes de luchar.';
  } else if (elegida) aviso = elegida.oro > e.oro ? `Faltan ${elegida.oro - e.oro} de oro.` : `Te quedarán ${e.oro - elegida.oro} de oro. La compra es definitiva y no consume años.`;
  linea(640, 587, aviso, 17, HEX.tinta, 1160);
  s.add2(boton(s, 365, 652, 310, 48, 'Volver al camino', () => s.mostrar()));
  s.add2(boton(s, 915, 652, 340, 48, 'Confirmar preparación', () => {
    if (!prepararCampamento(e, elegida.id)) return;
    guardar(e);
    s.mostrar();
  }).setActivo(!registro && !!elegida && e.oro >= elegida.oro));
}
