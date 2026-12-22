import { DATA } from './data.js';
import { boton, panel, texto, HEX, COL } from './ui.js';
import { anosHastaRetiro } from './viaje.js';
import { avisoMejora, formarRelevo, planRelevo, relevo, topeRelevo } from './puebloViaje.js';

export function mostrarRelevos(s, guardar, id = null) {
  const e = s.e;
  const plan = planRelevo(e, id);
  s.capa.removeAll(true);
  s.cabecera(relevo.titulo, `Una formación por era · Hasta nivel ${topeRelevo(e)} en esta era · ${relevo.precioNivel} de oro por nivel · Saldo: ${e.oro} de oro`);
  const linea = (x, y, t, color, ancho = 1100) =>
    s.add2(texto(s, x, y, t, 16, color, { align: 'center', wordWrap: { width: ancho } }).setOrigin(0.5));
  s.add2(panel(s, 640, 156, 1180, 100, COL.panel, COL.oro));
  linea(640, 137, relevo.texto, HEX.tinta);
  const miembro = e.grupo.find(m => m.id === id);
  const retiro = miembro && avisoMejora(miembro);
  linea(640, 174, retiro || 'Conservas la experiencia, los recuerdos y la decisión del encuentro.',
    retiro && anosHastaRetiro(miembro) <= 5 ? HEX.mal : HEX.hielo);
  e.grupo.forEach((m, i) => {
    const x = 50 + (i % 4) * 300, y = 230 + Math.floor(i / 4) * 134;
    const oferta = planRelevo(e, m.id);
    const elegir = oferta ? () => mostrarRelevos(s, guardar, m.id) : null;
    const ficha = s.add2(s.miniMiembro(m, x, y, 280, 88, elegir));
    if (!oferta) ficha.setAlpha(0.5);
    const nota = oferta ? 'Notas de ' + DATA.personajes[oferta.guia].nombre :
      m.nivel >= topeRelevo(e) ? 'Nivel suficiente' : 'Sin recuerdo del mismo rol';
    linea(x + 140, y + 106, nota, m.id === id ? HEX.oro : oferta ? HEX.vida : HEX.tenue, 280);
  });
  if (plan) {
    linea(640, 517, `${DATA.personajes[id].nombre} · Nivel ${plan.desde} · Elige cuánto invertir para confirmar la formación.`, HEX.oro);
    for (let n = 1; n <= plan.niveles; n++) {
      const coste = n * relevo.precioNivel;
      const x = 640 + (n - (plan.niveles + 1) / 2) * 400;
      s.add2(boton(s, x, 567, 384, 46, `Nivel ${plan.desde + n} · Pagar ${coste} de oro`, () => {
        if (!formarRelevo(e, id, n)) return;
        guardar(e);
        s.mostrar();
      }).setActivo(e.oro >= coste));
      linea(x, 612, e.oro >= coste ? `Te quedan ${e.oro - coste} de oro` : `Faltan ${coste - e.oro} de oro`, e.oro >= coste ? HEX.vida : HEX.mal);
    }
  } else {
    linea(640, 550, 'Selecciona un titular o suplente con notas disponibles. También puedes volver al pueblo para reclutar.', HEX.oro);
  }
  s.add2(boton(s, 640, 664, 290, 44, 'Volver al pueblo', () => s.mostrar()));
}
