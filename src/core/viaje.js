// Lógica del modo Viaje: un viaje al norte a lo largo de cuatro eras.
// El tiempo es el recurso: cada parada cuesta años, los humanos envejecen (rinden menos y acaban
// retirándose) y cada retirado deja un recuerdo que fortalece al grupo para siempre.
import { DATA, esDeLaObra } from './data.js';

export const CLAVE_VIAJE = 'gremio_viaje';
export const CLAVE_RECORD_VIAJE = 'gremio_viaje_record';
export const INICIALES = ['frieren_inicio', 'fern_inicio', 'stark_inicio'];
export const MAX_GRUPO = 8;
export const ETAPAS_POR_ERA = 4; // tres paradas y el jefe
export const INTENTOS = 3;
export const ENTRENOS_ERA = 2; // «Entrenar unos años» por era
const ROLES = ['vanguardia', 'media', 'retaguardia'];

export const ERAS = [
  {
    nombre: 'Tras la muerte del héroe', desc: 'Los caminos del sur siguen en paz, pero hay bandidos y monstruos sueltos.',
    rarezas: ['bronce'], nivel: 0,
    jefe: { nombre: 'Bandidos de la frontera', desc: 'Un grupo de mercenarios os espera en el paso de montaña.', rarezas: ['bronce', 'plata'], nivel: 2 },
  },
  {
    nombre: 'Los caminos del norte', desc: 'Más magos errantes y los primeros rastros de demonios.',
    rarezas: ['bronce', 'plata'], nivel: 1,
    jefe: { nombre: 'El ejército de Aura', desc: 'Aura la Guillotina y sus generales vuelven a por la ciudad.', lider: 'aura', esbirros: ['linie', 'draht', 'lugner'], nivel: 3 },
  },
  {
    nombre: 'Tierras de demonios', desc: 'Pueblos fortificados y demonios que imitan la voz humana.',
    rarezas: ['plata', 'oro'], nivel: 2,
    jefe: { nombre: 'Qual el Matamagos', desc: 'El demonio que creó el Zoltraak ha despertado de su sello.', lider: 'qual', rarezas: ['plata', 'oro'], nivel: 5 },
  },
  {
    nombre: 'Camino a Aureole', desc: 'El último tramo: la tierra donde descansan las almas.',
    rarezas: ['oro'], nivel: 3,
    jefe: { nombre: 'Macht del Oro', desc: 'El último de los Sabios de la Destrucción guarda el camino.', lider: 'macht', rarezas: ['oro', 'leyenda'], nivel: 6 },
  },
];

export const TIPOS = {
  combate: { nombre: 'Combate', anos: [1, 2], desc: 'Un grupo os cierra el paso. Ganad para conseguir oro y experiencia.' },
  atajo: { nombre: 'Atajo peligroso', anos: [0, 0], desc: 'No perdéis tiempo, pero los rivales son dos niveles más fuertes. Más oro.' },
  pueblo: { nombre: 'Pueblo', anos: [1, 1], desc: 'Podéis reclutar aspirantes a cambio de oro.' },
  ruinas: { nombre: 'Ruinas antiguas', anos: [2, 3], desc: 'Un grimorio olvidado: un miembro del grupo mejora para siempre.' },
  entrenar: { nombre: 'Entrenar unos años', anos: [4, 6], desc: 'Os quedáis en una aldea entrenando: todo el grupo sube un nivel. Pero pasan los años…' },
  festival: { nombre: 'Festival de la cosecha', anos: [1, 1], desc: 'Una noche de fiesta: recuperáis un intento perdido y ganáis algo de oro.' },
  jefe: { nombre: 'Jefe de la era', anos: [1, 1], desc: '' },
};

// Cuánto viven y cuándo empiezan a notar la edad
const VIDA = { humano: { declive: 50, retiro: 68 }, enano: { declive: 250, retiro: 320 } };

const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const barajar = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const especie = (id) => DATA.personajes[id].especie || 'humano';

