import { DATA } from './data.js';
import { boton, panel, texto, HEX } from './ui.js';
import { asignarAprendiz, mentorDe } from './aprendizViaje.js';

export function mostrarAprendices(s, guardar, id = null) {
  const e = s.e;
  const mentor = mentorDe(e, id);
  s.capa.removeAll(true);
  s.cabecera('Aprendiz de viaje', 'Elige a un suplente con un titular de su rol y de mayor nivel. Puedes cambiar de aprendiz o dejar la plaza libre.');
  s.add2(panel(s, 640, 144, 1180, 76));
  const linea = (x, y, t, color, ancho = 1100) => s.add2(texto(s, x, y, t, 16, color,
    { align: 'center', wordWrap: { width: ancho } }).setOrigin(0.5));
  linea(640, 132, 'En cada victoria, el titular de mayor nivel del mismo rol cede 1 XP al aprendiz. A nivel 6 cede XP que perdería.', HEX.tinta);
  linea(640, 159, 'Si el aprendiz pasa a titular o se queda sin mentor, la formación se detiene. No cuesta oro ni años.', HEX.hielo);
  e.grupo.forEach((m, i) => {
    const x = 50 + (i % 4) * 300, y = 206 + Math.floor(i / 4) * 139;
    const guia = mentorDe(e, m.id);
    const elegir = guia ? () => mostrarAprendices(s, guardar, m.id) : null;
    const ficha = s.add2(s.miniMiembro(m, x, y, 280, 88, elegir));
    if (!guia) ficha.setAlpha(0.55);
    const nota = guia ? 'Mentor: ' + DATA.personajes[guia.id].nombre : e.titulares.includes(m.id) ? 'Titular' : 'Sin mentor de mayor nivel';
    linea(x + 140, y + 108, nota, m.id === id ? HEX.oro : guia ? HEX.vida : HEX.tenue, 280);
  });
  const nombre = e.aprendiz ? DATA.personajes[e.aprendiz].nombre : 'Plaza libre';
  linea(640, 516, mentor ? `${DATA.personajes[mentor.id].nombre} → ${DATA.personajes[id].nombre} · 1 XP por victoria` : `Aprendiz actual · ${nombre}`, HEX.oro);
  const volver = () => { guardar(e); s.mostrar(); };
  s.add2(boton(s, 256, 606, 290, 48, 'Volver al grupo', () => s.mostrar()));
  s.add2(boton(s, 640, 606, 290, 48, 'Dejar la plaza libre', () => { delete e.aprendiz; volver(); }).setActivo(!!e.aprendiz));
  s.add2(boton(s, 1024, 606, 290, 48, 'Asignar aprendiz', () => {
    if (asignarAprendiz(e, id)) volver();
  }).setActivo(!!mentor));
}
