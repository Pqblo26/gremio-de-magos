// Modo Examen de magos: elegir inicial, draft de 4 compañeros y cinco pruebas seguidas.
// Entre pruebas se elige una recompensa: fichar, entrenar o copiar un hechizo del rival.
// El equipo se guarda durante el examen. El récord y los diplomas se conservan entre partidas.
import Phaser from 'phaser';
import { volverAldea } from '../core/salida.js';
import { mostrarGuia } from '../core/guiaExamen.js';
import { MAX_PLANTEL, conservarOfertas, compararFichaje, fichar, tecnicas, reserva, compararCopia, copiar } from '../core/recompensasExamen.js';
import { resolverEnsayo, practicaActiva, analizarEquipo, compararPuestos } from '../core/tacticaExamen.js';
import { mostrarTactica, mostrarEnsayo } from '../core/vistaTacticaExamen.js';
import { registrarIntento, honorDe, cerrarHonor, prepararHonor } from '../core/honorExamen.js';
import { mostrarHonor, mostrarActa } from '../core/vistaHonorExamen.js';
import { candidatos, buscarAlternativa, alternar, afinidades } from '../core/seleccionExamen.js';
import { mostrarGrimorio } from '../core/grimorioExamen.js';
import { mostrarOral } from '../core/vistaOralExamen.js';
import { aciertos } from '../core/oralExamen.js';
import { expediente } from '../core/diplomasExamen.js';
import { mostrarDiplomas } from '../core/vistaDiplomasExamen.js';
import { INICIALES, ROLES, convocatoria, aspirantes, rivalDePrueba, fichajes, copias } from '../core/convocatoriaExamen.js';
import { mostrarConvocatoria } from '../core/vistaConvocatoriaExamen.js';
import { consejo } from '../core/consejos.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';
import { mostrarMeritos } from '../core/vistaMeritosExamen.js';
import { prepararPrueba, cerrarReto, creditos, retoActual } from '../core/meritosExamen.js';
import { pergamino, consumir } from '../core/pergaminos.js';
import { mostrarPergaminos } from '../core/estuche.js';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { ganarCristales, CRISTALES } from '../core/cristales.js';
import { premiar, premioExamen } from '../core/progreso.js';
import { texto, boton, COL, HEX, panel, banda } from '../core/ui.js';
import { tarjeta, vitrina, mediaCon, resumenHabilidades, ROL } from '../core/tarjeta.js';
import { abrirFicha } from '../core/ficha.js';
import { busto } from '../core/sprites.js';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { icono } from '../core/iconos.js';
import { medalla } from '../core/mapaViaje.js';

const CLAVE = 'gremio_examen';
const CLAVE_RECORD = 'gremio_examen_record';
const guardar = (e) => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } };
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
const record = () => { try { return JSON.parse(localStorage.getItem(CLAVE_RECORD)); } catch { return null; } };

export class ExamenScene extends Phaser.Scene {
  constructor() { super('Examen'); }

  create(data) {
    data = recogerPendiente('examen', data);
    musica('examen_menu');
    this.e = cargar();
    if (usaCartasRetiradas(this.e)) { localStorage.removeItem(CLAVE); this.e = null; }
    if (this.e && conservarOfertas(this.e)) guardar(this.e);
    this.fondo();
    this.soloPortada = !!data?.portada;
    if (this.e && cerrarHonor(this.e, data?.resultado)) this.terminar(false);
    if (data?.resultado && this.e?.fase === 'combate') this.procesarResultado(data.resultado);
    // Si se cerró la pestaña sin resultado, se conserva el sorteo y la vida extra.
    if (this.e?.fase === 'combate' && resolverEnsayo(this.e)) guardar(this.e);
    if (this.e?.fase === 'combate') {
      if (combateAbandonado(this.e)) this.procesarResultado('R');
      else {
        this.e.fase = 'hub';
        this.e.aviso = 'Prueba interrumpida. Puedes repetirla, pero si se interrumpe otra vez contará como derrota.';
        guardar(this.e);
      }
    }
    // Desde la aldea se entra con el inicial ya elegido (o a la portada, con la guía y los diplomas).
    if (data?.inicial && (!this.e?.fase || ['fin', 'inicio'].includes(this.e.fase))) return this.empezar(data.inicial);
    this.mostrar();
  }

  fondo() {
    entrada(this);
    fondo(this, 'examen');
    this.capa = this.add.container(0, 0);
  }