export function edadInicial(id) {
  // Edades aproximadas de la obra para que los veteranos lo sean (el resto, al azar según la especie)
  const fija = {
    fern_inicio: 15, stark_inicio: 17, frieren_inicio: 1000, fern: 17, stark: 18, frieren: 1000,
    himmel: 22, heiter: 30, sein: 26, stoltz: 22, heroe_sur: 32, flamme: 45,
    denken: 62, lernen: 58, genau: 40, richter: 38, wirbel: 30, ubel: 22, land: 21, scharf: 30, methode: 24,
    kanne: 16, lawine: 16, ehre: 17, laufen: 18, edel: 16,
    granat: 50, neu: 20, kanone: 25, falsch: 32, lange: 10,
  };
  if (fija[id]) return fija[id];
  const base = DATA.personajes[id]?.base;
  if (fija[base]) return fija[base];
  return { humano: entre(16, 30), enano: entre(140, 200), elfo: entre(300, 1200), demonio: entre(200, 700) }[especie(id)] ?? entre(16, 30);
}

export function nuevoMiembro(id) { return { id, edad: edadInicial(id), xp: 0, nivel: 0, extra: {} }; }

/** Niveles que pierde (negativos) por la edad. */
export function nivelEdad(m) {
  const v = VIDA[especie(m.id)];
  if (!v || m.edad < v.declive) return 0;
  return -Math.min(4, 1 + Math.floor((m.edad - v.declive) / 6));
}

export function anosHastaRetiro(m) {
  const vida = VIDA[especie(m.id)];
  return vida ? Math.max(0, vida.retiro - m.edad) : Infinity;
}

export function etapaVital(m) {
  const v = VIDA[especie(m.id)];
  if (!v) return { texto: especie(m.id) === 'elfo' ? 'Elfa: el tiempo no le pesa' : 'No envejece', color: '#9fd0f0' };
  if (anosHastaRetiro(m) <= 5) return { texto: `Se retirará pronto (${v.retiro} años)`, color: '#ee6b6b' };
  if (m.edad >= v.declive) return { texto: 'Veterano: rinde menos', color: '#f6e27a' };
  if (m.edad < 20) return { texto: 'Joven', color: '#5fcf8a' };
  return { texto: 'En plenitud', color: '#5fcf8a' };
}

/** Pool de reclutas: ni iniciales ni personajes cuya base ya está en el grupo. */
export function pool(rarezas, excluirBases = [], sinDemonios = false) {
  return Object.entries(DATA.personajes)
    .filter(([id, c]) => !INICIALES.includes(id) && esDeLaObra(c) && rarezas.includes(c.rareza) && !excluirBases.includes(c.base)
      && !(sinDemonios && c.especie === 'demonio'))
    .map(([id]) => id);
}

export function basesDe(e) { return e.grupo.map((m) => DATA.personajes[m.id].base); }

/** Una oferta por rol (para equilibrar el grupo). */
export function ofertasPorRol(e, rarezas) {
  const usadas = basesDe(e);
  const retiradas = (e.retirados || []).map(r => DATA.personajes[r.id]?.base);
  const todas = ['bronce', 'plata', 'oro'];
  return ROLES.map(rol => {
    const excluir = usadas.concat(retiradas);
    const candidatos = pool(rarezas, excluir, true);
    const delRol = candidatos.filter(id => DATA.personajes[id].rol === rol);
    let id = azar(delRol) || azar(candidatos) || azar(pool(todas, excluir, true));
    // Solo si se agotó todo el catálogo, permite cubrir una vacante obligatoria.
    if (!id && e.grupo.length < 5 && usadas.length === e.grupo.length) {
      id = azar(pool(todas, usadas, true));
    }
    if (!id) return null;
    usadas.push(DATA.personajes[id].base);
    return id;
  });
}

// Frieren no envejece: a cambio, Fern y Stark salen mejor preparados.
export const VENTAJAS = {
  frieren_inicio: { nota: 'Elfa: puede tomarse su tiempo', extra: {} },
  fern_inicio: { nota: 'Envejece · +10 poder y control, +36 vida', extra: { poder: 10, control: 10, vida: 36 } },
  stark_inicio: { nota: 'Envejece · +12 poder, +14 def., +60 vida', extra: { poder: 12, defensa: 14, vida: 60 } },
};

export function viajeNuevo(inicial) {
  return {
    grupo: [{ ...nuevoMiembro(inicial), extra: { ...VENTAJAS[inicial]?.extra } }], titulares: [inicial], recuerdos: [], retirados: [],
    era: 0, etapa: 0, anos: 0, oro: 150, intentos: INTENTOS, fase: 'draft', draft: 0, ofertas: [], opciones: [],
    victorias: 0, aviso: null,
  };
}

