import { DATA } from './data.js';
import { texto, boton, panel, HEX, COL } from './ui.js';
import { texturaDe, escalar } from './sprites.js';
import { demoraCombate, preparacionActiva } from './campamentoViaje.js';
import { eras, reliquias, limite, hallazgos, alternarReliquia, elegirHistoria, desvio, epilogo } from './historiasViaje.js';

const efecto = id => Object.entries(reliquias[id].extra).map(([k, n]) =>
  `${n > 0 ? '+' : ''}${n} ${k === 'mana' ? 'maná' : k}`).join(' · ');
const nombre = id => DATA.personajes[id].nombre;

export function mostrarHistorias(s, guardar, pagina = s.e.fase === 'fin' ? 'final' : s.e.era) {
  const e = s.e;
  const final = e.fase === 'fin';
  const abrir = destino => mostrarHistorias(s, guardar, destino);
  const linea = (x, y, t, tam = 17, color = HEX.tinta, ancho = 1060) => s.add2(texto(s, x, y, t, tam, color,
    { align: 'center', wordWrap: { width: ancho }, lineSpacing: 3 }).setOrigin(0.5));
  const caja = (x, y, w, h, color = COL.borde) => s.add2(panel(s, x, y, w, h, COL.panel, color));
  const accion = (x, y, w, t, fn, activa = true, marcada = false) =>
    s.add2(boton(s, x, y, w, 44, t, fn, { size: 16, fill: marcada ? COL.elegido : COL.panel2 }).setActivo(activa));
  s.capa.removeAll(true);
  s.cabecera('Historias del camino');
  accion(947, 36, 260, final ? 'Volver al final' : 'Volver al camino', () => s.mostrar());
  eras.forEach((_, i) => accion(133 + i * 156, 100, 146, `Era ${i + 1}`, () => abrir(i), !!e.historias?.[i], pagina === i));
  accion(810, 100, 230, `Reliquias · ${e.equipadas?.length || 0}/${limite}`, () => abrir('reliquias'), true, pagina === 'reliquias');
  if (final) accion(1098, 100, 236, 'Desenlace', () => abrir('final'), true, pagina === 'final');

  if (pagina === 'final') {
    const fin = epilogo(e);
    caja(640, 380, 1160, 434, COL.oro);
    linea(640, 231, fin.titulo, 34, HEX.oro);
    linea(640, 335, fin.texto, 22, HEX.tinta, 950);
    linea(640, 441, `${e.anos} años · ${fin.ayudas} favores · ${fin.victorias} victorias secretas · ${hallazgos(e).length} reliquias`, 18, HEX.hielo);
    const nombres = e.retirados.map(r => nombre(r.id));
    linea(640, 524, nombres.length ? 'En el recuerdo · ' + nombres.slice(-8).join(', ') : 'Nadie se retiró durante el viaje.', 16, HEX.tenue);
    return;
  }
  if (pagina === 'reliquias') {
    const ids = hallazgos(e);
    const llena = e.equipadas?.length >= limite;
    linea(640, 162, final ? 'Reliquias de esta expedición' : 'Los efectos se suman al grupo al combatir. Puedes cambiar las tres reliquias sin gastar oro ni años.', 17, HEX.hielo);
    if (!ids.length) linea(640, 330, 'Resuelve una historia para conseguir tu primera reliquia.');
    ids.forEach((id, i) => {
      const x = 340 + (i % 2) * 600, y = 264 + Math.floor(i / 2) * 157;
      const activa = e.equipadas?.includes(id);
      caja(x, y, 560, 134, activa ? COL.oro : COL.borde);
      linea(x, y - 34, reliquias[id].nombre, 21, HEX.oro);
      linea(x - 100, y + 20, efecto(id), 17, HEX.hielo, 302);
      const etiqueta = final ? (activa ? 'Equipada' : 'Guardada') : activa ? 'Quitar' : llena ? 'Sin hueco' : 'Equipar';
      accion(x + 156, y + 20, 180, etiqueta, () => {
        if (alternarReliquia(e, id)) { guardar(e); abrir(pagina); }
      }, !final && (activa || !llena), activa);
    });
    if (llena && !final) linea(640, 681, 'Quita una reliquia para dejar un hueco libre.', 16, HEX.tenue);
    return;
  }

  const era = eras[pagina], h = e.historias[pagina], suceso = era.sucesos[h.indice];
  const actual = !final && pagina === e.era;
  linea(640, 166, suceso.titulo, 30, HEX.oro);
  linea(1080, 164, `Año ${h.ano}`, 16, HEX.tenue, 210);
  linea(640, 217, suceso.escena, 17, HEX.tinta, 1150);
  h.voces.forEach((id, i) => {
    const x = 340 + i * 600;
    caja(x, 336, 568, 150);
    s.add2(escalar(s.add.image(x - 219, 390, texturaDe(s, id)), 4.5).setOrigin(0.5, 1));
    const retiro = e.retirados.find(r => r.id === id && r.ano >= h.ano);
    linea(x + 44, 292, nombre(id) + (retiro ? ` · Se retiró en el año ${retiro.ano}` : ''), 18, HEX.oro, 408);
    linea(x + 44, 351, suceso.dialogo[i], 16, HEX.tinta, 408);
  });
  if (h.eleccion == null) {
    if (!actual) return linea(640, 530, 'El encuentro quedó atrás.');
    suceso.opciones.forEach(([t], i) => {
      const x = 340 + 600 * i, id = era.premios[i];
      caja(x, 532, 568, 166);
      linea(x, 487, reliquias[id].nombre, 21, HEX.oro);
      linea(x, 523, efecto(id), 16, HEX.vida);
      accion(x, 572, 460, t, () => {
        if (elegirHistoria(e, i)) { guardar(e); abrir(pagina); }
      });
    });
    const destino = e.equipadas?.length >= limite ? 'Sin huecos. La nueva reliquia irá a la colección.' : 'La nueva reliquia se equipará automáticamente.';
    linea(640, 660, 'Una respuesta por era. ' + destino + ' Puedes volver antes de decidir.', 16, HEX.tenue);
    return;
  }
  const premio = era.premios[h.eleccion];
  linea(640, 454, suceso.opciones[h.eleccion][0] + ' · ' + reliquias[premio].nombre, 19, HEX.oro);
  linea(640, 511, suceso.opciones[h.eleccion][1], 18, HEX.tinta);
  const secreto = era.secreto;
  if (h.duelo) {
    linea(640, 620, secreto.nombre + (h.duelo === 'L' ? ' · Victoria · ' + reliquias[secreto.premio].nombre : ' · El paso se cerró.'), 18, HEX.hielo);
  } else if (actual && secreto) {
    linea(640, 586, secreto.pista, 16, HEX.hielo);
    accion(640, 654, 414, 'Investigar el desvío', () => mostrarDesvio(s, guardar), !!desvio(e), true);
  } else if (actual) {
    linea(640, 623, e.aviso?.startsWith(reliquias[premio].nombre) ? e.aviso : 'Puedes consultar tus hallazgos en Reliquias.', 17, HEX.vida);
  }
}