  limpiar() { this.capa.removeAll(true); }
  add2(...objs) { objs.forEach((o) => this.capa.add(o)); return objs[0]; }

  mostrar() {
    this.limpiar();
    const f = this.soloPortada ? 'inicio' : this.e?.fase || 'inicio';
    ({
      inicio: () => this.pantallaInicio(),
      draft: () => this.pantallaDraft(),
      hub: () => this.pantallaHub(),
      recompensa: () => this.pantallaRecompensa(),
      fichar: () => this.pantallaFichar(),
      copiar: () => this.pantallaCopiar(),
      copiarUnidad: () => this.pantallaCopiarUnidad(),
      fin: () => this.pantallaFin(),
    })[f]();
    if (f === 'hub') { const k = consejo(this, 'examen', this.e.plantel[0], 138); if (k) this.add2(k); }
  }

  cabecera(titulo, sub, alto = 96) {
    this.add2(banda(this, alto));
    this.add2(texto(this, 40, 22, titulo, 36, HEX.oro));
    if (sub) this.add2(texto(this, 40, 68, sub, 17, HEX.tenue, { wordWrap: { width: 1200 } }));
    this.add2(boton(this, 1180, 40, 160, 40, 'A la aldea', () => volverAldea(this), { size: 16 }));
  }

  // ===== Inicio: elegir inicial =====
  pantallaInicio() {
    this.cabecera('Examen de magos', 'Cinco pruebas seguidas. Si pierdes dos veces, se acaba el examen. Elige con quién te presentas.');
    const rec = record();
    this.add2(boton(this,473,40,116,42,'Guía',()=>mostrarGuia(this),{size:16}));
    this.add2(boton(this,669,40,258,42,'Simulacro con código',()=>mostrarConvocatoria(this),{size:16}));
    this.add2(boton(this,938,40,242,42,'Mis diplomas',()=>mostrarDiplomas(this,rec),{size:16}));
    if (rec) this.add2(texto(this, 40, 96, `Tu mejor resultado: ${rec.pruebas} de 5 pruebas superadas`, 15, HEX.hielo));
    INICIALES.forEach((id, i) => {
      this.add2(vitrina(this, 240 + i * 400, id, { cy: 440, nota: DATA.examen.iniciales[id].nota, onClick: () => this.empezar(id), onFicha: () => abrirFicha(this, id, { tiene: true }) }));
    });
    this.add2(texto(this, 640, 672, 'Después elegirás 4 compañeros entre los aspirantes que se presentan. Haz clic en un personaje para ver su ficha.', 16, HEX.tinta).setOrigin(0.5));
  }

  empezar(inicial, codigo = null) {
    this.soloPortada = false;
    this.e = {
      ...convocatoria(codigo), fase: 'draft', inicial, plantel: [inicial], titulares: [inicial], formacion: '2-2-1',
      mods: { [inicial]: { extra: { ...DATA.examen.iniciales[inicial].extra } } },
      ronda: 0, vidas: 1, draft: 0, ofertas: null, rivales: [], ultimoRival: null, aviso: null,
    };
    this.e.ofertas = aspirantes(this.e);
    guardar(this.e);
    this.mostrar();
  }