// ===== Bonos de los recuerdos y mods para el combate =====
const RECUERDO_ROL = {
  vanguardia: { extra: { defensa: 2, vida: 6 }, texto: '+2 defensa y +6 vida' },
  media: { extra: { poder: 2 }, texto: '+2 poder' },
  retaguardia: { extra: { control: 2, mana: 6 }, texto: '+2 control y +6 maná' },
};

export function extraRecuerdos(e) {
  const t = {};
  for (const r of e.recuerdos) for (const [k, v] of Object.entries(r.extra)) t[k] = (t[k] || 0) + v;
  return t;
}

export function modsGrupo(e) {
  const rec = extraRecuerdos(e);
  return Object.fromEntries(e.grupo.map((m) => {
    const extra = { ...rec };
    for (const [k, v] of Object.entries(m.extra)) extra[k] = (extra[k] || 0) + v;
    return [m.id, { nivel: m.nivel + nivelEdad(m), extra }];
  }));
}

/** La formación que mejor encaja con los roles de los titulares. */
export function formacionPara(ids) {
  const roles = ids.map((id) => DATA.personajes[id].rol);
  let mejor = '2-2-1', fallo = 99;
  for (const [k, slots] of Object.entries(DATA.formaciones)) {
    const libres = [...roles];
    let f = 0;
    for (const s of slots) { const i = libres.indexOf(s.rol); if (i >= 0) libres.splice(i, 1); else f++; }
    if (f < fallo) { fallo = f; mejor = k; }
  }
  return mejor;
}

// ===== Paradas =====
export const entrenosLibres = (e) => Math.max(0, ENTRENOS_ERA - (e.entrenos?.[e.era] || 0));

/** Todo el grupo sube un nivel. Hay un máximo por era; si no, bastaría con entrenar hasta el tope antes de cada jefe. */
export function entrenar(e) {
  if (!entrenosLibres(e)) return false;
  e.entrenos ??= {};
  e.entrenos[e.era] = (e.entrenos[e.era] || 0) + 1;
  for (const m of e.grupo) m.nivel = Math.min(6, m.nivel + 1);
  return true;
}

export function generarOpciones(e) {
  if (e.etapa === ETAPAS_POR_ERA - 1) {
    return [crearOpcion(e, 'jefe'), crearOpcion(e, 'entrenar'), crearOpcion(e, 'pueblo')];
  }
  const resto = barajar(['pueblo', 'ruinas', 'entrenar', 'festival', 'atajo', 'combate']).filter(t => t !== 'entrenar' || entrenosLibres(e));
  const tipos = [Math.random() < 0.5 ? 'combate' : 'atajo'];
  for (const t of resto) if (tipos.length < 3 && !tipos.includes(t) && !(t === 'festival' && e.intentos >= INTENTOS)) tipos.push(t);
  return tipos.map((t) => crearOpcion(e, t));
}

function crearOpcion(e, tipo) {
  const T = TIPOS[tipo];
  const o = { tipo, anos: entre(T.anos[0], T.anos[1]) };
  if (tipo === 'combate' || tipo === 'atajo' || tipo === 'jefe') o.rival = crearRival(e, tipo);
  return o;
}

export function crearRival(e, tipo) {
  const era = ERAS[e.era];
  const usadas = [];
  const roles = ['vanguardia', 'vanguardia', 'media', 'media', 'retaguardia'];
  let nivel = era.nivel + (e.etapa >= 2 ? 1 : 0) + (tipo === 'atajo' ? 2 : 0);
  let nombre = azar(DATA.examen.gremiosRivales || ['Magos errantes']);
  let tit = [];
  let rarezas = era.rarezas;
  if (tipo === 'jefe') {
    const j = era.jefe;
    nombre = j.nombre;
    nivel = j.nivel;
    rarezas = j.rarezas || era.rarezas;
    if (j.lider) { tit.push(j.lider); usadas.push(DATA.personajes[j.lider].base); }
    for (const id of j.esbirros || []) { tit.push(id); usadas.push(DATA.personajes[id].base); }
  }
  for (const rol of roles) {
    if (tit.length >= 5) break;
    if (tit.some((id) => DATA.personajes[id].rol === rol) && tit.filter((id) => DATA.personajes[id].rol === rol).length >= roles.filter((r) => r === rol).length) continue;
    const op = barajar(pool(rarezas, usadas).filter((id) => DATA.personajes[id].rol === rol));
    const id = op[0] || azar(pool(rarezas, usadas)) || azar(pool(['bronce', 'plata', 'oro'], usadas));
    usadas.push(DATA.personajes[id].base);
    tit.push(id);
  }
  while (tit.length < 5) { const id = azar(pool(['bronce', 'plata', 'oro'], usadas)); usadas.push(DATA.personajes[id].base); tit.push(id); }
  tit = tit.slice(0, 5);
  const mods = Object.fromEntries(tit.map((id) => [id, { nivel: id === ERAS[e.era].jefe.lider && tipo === 'jefe' ? nivel + 2 : nivel }]));
  return { nombre, titulares: tit, formacion: formacionPara(tit), mods, nivel };
}

