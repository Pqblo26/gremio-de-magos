// Modo Examen de magos: elegir inicial, draft de 4 compañeros y cinco pruebas seguidas.
// Entre pruebas se elige una recompensa: fichar, entrenar o copiar un hechizo del rival.
// El equipo se guarda durante el examen. El récord y los diplomas se conservan entre partidas.
import Phaser from 'phaser';
import { conservarOfertas, fichar, copiar } from '../core/recompensasExamen.js';
import { resolverEnsayo } from '../core/tacticaExamen.js';
import { registrarIntento, cerrarHonor } from '../core/honorExamen.js';
import { buscarAlternativa, alternar } from '../core/seleccionExamen.js';
import { expediente } from '../core/diplomasExamen.js';
import { convocatoria, aspirantes, rivalDePrueba, fichajes, copias } from '../core/convocatoriaExamen.js';
import { recogerPendiente, combateAbandonado } from '../core/pendiente.js';
import { prepararPrueba, cerrarReto } from '../core/meritosExamen.js';
import { consumir } from '../core/pergaminos.js';
import { DATA, usaCartasRetiradas } from '../core/data.js';
import { ganarCristales, CRISTALES } from '../core/cristales.js';
import { premiar, premioExamen } from '../core/progreso.js';
import { musica } from '../core/sonido.js';
import { fondo, entrada } from '../core/fondos.js';
import { mostrarInicio, mostrarDraft, mostrarPreparacion, mostrarRecompensa, mostrarFichar, mostrarCopiar, mostrarEnsenar, mostrarFinal } from '../interfaz/examen.js';
import { mostrarGuia, mostrarConvocatoria, mostrarDiplomas, mostrarActa, mostrarOral, mostrarPergaminos, mostrarMeritos, mostrarTactica, mostrarEnsayo, mostrarGrimorio, mostrarHonor } from '../interfaz/examenAparte.js';

const CLAVE = 'gremio_examen';
const CLAVE_RECORD = 'gremio_examen_record';
const guardar = (e) => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin almacenamiento */ } };
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
const record = () => { try { return JSON.parse(localStorage.getItem(CLAVE_RECORD)); } catch { return null; } };

const PANTALLAS = { inicio: (s) => mostrarInicio(s, record()), draft: mostrarDraft, hub: mostrarPreparacion, recompensa: mostrarRecompensa, fichar: mostrarFichar, copiar: mostrarCopiar, copiarUnidad: mostrarEnsenar, fin: mostrarFinal };
const APARTE = { guia: mostrarGuia, convocatoria: mostrarConvocatoria, diplomas: mostrarDiplomas, acta: mostrarActa, oral: mostrarOral, pergaminos: mostrarPergaminos, meritos: mostrarMeritos, tactica: mostrarTactica, ensayo: mostrarEnsayo, grimorio: mostrarGrimorio, honor: mostrarHonor };

export class ExamenScene extends Phaser.Scene {
  constructor() { super('Examen'); }

  create(data) {
    data = recogerPendiente('examen', data);
    musica('examen_menu');
    this.e = cargar();
    if (usaCartasRetiradas(this.e)) { localStorage.removeItem(CLAVE); this.e = null; }
    if (this.e && conservarOfertas(this.e)) guardar(this.e);
    this.ultima = null;
    entrada(this);
    fondo(this, 'examen'); this.lugar = 'examen';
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

  mostrar() { PANTALLAS[this.soloPortada ? 'inicio' : this.e?.fase || 'inicio'](this); }

  /** Consultas y ajustes que no cambian la fase del examen. */
  abrir(cual) { APARTE[cual](this); }
  guardar() { guardar(this.e); }
  record() { return record(); }
  irA(fase) { this.e.fase = fase; guardar(this.e); this.mostrar(); }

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

  // ===== Aspirantes =====
  elegirAspirante(id) {
    const e = this.e;
    if (e.fase !== 'draft' || !e.ofertas.includes(id)) return;
    e.plantel.push(id);
    if (e.titulares.length < 5) e.titulares.push(id);
    e.draft++;
    if (e.draft >= 4) { e.fase = 'hub'; e.ultimoRival = rivalDePrueba(e); } else e.ofertas = aspirantes(e);
    guardar(e); this.mostrar();
  }

  cambiarOferta(i) {
    const e = this.e, a = e.alternativa;
    if (a?.draft === e.draft && a.indice === i ? alternar(e, i) : buscarAlternativa(e, i)) { guardar(e); this.mostrar(); }
  }

  // ===== Preparación =====
  alternarTitular(id) {
    const e = this.e, pos = e.titulares.indexOf(id);
    if (pos >= 0) e.titulares.splice(pos, 1);
    else if (e.titulares.length < 5) {
      e.titulares.push(id);
      if (e.apoyo === id) { delete e.apoyo; delete e.practica; }
    }
    guardar(e); this.mostrar();
  }

  cambiarFormacion(f) { this.e.formacion = f; guardar(this.e); this.mostrar(); }

  abandonar() { this.e.fase = 'fin'; this.e.abandono = true; this.terminar(); }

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
  elegirPremio(cual) {
    const e = this.e, o = e.ofertasRecompensa ??= {};
    if (e.fase !== 'recompensa') return;
    if (cual === 'entrenar') {
      for (const id of e.titulares) e.mods[id] = { ...e.mods[id], nivel: (e.mods[id]?.nivel || 0) + 1 };
      this.siguiente('Tus titulares han subido de nivel.');
    } else {
      // Un solo sorteo por victoria: mirar y volver no cambia las ofertas.
      e.ofertas = o[cual] ??= cual === 'fichar' ? fichajes(e) : copias(e);
      e.fase = cual;
    }
    guardar(e); this.mostrar();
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

  ficharA(id) {
    if (!fichar(this.e, id)) return;
    this.siguiente(`${DATA.personajes[id].nombre} se une al grupo. Ponlo de titular si quieres.`);
    guardar(this.e); this.mostrar();
  }

  aprender(cambio) {
    const h = DATA.habilidades[this.e.hechizo];
    if (!copiar(this.e, cambio)) return;
    this.siguiente(`${DATA.personajes[cambio.id].nombre} ha aprendido ${h.nombre}.`);
    guardar(this.e); this.mostrar();
  }

  olvidar() { localStorage.removeItem(CLAVE); this.e = null; }
  otroExamen() { this.olvidar(); this.mostrar(); }
}