  // ===== Draft =====
  pantallaDraft() {
    const e = this.e;
    this.cabecera(`Forma tu grupo (${e.draft + 1}/4)`, 'Elige una carta. Una vez por examen puedes buscar una alternativa del mismo rol y comparar ambas antes de decidir.');
    if (e.codigo) this.add2(texto(this,40,108,(e.simulacro ? 'Simulacro ' : 'Código ') + e.codigo,16,HEX.oro));
    const plazas = DATA.formaciones[e.formacion].map(p => p.rol);
    for (const t of e.titulares) {
      const i = plazas.indexOf(DATA.personajes[t].rol);
      if (i >= 0) plazas.splice(i,1);
    }
    const faltan = ROLES.filter(rol => plazas.includes(rol)).map(rol => ROL[rol] + ' × ' + plazas.filter(r => r === rol).length);
    this.add2(texto(this,640,118,`Huecos por rol en ${e.formacion} · ${faltan.join('   /   ')}`,18,HEX.hielo).setOrigin(0.5));
    e.ofertas.forEach((id, i) => {
      const x = 240 + i * 400;
      const socios = afinidades(e.plantel,id).map(t => DATA.personajes[t].nombre);
      const mensaje = socios.length ? 'Vínculo con ' + socios.join(', ') : 'Sin vínculos en tu grupo';
      this.add2(texto(this,x,170,mensaje,15,socios.length ? HEX.vida : HEX.tenue,{align:'center',wordWrap:{width:350}}).setOrigin(0.5));
      const a = e.alternativa;
      const canje = a?.draft === e.draft && a.indice === i;
      if (!a || canje) {
        const etiqueta = canje ? 'Ver a ' + DATA.personajes[a.reserva].nombre : 'Buscar alternativa';
        this.add2(boton(this,x,433,310,44,etiqueta,()=>{
          if (canje ? alternar(e,i) : buscarAlternativa(e,i)) { guardar(e); this.mostrar(); }
        },{size:16}).setActivo(canje || candidatos(e,i).length > 0));
      }
      this.add2(tarjeta(this, x, 300, 360, 190, id, {
        escala: 6, detalle: resumenHabilidades(id),
        onClick: () => {
          e.plantel.push(id);
          if (e.titulares.length < 5) e.titulares.push(id);
          e.draft++;
          if (e.draft >= 4) { e.fase = 'hub'; e.ultimoRival = rivalDePrueba(e); } else e.ofertas = aspirantes(e);
          guardar(e);
          this.mostrar();
        },
      }));
    });
    this.dibujarPlantelMini(40, 479);
  }

  dibujarPlantelMini(x, y) {
    this.add2(texto(this, x, y, 'Tu grupo', 20, HEX.oro));
    this.e.plantel.forEach((id, i) => {
      const col = i % 4, fila = Math.floor(i / 4);
      this.add2(tarjeta(this, x + 145 + col * 300, y + 76 + fila * 92, 290, 84, id, { escala: 3, extra: this.e.mods[id]?.extra, nivel: this.e.mods[id]?.nivel }));
    });
  }