function mostrarDesvio(s, guardar) {
  const e = s.e, o = desvio(e);
  if (!o) return;
  const plan = preparacionActiva(e);
  const premio = eras[e.era].secreto.premio;
  const centro = (y, t, color = HEX.tinta) => s.add2(texto(s, 640, y, t, 18, color, { align: 'center', wordWrap: { width: 1100 } }).setOrigin(0.5));
  s.capa.removeAll(true);
  s.cabecera(o.rival.nombre, 'Jefe secreto · Un solo desafío en esta era. Puedes marcharte y volver antes de vencer al jefe obligatorio.');
  s.add2(panel(s, 640, 268, 1160, 284, COL.panel, COL.oro));
  centro(172, `Nivel rival ${o.rival.nivel} · Intentos disponibles: ${e.intentos}`, HEX.oro);
  o.rival.titulares.forEach((id, i) => {
    const x = 204 + 218 * i;
    s.add2(escalar(s.add.image(x, 331, texturaDe(s, id)), 5).setOrigin(0.5, 1));
    s.add2(texto(s, x, 361, nombre(id), 17, HEX.tinta).setOrigin(0.5));
  });
  centro(452, `Victoria · +1 año · +1 XP por titular · ${reliquias[premio].nombre} (${efecto(premio)})`, HEX.vida);
  const demora = o.anos + demoraCombate(plan);
  centro(498, `Derrota o empate · +${demora} ${demora === 1 ? 'año' : 'años'} · −1 intento${e.intentos === 1 ? ' · Terminará el viaje' : ''}`, HEX.mal);
  centro(554, 'No avanza la ruta ni da oro o cristales.' + (plan ? ` Se consumirá la preparación «${plan.nombre}».` : ''), HEX.tenue);
  s.add2(boton(s, 380, 640, 340, 50, 'Volver a la historia', () => mostrarHistorias(s, guardar)));
  s.add2(boton(s, 900, 640, 340, 50, 'Desafiar al guardián', () => {
    const opcion = desvio(e);
    if (opcion) s.elegirOpcion(opcion);
  }, { fill: 0x3a3218 }));
}