/** Pasa el tiempo: envejece al grupo y retira a quien toque. Devuelve frases para el aviso. */
export function pasarAnos(e, n) {
  const frases = [];
  if (n <= 0) return frases;
  e.anos += n;
  frases.push(`Pasan ${n} ${n === 1 ? 'año' : 'años'}.`);
  for (const m of [...e.grupo]) {
    const antes = nivelEdad(m);
    m.edad += n;
    const v = VIDA[especie(m.id)];
    const carta = DATA.personajes[m.id];
    if (v && m.edad >= v.retiro) {
      const r = RECUERDO_ROL[carta.rol];
      const repetido = e.recuerdos.some(rec => DATA.personajes[rec.id]?.base === carta.base);
      if (!repetido) e.recuerdos.push({ de: carta.nombre, id: m.id, extra: r.extra, texto: r.texto, ano: e.anos });
      e.retirados.push({ id: m.id, edad: m.edad, ano: e.anos });
      e.grupo = e.grupo.filter((x) => x !== m);
      e.titulares = e.titulares.filter((id) => id !== m.id);
      frases.push(repetido ? `${carta.nombre} se retira. Ya conserváis su recuerdo.` : `${carta.nombre} se retira a los ${m.edad} años. Su recuerdo os acompaña: ${r.texto} a todo el grupo.`);
    } else if (nivelEdad(m) < antes) {
      frases.push(`${carta.nombre} (${m.edad}) empieza a notar los años.`);
    }
  }
  return frases;
}

export function subirXp(e, ids, n) {
  const frases = [];
  for (const m of e.grupo) {
    if (!ids.includes(m.id)) continue;
    m.xp += n;
    while (m.xp >= 3 && m.nivel < 6) { m.xp -= 3; m.nivel++; frases.push(`${DATA.personajes[m.id].nombre} sube a nivel ${m.nivel}.`); }
    if (m.nivel >= 6) m.xp = 0;
  }
  return frases;
}

/** Tres mejoras posibles del grimorio de las ruinas. */
export function ofertasGrimorio(e) {
  const MEJORAS = [
    { k: 'poder', n: 4, t: '+4 poder' }, { k: 'defensa', n: 4, t: '+4 defensa' }, { k: 'vida', n: 14, t: '+14 vida' },
    { k: 'control', n: 5, t: '+5 control' }, { k: 'mana', n: 14, t: '+14 maná' }, { k: 'velocidad', n: 8, t: '+8 velocidad' },
  ];
  const miembros = barajar(e.grupo).slice(0, 3);
  return miembros.map((m) => ({ id: m.id, ...azar(MEJORAS) }));
}

export function precioRecluta(id) {
  return { bronce: 60, plata: 120, oro: 220, leyenda: 400 }[DATA.personajes[id].rareza] || 100;
}

export function avanzar(e, jefeVencido = false) {
  // Prepararse en la última parada consume años, pero no sustituye al combate.
  if (e.etapa === ETAPAS_POR_ERA - 1 && !jefeVencido) {
    e.fase = 'mapa';
    e.viajando = null;
    return;
  }
  const de = e.era * ETAPAS_POR_ERA + e.etapa;
  e.etapa++;
  if (e.etapa >= ETAPAS_POR_ERA) { e.etapa = 0; e.era++; }
  if (e.era >= ERAS.length) { e.fase = 'fin'; e.ganado = true; return; }
  e.opciones = generarOpciones(e);
  e.fase = 'mapa';
  e.viajando = { de, a: e.era * ETAPAS_POR_ERA + e.etapa };
}

/** Rellena titulares hasta 5 con los mejores del grupo. */
export function completarTitulares(e) {
  e.titulares = e.titulares.filter((id) => e.grupo.some((m) => m.id === id));
  for (const m of [...e.grupo].sort((a, b) => b.nivel - a.nivel)) {
    if (e.titulares.length >= 5) break;
    if (!e.titulares.includes(m.id)) e.titulares.push(m.id);
  }
}