  // ===== Hub antes de cada prueba =====
  pantallaHub() {
    const e = this.e;
    const p = DATA.examen.pruebas[e.ronda];
    this.cabecera(`${p.nombre} (${e.ronda + 1}/5)`, e.simulacro ? `Simulacro ${e.codigo} · Sin premios. ${p.desc}` : p.desc);
    const oral = e.oral?.[e.ronda];
    this.add2(boton(this,546,40,152,40,oral ? `Oral · ${aciertos(e)}/5` : 'Prueba oral',()=>mostrarOral(this,guardar),
      {size:16,fill:oral?.correcta ? 0x315544 : COL.panel2}));
    this.add2(boton(this,714,40,164,40,'Ver acta',()=>mostrarActa(this),{size:16}));
    const elegido = pergamino(e);
    const etiqueta = elegido ? 'Equipado · ' + elegido.nombre : 'Pergaminos · ' + (DATA.pergaminos.length - (e.usados?.length || 0));
    this.add2(boton(this, 947, 40, 260, 40, etiqueta, () => mostrarPergaminos(this, guardar),
      { size: 16, fill: elegido ? 0x315544 : COL.panel2 }));

    // Recorrido de pruebas
    DATA.examen.pruebas.forEach((pr, i) => {
      const x = 80 + i * 120, y = 128;
      const hecho = i < e.ronda, actual = i === e.ronda;
      if (i < 4) this.add2(this.add.rectangle(x + 60, y, 120, 8, 0x2a2042), this.add.rectangle(x + 60, y, 120, 4, hecho ? COL.vida : 0xe6cf9c));
      medalla(this.add2(this.add.graphics()), x, y, actual ? 14 : 12, hecho ? COL.vida : actual ? COL.oro : 0xe6cf9c);
      this.add2(texto(this, x, y, String(i + 1), 16).setOrigin(0.5));
    });
    this.add2(texto(this, 660, 118, `Vidas extra: ${e.vidas}`, 18, e.vidas ? HEX.vida : HEX.mal));
    if (e.aviso) this.add2(texto(this, 825, 97, e.aviso, 14, HEX.hielo, { wordWrap: { width: 432 } }));

    this.add2(boton(this,421,176,124,38,'Guía',()=>mostrarGuia(this),{size:16}));
    this.add2(boton(this,587,176,184,38,'Grimorio',()=>mostrarGrimorio(this,guardar),{size:16}));
    const { rival:r, mods } = prepararPrueba(e);
    // Plantel: clic para alternar titular
    this.add2(texto(this, 40, 172, `Titulares · ${e.titulares.length}/5 · Pulsa para cambiar`, 18, HEX.oro));
    e.plantel.forEach((id, i) => {
      const col = i % 2, fila = Math.floor(i / 2);
      const pos = e.titulares.indexOf(id);
      this.add2(tarjeta(this, 40 + 160 + col * 340, 250 + fila * 106, 320, 96, id, {
        escala: 4, marcada: pos >= 0, numero: pos >= 0 ? pos + 1 : null, extra: mods[id]?.extra, nivel: e.mods[id]?.nivel,
        onClick: () => {
          if (pos >= 0) e.titulares.splice(pos, 1);
          else if (e.titulares.length < 5) {
            e.titulares.push(id);
            if (e.apoyo === id) { delete e.apoyo; delete e.practica; }
          }
          guardar(e); this.mostrar();
        },
      }));
    });

    const completos = e.titulares.length === 5;
    const practica = practicaActiva(e);
    const mesa = practica ? 'Mesa · ' + practica.nombre : 'Mesa táctica';
    this.add2(boton(this, 150, 654, 220, 48, mesa, () => mostrarTactica(this, guardar), { size: 16 }).setActivo(completos));
    this.add2(boton(this, 378, 654, 218, 48, 'Ensayo libre', () => mostrarEnsayo(this), { size: 16 }).setActivo(completos));

    const reto = retoActual(e);
    const etiquetaReto = reto ? 'Reto · ' + reto.nombre : 'Retos y lecciones';
    this.add2(boton(this,601,654,210,48,`${etiquetaReto} · ${creditos(e)}`,()=>mostrarMeritos(this,guardar),
      {size:15,fill:reto || creditos(e) ? 0x315544 : COL.panel2}));

    // Panel derecho: formación y rival
    const px = 740;
    this.add2(panel(this, px + 250, 420, 500, 560, COL.panel, COL.borde, 0.92));
    this.add2(texto(this, px + 20, 156, 'Formación', 20, HEX.oro));
    Object.keys(DATA.formaciones).forEach((f, i) => {
      const b = boton(this, px + 75 + i * 116, 204, 104, 40, f, () => { e.formacion = f; guardar(e); this.mostrar(); }, { size: 16 });
      if (f === e.formacion) b.setBorde(COL.oro);
      this.add2(b);
    });
    const medR = Math.round(r.titulares.reduce((s, id) => s + mediaCon(id, r.mods[id]?.nivel, r.mods[id]?.extra), 0) / 5);
    const medL = Math.round(e.titulares.reduce((s, id) => s + mediaCon(id, mods[id]?.nivel, mods[id]?.extra), 0) / Math.max(1, e.titulares.length));
    this.add2(texto(this, px + 20, 244, `Rival: ${r.nombre}`, 20, '#ff9c9c'));
    this.add2(texto(this, px + 20, 272, `Medias con mejoras · rival ${medR} (${r.formacion}) · grupo ${medL}`, 15, HEX.tenue));
    r.titulares.forEach((id, i) => {
      const y = 316 + i * 52;
      const c = DATA.personajes[id];
      this.add2(busto(this, px + 44, y, id, 48, 46));
      this.add2(texto(this, px + 76, y - 18, `${c.nombre}  ·  ${ROL[c.rol]}  ·  media ${mediaCon(id, r.mods[id]?.nivel, r.mods[id]?.extra)}`, 15));
      this.add2(texto(this, px + 76, y + 2, resumenHabilidades(id), 12, HEX.tenue, { wordWrap: { width: 400 } }));
    });

    const aviso = e.apoyo ? 'Apoyo de ' + DATA.personajes[e.apoyo].nombre : 'Tu equipo no tiene apoyo activo';
    const pie = completos ? aviso : 'Elige cinco titulares para empezar';
    this.add2(texto(this,px+250,671,pie,15,completos ? HEX.tenue : HEX.oro).setOrigin(0.5));
    this.add2(boton(this, px + 140, 620, 230, 56, '¡A la prueba!', () => this.combatir(false), { fill: 0x3a3218, size: 22 }).setActivo(completos));
    this.add2(boton(this, px + 380, 620, 200, 56, 'Abandonar', () => this.confirmarAbandono(), { size: 16 }));
  }

  confirmarAbandono() {
    this.limpiar();
    this.cabecera('Abandonar el examen', 'Conservarás los cristales obtenidos, pero perderás el grupo y no podrás retomar estas pruebas.');
    this.add2(texto(this,640,290,'¿Quieres terminar aquí este examen?',28,HEX.oro).setOrigin(0.5));
    this.add2(boton(this,430,410,330,56,'Seguir preparando',()=>this.mostrar()));
    this.add2(boton(this,850,410,330,56,'Confirmar abandono',()=>{
      this.e.fase = 'fin';
      this.e.abandono = true;
      this.terminar();
    },{fill:0x663344}));
  }

  combatir(simular, ensayo = false) {
    const e = this.e;
    if (e.fase !== 'hub' || e.titulares.length !== 5) return;
    if (ensayo) e.ensayo = true;
    e.fase = 'combate';
    e.aviso = null;
    guardar(e);
    const banquillo = e.plantel.filter((id) => !e.titulares.includes(id) && id !== e.apoyo).slice(0, 3);
    this.scene.start('Battle', {
      modo: 'examen', simular, nombre: 'Tu grupo', titulares: [...e.titulares], formacion: e.formacion,
      banquillo, ...prepararPrueba(e), escenario: ['bosque', 'mazmorra', 'plaza', 'torre', 'santuario'][e.ronda] || 'bosque',
    });
  }

  procesarResultado(res) {
    const e = this.e;
    if (resolverEnsayo(e, res)) { guardar(e); return; }
    delete e.cortes;
    registrarIntento(e, res);
    cerrarReto(e, res);
    consumir(e, res);
    if (res === 'L') {
      e.ronda++;
      if (!e.simulacro) {
        e.cristales = (e.cristales || 0) + ganarCristales(CRISTALES.pruebaExamen);
        e.gremio = premiar(premioExamen(e.ronda, e.ronda >= DATA.examen.pruebas.length, e.titulares));
      }
      if (e.ronda >= DATA.examen.pruebas.length) {
        if (!e.simulacro) e.cristales += ganarCristales(CRISTALES.examenAprobado);
        e.fase = 'fin';
        e.ganado = true;
        this.terminar(false);
        return;
      }
      // Un único sorteo por victoria. Se puede inspeccionar cada opción sin gastarla.
      e.ofertasRecompensa = {};
      e.fase = 'recompensa';
    } else if (res === 'empate') {
      e.fase = 'hub';
      e.aviso = 'Empate: repites la prueba sin perder vida.';
    } else if (e.vidas > 0) {
      e.vidas--;
      e.fase = 'hub';
      e.aviso = 'Has caído, pero te dan otra oportunidad. ¡La próxima es la última!';
    } else {
      e.fase = 'fin';
      this.terminar(false);
      return;
    }
    guardar(e);
  }

  terminar(mostrar = true) {
    const e = this.e;
    const rec = record();
    if (!e.simulacro) {
      try { localStorage.setItem(CLAVE_RECORD, JSON.stringify(expediente(rec,e))); } catch { /* sin almacenamiento */ }
    }
    guardar(e);
    if (mostrar) this.mostrar();
  }

  // ===== Recompensas =====
  pantallaRecompensa() {
    const e = this.e;
    this.cabecera('¡Prueba superada!', 'Puedes mirar los fichajes y hechizos antes de elegir. Las opciones se mantienen hasta la próxima prueba.');
    const logros = [...(e.meritos?.[e.ronda-1] ? ['Reto superado · +1 crédito para Retos y lecciones'] : []), ...(e.gremio?.length ? ['Tu gremio: ' + e.gremio.join(', ')] : [])];
    if (logros.length) this.add2(texto(this,640,138,logros.join('   /   '),logros.length > 1 ? 16 : 20,HEX.vida).setOrigin(0.5));
    this.add2(texto(this,640,435,'Fichar y copiar en el mismo examen permite elegir una práctica conjunta con un suplente en la mesa táctica.',15,HEX.hielo).setOrigin(0.5));
    const lleno = e.plantel.length >= MAX_PLANTEL;
    const valor = n => Math.round(e.titulares.reduce((s,id) => s + mediaCon(id,(e.mods[id]?.nivel || 0)+n,e.mods[id]?.extra),0)/5);
    const opcionesGuardadas = e.ofertasRecompensa ??= {};
    const opciones = [
      ['Fichar', lleno ? `Tu grupo está lleno (${MAX_PLANTEL}).` : 'Elige un aspirante nuevo entre tres. Cuanto más avances, mejores serán.', () => { e.fase = 'fichar'; e.ofertas = opcionesGuardadas.fichar ??= fichajes(e); }, !lleno],
      ['Entrenar', 'Tus 5 titulares suben un nivel (+8 % de la vida, el poder y la defensa de base).', () => {
        for (const id of e.titulares) e.mods[id] = { ...e.mods[id], nivel: (e.mods[id]?.nivel || 0) + 1 };
        this.siguiente('Tus titulares han subido de nivel.');
      }, true],
      ['Copiar hechizo', 'Como Frieren: aprende uno de los hechizos del grupo que acabas de vencer y dáselo a uno de los tuyos.', () => { e.fase = 'copiar'; e.ofertas = opcionesGuardadas.copiar ??= copias(e); }, true],
    ];
    opciones.forEach(([t, d, fn, ok], i) => {
      const x = 240 + i * 400;
      const b = boton(this, x, 300, 360, 220, '', () => { fn(); guardar(e); this.mostrar(); }, { fill: COL.panel2 });
      b.add(this.add.image(0, -72, icono(this, ['aldea', 'entreno', 'grimorio'][i])).setScale(1.5));
      b.add(texto(this, 0, -28, t, 28, HEX.oro).setOrigin(0.5));
      b.add(texto(this, 0, -4, d, 15, HEX.tinta, { align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5, 0));
      if (i === 1) b.add(texto(this,0,84,`Media ${valor(0)} → ${valor(1)} · Aplicar ahora`,15,HEX.vida).setOrigin(0.5));
      b.setActivo(ok);
      this.add2(b);
    });
    this.dibujarPlantelMini(40, 450);
  }

  siguiente(aviso) {
    const e = this.e;
    e.fase = 'hub';
    e.aviso = aviso;
    const fila = e.acta?.[e.ronda-1];
    if (fila) fila.premio = aviso;
    delete e.ofertasRecompensa;
    e.ofertas = null;
    e.ultimoRival = rivalDePrueba(e);
  }

  pantallaFichar(formacion = null) {
    const e = this.e;
    this.cabecera('Fichar', `Grupo de ${e.plantel.length} a ${e.plantel.length + 1}/${MAX_PLANTEL} · El fichaje entra en el banquillo. Tus cinco titulares mantienen su puesto y su nivel.`);
    const comparaciones = e.ofertas.map(id => compararFichaje(e, id, mediaCon));
    const actual = comparaciones[0].actual;
    const plan = formacion && analizarEquipo(e.titulares,formacion,[]);
    const comparar = f => { this.limpiar(); this.pantallaFichar(f); };
    e.ofertas.forEach((id, i) => {
      const x = 240 + i * 400;
      this.add2(tarjeta(this, x, 182, 360, 166, id, { escala: 5, detalle: resumenHabilidades(id) }));
      this.add2(boton(this, x, 300, 360, 46, 'Fichar a ' + DATA.personajes[id].nombre, () => {
        if (!fichar(e, id)) return;
        this.siguiente(`${DATA.personajes[id].nombre} se une al grupo. Ponlo de titular si quieres.`);
        guardar(e); this.mostrar();
      }, { fill: 0x315544, size: 16 }));
    });
    this.add2(panel(this, 640, 490, 1160, 298));
    const resumen = plan
      ? `Con ${formacion} · ${plan.fuera} fuera de rol y ${plan.vinculos.length} vínculos antes del cambio. La formación solo se prueba aquí.`
      : `Media sin efectos temporales · ${actual}   /   ¿Cómo quedaría tras un cambio?`;
    this.add2(texto(this, 88, 356, resumen, 19, HEX.oro));
    this.add2(texto(this, 88, 398, 'Sale del equipo titular', 16, HEX.tenue));
    e.ofertas.forEach((id, i) => {
      const x = 604 + i * 235;
      this.add2(texto(this, x, 410, DATA.personajes[id].nombre, 16, HEX.hielo).setOrigin(0.5));
      if (plan) {
        compararPuestos(e,id,formacion).forEach(({fuera,vinculos},j)=>{
          const color = fuera > plan.fuera ? HEX.mal : fuera < plan.fuera ? HEX.vida : HEX.tinta;
          const valor = `${fuera} fuera · ${vinculos} ${vinculos===1 ? 'vínculo' : 'vínculos'}`;
          this.add2(texto(this,x,450+j*38,valor,15,color).setOrigin(0.5));
        });
        return;
      }
      comparaciones[i].relevos.forEach((media, j) => {
        const d = media - actual;
        const valor = d ? `${media}  (${d > 0 ? '+' : ''}${d})` : `${media}  (=)`;
        this.add2(texto(this, x, 450 + j * 38, valor, 17, d > 0 ? HEX.vida : d < 0 ? HEX.mal : HEX.tenue).setOrigin(0.5));
      });
    });
    e.titulares.forEach((id, j) => {
      const c = DATA.personajes[id];
      this.add2(texto(this, 88, 450 + j * 38, `${c.nombre} · ${ROL[c.rol]} · ${mediaCon(id, e.mods[id]?.nivel, e.mods[id]?.extra)}`, 16).setOrigin(0, 0.5));
    });
    if (plan) {
      Object.keys(DATA.formaciones).forEach((f,i)=>{
        const b = boton(this,112+i*105,675,98,44,f,()=>comparar(f),{size:16});
        if (f===formacion) b.setBorde(COL.oro);
        this.add2(b);
      });
    }
    this.add2(boton(this,1010,675,356,44,plan ? 'Comparar medias' : 'Comparar roles y vínculos',()=>comparar(plan ? null : e.formacion),{size:16}));
    this.add2(boton(this, 640, 675, 240, 44, 'Volver', () => { e.fase = 'recompensa'; guardar(e); this.mostrar(); }, { size: 16 }));
  }

  pantallaCopiar() {
    const e = this.e;
    this.cabecera('Copiar hechizo', 'Elige el hechizo que quieres aprender.');
    e.ofertas.forEach((hid, i) => {
      const h = DATA.habilidades[hid];
      const x = 240 + i * 400;
      const b = boton(this, x, 300, 360, 180, '', () => { e.hechizo = hid; e.fase = 'copiarUnidad'; guardar(e); this.mostrar(); }, { fill: COL.panel2 });
      b.add(texto(this, 0, -60, h.nombre, 24, HEX.oro).setOrigin(0.5));
      b.add(texto(this, 0, -28, `${h.coste} maná · recarga ${h.cd} s`, 14, HEX.tenue).setOrigin(0.5));
      b.add(texto(this, 0, -4, h.desc, 15, HEX.tinta, { align: 'center', wordWrap: { width: 320 } }).setOrigin(0.5, 0));
      this.add2(b);
    });
    this.add2(boton(this, 640, 440, 240, 44, 'Volver', () => { e.fase = 'recompensa'; guardar(e); this.mostrar(); }, { size: 16 }));
  }

  pantallaCopiarUnidad(cambio = null) {
    const e = this.e;
    const h = DATA.habilidades[e.hechizo];
    this.cabecera(`Enseñar ${h.nombre}`, 'Compara y confirma abajo. La técnica sustituida queda en el grimorio personal. Tu firma se conserva.');
    e.plantel.forEach((id, i) => {
      const x = 40 + (i % 2) * 616, y = 144 + Math.floor(i / 2) * 100;
      const habs = tecnicas(e, id);
      cambio ??= compararCopia(e, id, 0);
      this.add2(tarjeta(this, x + 135, y, 270, 90, id, {
        escala: 3, extra: e.mods[id]?.extra, nivel: e.mods[id]?.nivel, marcada: cambio?.id === id,
      }));
      if (habs.includes(e.hechizo) || reserva(e,id).includes(e.hechizo)) {
        this.add2(texto(this, x + 298, y, habs.includes(e.hechizo) ? 'Ya la tiene equipada' : 'Disponible en el grimorio', 16, HEX.tenue).setOrigin(0, 0.5));
        return;
      }
      habs.forEach((hid, k) => {
        const elegido = cambio?.id === id && cambio.indice === k;
        const b = boton(this, x + 432, y + (k - 1) * 31, 304, 30, `${k + 1} · ${DATA.habilidades[hid].nombre}`, () => {
          this.limpiar();
          this.pantallaCopiarUnidad(compararCopia(e, id, k));
        }, { size: 14, color: elegido ? HEX.oro : HEX.tinta });
        if (elegido) b.setBorde(COL.oro);
        this.add2(b);
      });
    });
    if (cambio) {
      const nombre = DATA.personajes[cambio.id].nombre;
      const anterior = DATA.habilidades[cambio.pierde];
      this.detalleTecnica(332, `${nombre} guarda`, anterior, HEX.mal);
      this.detalleTecnica(948, 'Aprende', h, HEX.vida);
      this.add2(boton(this, 800, 675, 660, 48, `Olvidar por ahora · ${anterior.nombre}   /   Aprender · ${h.nombre}`, () => {
        if (!copiar(e, cambio)) return;
        this.siguiente(`${nombre} ha aprendido ${h.nombre}.`);
        guardar(e); this.mostrar();
      }, { size: 15, fill: 0x315544 }));
    } else {
      this.add2(texto(this, 640, 563, 'Todo el grupo domina esta técnica. Vuelve y elige otra recompensa.', 19, HEX.oro).setOrigin(0.5));
    }
    this.add2(boton(this, 310, 675, 232, 48, 'Volver', () => { e.fase = 'copiar'; guardar(e); this.mostrar(); }, { size: 16 }));
  }

  detalleTecnica(x, titulo, h, color) {
    this.add2(panel(this, x, 568, 584, 136));
    this.add2(texto(this, x - 268, 515, `${titulo} · ${h.nombre}`, 19, color));
    this.add2(texto(this, x - 268, 545, `${h.coste} maná · recarga ${h.cd} s`, 16, HEX.hielo));
    this.add2(texto(this, x - 268, 573, h.desc, 15, HEX.tinta, { wordWrap: { width: 536 } }));
  }

  // ===== Fin =====
  pantallaFin() {
    const e = this.e;
    if (e.codigo) {
      const tipo = e.simulacro ? 'Simulacro sin premios' : 'Convocatoria';
      this.add2(texto(this,640,45,`${tipo} · ${e.codigo}`,20,HEX.hielo).setOrigin(0.5));
    }
    if (!e.simulacro) this.add2(boton(this,134,44,190,42,'Mis diplomas',()=>mostrarDiplomas(this,record()),{size:16}));
    this.add2(boton(this,1150,44,190,42,'Ver acta',()=>mostrarActa(this),{size:16}));
    const titulo = e.simulacro ? 'Fin del simulacro' : e.ganado ? '¡Eres mago de primera clase!' : e.abandono ? 'Examen abandonado' : 'Has suspendido el examen';
    this.add2(texto(this, 640, 130, titulo, 48, e.ganado ? HEX.oro : HEX.mal).setOrigin(0.5));
    this.add2(texto(this, 640, 196, `Pruebas superadas: ${e.ronda} de 5${e.cristales ? ` · +${e.cristales} cristales de maná para los banners` : ''}${e.ganado && e.gremio?.length ? ` · ${e.gremio.join(' · ')}` : ''}`, 20).setOrigin(0.5));
    e.plantel.forEach((id, i) => {
      const col = i % 4, fila = Math.floor(i / 4);
      this.add2(tarjeta(this, 175 + col * 310, 290 + fila * 112, 290, 100, id, { escala: 4, extra: e.mods[id]?.extra, nivel: e.mods[id]?.nivel }));
    });
    const usados = (e.usados || []).map(id => DATA.pergaminos.find(p => p.id === id)?.nombre);
    const resumen = usados.length ? 'Pergaminos utilizados · ' + usados.join(' · ') : e.ganado && !e.simulacro ? 'Distinción · Aprobado sin pergaminos' : 'Sin pergaminos utilizados';
    this.add2(texto(this, 640, 490, resumen, 18, HEX.oro).setOrigin(0.5));
    if (e.honor?.resultado) {
      const h = honorDe(e.honor.id);
      const motivo = e.honor.resultado === 'L' ? h.distincion : e.honor.resultado === 'R' ? 'Derrota' : 'Empate';
      this.add2(texto(this,640,645,`Prueba de honor · ${h.nombre} · ${motivo}`,22,HEX.hielo).setOrigin(0.5));
    } else if (prepararHonor(e,'espejo')) {
      this.add2(boton(this,640,649,500,56,'Prueba de honor · Opcional',()=>mostrarHonor(this,guardar),{fill:0x315544}));
    }
    this.add2(boton(this, 520, 560, 240, 56, 'Nuevo examen', () => { localStorage.removeItem(CLAVE); this.e = null; this.mostrar(); }, { fill: 0x3a3218, size: 20 }));
    this.add2(boton(this, 780, 560, 240, 56, 'Volver a la aldea', () => { localStorage.removeItem(CLAVE); volverAldea(this); }, { size: 20 }));
  }
}
