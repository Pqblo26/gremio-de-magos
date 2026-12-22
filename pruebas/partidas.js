// Se ejecuta en una pestaña recién creada por ChromeDriver. Las victorias de Viaje y
// Examen se inyectan para cubrir la progresión sin depender de que gane la IA.
export async function probarPartidas() {
  const comprobar = (ok, mensaje) => { if (!ok) throw Error(mensaje); };
  const errores = [];
  window.addEventListener('error', e => errores.push(e.message));
  window.addEventListener('unhandledrejection', e => errores.push(String(e.reason)));
  const esperar = async (fn, mensaje) => {
    for (let i = 0; i < 250; i++) {
      comprobar(!errores.length, errores.join(' / '));
      if (fn()) return;
      await new Promise(r => setTimeout(r, 40));
    }
    throw Error('Tiempo agotado: ' + mensaje);
  };
  const escena = nombre => window.__gremio?.scene.getScenes(true).find(s => s.scene.key === nombre);
  await esperar(() => escena('Title'), 'portada');
  localStorage.setItem('gremio_consejos', '{"_apagados":true}');
  const ir = async (desde, nombre) => {
    escena(desde).scene.start(nombre);
    await esperar(() => escena(nombre), nombre);
    return escena(nombre);
  };
  function objetos(c) { return [c, ...(c.list || []).flatMap(objetos)]; }
  function pulsar(s, texto) {
    // Las secciones que ya son HTML se pulsan por el rótulo del botón.
    const w = s.scene?.key === 'Historia' && [...document.querySelectorAll('#capa:not([hidden]) button[data-a]')].find(x => [x.textContent.trim(), x.querySelector('b')?.textContent].includes(texto) && !x.disabled);
    if (w) return w.click();
    const b = objetos(s.capa).find(o => o.label?.text.replaceAll('\u200C','') === texto && o.activo);
    comprobar(b, 'No se encuentra ' + texto);
    b.rect.emit('pointerdown');
  }
  // Portada, plaza, entrada a los modos y equipo son HTML: se pulsan por su acción.
  const html = accion => document.querySelector(`#capa:not([hidden]) [data-a="${accion}"]`);
  function tocar(accion) {
    const b = html(accion);
    comprobar(b && !b.disabled, 'No se encuentra la acción ' + accion);
    b.click();
  }
  function elegir(s, y) {
    const c = s.capa.list.find(o => o.x === 240 && o.y === y && o.list);
    const r = c?.list.find(o => o.input?.enabled);
    comprobar(r, 'Faltan candidatos en ' + s.e.fase);
    r.emit('pointerdown', { rightButtonDown: () => false });
  }
  comprobar(!window.__gremio.textures.getTextureKeys().some(k => k.startsWith('ilu_')), 'La portada precarga ilustraciones');
  comprobar(!localStorage.getItem('gremio_historia'),'Se esperaba un estreno sin gremio');
  document.querySelector('#capa').click();
  await esperar(() => html('historia'),'entrar en la portada');
  tocar('historia');
  await esperar(() => html('fundar'),'fundar el gremio');
  tocar('ver:stark_inicio');
  comprobar(html('fundar').textContent.includes('Stark') && !localStorage.getItem('gremio_historia'),'Elegir fundador');
  tocar('volver');
  await esperar(() => escena('Title') && html('historia'),'volver a la portada');
  const prestados = await ir('Title','Semanal');
  comprobar(prestados.equipo.length===5 && prestados.d.oferta.length===9,'Préstamos sin Historia');
  const ascenso = await ir('Semanal','Torre');
  pulsar(ascenso,'Subir con Guardia del alba');
  const vidas = ascenso.partida.actual.intentos;
  pulsar(ascenso,'Subir planta');
  await esperar(()=>escena('TurnBattle'),'Torre sin Historia');
  await ir('TurnBattle','Title');
  await ir('Title','Torre');
  comprobar(ascenso.partida.actual.intentos===vidas && ascenso.partida.actual.cortes===1,'Primera interrupción de Torre sin perdonar');
  pulsar(ascenso,'Retirarse');
  pulsar(ascenso,'Terminar ascenso');
  await ir('Torre','Title');
  const h = await ir('Title','Historia');
  h.nombre = 'Gremio de prueba';
  h.fundar('fern_inicio');
  comprobar(h.tab === 'plaza' && html('lugar:Encargos').classList.contains('cerrado') && html('lugar:Viaje al norte'),'Plaza de la fundación');
  tocar('lugar:Sede');
  tocar('ir:sede');
  const visible = nombre => objetos(h.capa).some(o => o.label?.text === nombre) || [...document.querySelectorAll('#capa:not([hidden]) button[data-a]')].some(x => x.textContent.trim() === nombre);
  comprobar(!visible('Agenda') && !visible('Colección'), 'Primera jornada guiada');
  pulsar(h,'Viajeros');
  pulsar(h,'Banners');
  comprobar(h.tab === 'banners' && !visible('Buscar viajeros'), 'Banner desde la fundación');
  // Vínculos con parejas incompletas, como en cualquier plantilla reciente
  const jornadaReal = h.e.jornada;
  h.e.jornada = 9;
  h.navegar('vinculos');
  comprobar(h.tab === 'vinculos' && visible('Ver posada'), 'Vínculos con parejas por reunir');
  h.e.jornada = jornadaReal;
  h.navegar('sede');
  pulsar(h,'Sede');
  h.rapido();
  comprobar(visible('Agenda') && !visible('Estrategia'), 'Desbloqueo de jornada 2');
  // Recreamos la primera jornada sin la marca de descubrimiento para el recorrido histórico.
  h.fundar('fern_inicio');
  delete h.e.descubrimiento;
  h.navegar('sede');
  pulsar(h,'Agenda');
  document.querySelector('#capa .agenda0 [data-a="ir:sede"]').click();
  comprobar(h.tab === 'sede','Acceso al entrenamiento desde agenda');
  pulsar(h,'Escudo');
  pulsar(h,'Luna');
  pulsar(h,'Guardar escudo');
  comprobar(h.e.blason.simbolo === 'luna','Escudo personalizado');
  h.tab = 'aldea'; h.mostrar();
  pulsar(h,'Obras públicas');
  pulsar(h,'Paso libre');
  pulsar(h,'Empezar obra');
  comprobar(h.e.oro === 100 && h.e.aldea.construccion.restantes === 3,'Inicio del puente');
  h.navegar('liga');
  pulsar(h,'Temporada');
  pulsar(h,'Elegir Cazadores');
  pulsar(h,'Edificios');
  pulsar(h,'Encargos');
  for (let i = 0; i < 2; i++) {
    const bases = h.expedicion.map(id => window.__DATA.personajes[id].base);
    const libre = [...document.querySelectorAll('#capa .cinta0 [data-a^="quien:"]')].map(x => x.dataset.a.slice(6)).find(id => !bases.includes(window.__DATA.personajes[id].base));
    tocar('quien:' + libre);
  }
  pulsar(h,'Enviar suplentes');
  h.alinearAuto();
  comprobar(h.e.encargos.activo.grupo.every(id => !h.e.titulares.includes(id)), 'Suplentes de viaje');
  for (const tab of ['plaza','sede','aldea','alineacion','liga','carruaje','banners','coleccion','despensa']) {
    h.tab = tab;
    h.mostrar();
  }
  h.tab = 'sede';
  // Llegada por tiempo real sin salir al menú y oferta persistente al saltar la animación.
  h.e.carruajes.ultimo = Date.now() - 6 * 3600000;
  h.tab = 'carruaje';
  h.mostrar();
  pulsar(h,'Buscar viajeros');
  while (!objetos(h.capa).some(o => o.label?.text === 'Iniciar búsqueda' && o.activo)) pulsar(h,'Siguiente');
  pulsar(h,'Iniciar búsqueda');
  comprobar(h.e.busqueda && !h.e.oferta,'Búsqueda independiente del carruaje');
  pulsar(h,'Cancelar búsqueda');
  pulsar(h,'Confirmar cancelación');
  pulsar(h,'Volver al carruaje');
  pulsar(h, 'Recibir el carruaje');
  comprobar(h.e.oferta.length === 3 && new Set(h.e.oferta).size === 3, 'Carruaje sin duplicados');
  h.tab = 'sede';
  h.mostrar();
  pulsar(h, 'Abrir carruaje');
  const viajero = h.e.oferta[0];
  pulsar(h, 'Aceptar');
  comprobar(h.e.plantel.includes(viajero) && h.e.oferta.length === 2, 'Aceptar oferta tras cambiar de pestaña');
  h.tab = 'sede';
  h.mostrar();
  const tabla = structuredClone(h.e.tabla);
  h.apuntar(0, 1, 1, 4, 'L');
  comprobar(h.e.tabla[0].pts === 3 && h.e.tabla[0].kf === 1 && h.e.tabla[0].kc === 4, 'Victoria por sello con menos KO');
  h.e.tabla = tabla;
  const cruces = h.e.calendario.flat().map(par => par.join('-'));
  comprobar(cruces.length === 240 && new Set(cruces).size === 240, 'Calendario de ida y vuelta');
  pulsar(h,'Liga');
  pulsar(h,'Copa');
  pulsar(h,'Simular Copa');
  await esperar(() => escena('TurnBattle'),'eliminatoria de Copa');
  const copa = escena('TurnBattle');
  copa.tw = copa.esperar = async () => {};
  await esperar(() => escena('Result'),'resultado de Copa');
  delete copa.tw; delete copa.esperar;
  pulsar({capa:escena('Result').children},'Volver a la Copa');
  await esperar(() => escena('Historia')?.tab === 'copa','cuadro actualizado');
  comprobar(h.e.jornada === 0 && h.e.encargos.activo.restantes === 1 && !h.e.copa.enJuego,'La Copa avanzó la liga');
  pulsar(h,'Sede');
  pulsar(h,'Estrategia');
  pulsar(h,'Órdenes automáticas');
  pulsar(h,'Asedio');
  pulsar(h,'Prudente');
  pulsar(h,'Volver al plan');
  pulsar(h,'Bastión');
  pulsar(h,'Volver a sede');
  comprobar(h.e.plan === 'bastion', 'Elección de estrategia');
  h.jugar(true);
  await esperar(() => escena('TurnBattle'), 'combate de liga');
  // Conservar el motor y los eventos visuales, quitando solo las pausas de los turnos.
  const combate = escena('TurnBattle');
  comprobar(combate.cfg.blason.simbolo === 'luna','El combate no muestra el escudo del gremio');
  comprobar(combate.b.bonus.L.sello === 1.2, 'Sello de Bastión');
  comprobar(combate.b.bonus.L.ordenes.vanguardia === 'sello' && combate.b.bonus.L.ordenes.estilo === 'prudente','Órdenes del entrenador');
  combate.tw = combate.esperar = async () => {};
  await esperar(() => escena('Result'), 'resultado simulado');
  delete combate.tw; delete combate.esperar;
  const resultado = escena('Result');
  pulsar({capa:resultado.children},'Ver estadísticas');
  pulsar({capa:resultado.children},'Cerrar informe');
  pulsar({ capa: resultado.children }, 'Volver al gremio');
  await esperar(() => escena('Historia')?.e?.jornada === 1, 'guardar jornada simulada');
  const tiempos = [];
  comprobar(h.tab === 'plaza' && document.querySelector('#capa .toast'),'Resultado en la plaza');
  tocar('ir:liga');
  pulsar(h,'Calendario');
  pulsar(h,'1');
  pulsar(h,'Ver estadísticas');
  pulsar({capa:h.children},'Cerrar informe');
  pulsar(h,'30');
  comprobar(h.fecha === 29 && h.e.jornada === 1,'Consulta de una fecha futura');
  h.navegar('sede');
  comprobar(!h.e.plan,'Plan de jornada consumido');
  comprobar(h.e.encargos.completados === 1 && !h.e.encargos.activo, 'Regreso del encargo');
  for (let i = 1; i < 30; i++) {
    const inicio = performance.now();
    h.rapido();
    tiempos.push(performance.now() - inicio);
  }
  tiempos.sort((a,b) => a - b);
  comprobar(h.e.tabla.every(t => t.kf <= 150 && t.kc <= 150 && t.pts === 3 * t.g + t.e), 'Cómputo de KO y puntos');
  comprobar(h.e.tabla.reduce((s,t) => s + t.kf - t.kc, 0) === 0, 'Balance de KO');
  comprobar(h.e.finTemporada && h.e.tabla.every(t => t.pj === 30 && t.g + t.e + t.p === 30), 'Liga incompleta');
  comprobar(Object.keys(h.e.actas).length === 30 && Object.values(h.e.actas).every(a => Object.keys(a).length === 8),'Faltan actas');
  const saldo = Number(localStorage.getItem('gremio_cristales'));
  pulsar(h, 'Nueva temporada');
  comprobar(h.e.aldea.obras.puente === 'paso','Inauguración del puente');
  h.tab = 'aldea'; h.mostrar();
  h.tab = 'sede'; h.mostrar();
  pulsar(h,'Liga');
  pulsar(h,'Temporada');
  comprobar(h.e.historial[0].objetivo === 'Cazadores' && h.e.historial[0].servicios === 1,'Archivo anual');
  comprobar(h.e.temporada === 2 && h.e.jornada === 0, 'Cambio de temporada');
  comprobar(h.e.historial[0].distinciones.length && !h.e.rendimiento,'Distinciones anuales');
  h.capa.list.find(o => o.y === 510 && o.input?.enabled).emit('pointerdown');
  pulsar({capa:h.children},'Cerrar palmarés');
  pulsar(h,'Líderes de liga');
  pulsar(h,'Mi gremio');
  pulsar(h,'Sede');
  pulsar(h,'Equipo');
  tocar('ir:escuela');
  pulsar(h,'Enseñar');
  const profe = h.e.mentor;
  h.alinearAuto();
  comprobar(profe && !h.e.titulares.includes(profe),'Docente fuera del equipo');
  pulsar(h,'Volver a competir');
  comprobar(!h.e.mentor && h.e.plantel.includes(profe),'Regreso del docente');
  comprobar(Number(localStorage.getItem('gremio_cristales')) > saldo, 'Falta premio de temporada');
  h.tab = 'banners';
  h.mostrar();
  const navidad = window.__DATA.banners.banners.find(b => b.id === 'navidad');
  if (navidad.abierto !== false) {
    const antes = Number(localStorage.getItem('gremio_cristales'));
    const cerrado = window.__DATA.banners.banners.find(b => b.abierto === false);
    if (cerrado) {
      h.tirarBanner(cerrado, 1);
      comprobar(Number(localStorage.getItem('gremio_cristales')) === antes, 'El banner cerrado consume saldo');
    }
    h.tirarBanner(navidad, 10);
    h.tirarBanner(navidad, 1); // Un segundo clic antes de cerrar los premios no debe cobrar.
    comprobar(h.premiosGacha.length === 10 && Number(localStorage.getItem('gremio_cristales')) === antes - window.__DATA.banners.coste10, 'Multitirada');
  }
  // Solo en el perfil de pruebas, comprobar una colección completa y la última página.
  h.e.plantel = Object.keys(window.__DATA.personajes).filter(id => !id.endsWith('_inicio'));
  h.e.titulares = [];
  h.tab = 'coleccion'; h.mostrar();
  pulsar(h,'Álbum de vínculos');
  pulsar(h,'Proponer equipo');
  pulsar(h,'Aplicar alineación');
  comprobar(h.e.titulares.length === 5 && h.tab === 'alineacion','Propuesta de vínculo');
  tocar('ir:equipos');
  pulsar(h,'Guardar aquí');
  pulsar(h,'Volver');
  const esquema = h.e.formacion;
  tocar('forma:' + (esquema === '1-3-1' ? '2-2-1' : '1-3-1'));
  comprobar(h.e.formacion !== esquema,'Cambiar formación');
  tocar('ir:equipos');
  pulsar(h,'Usar equipo');
  comprobar(h.e.formacion === esquema,'Recuperar formación guardada');
  h.navegar('alineacion');
  tocar('mejor');
  const reserva = () => [...document.querySelectorAll('#capa [data-a^="entra:"]')].map(b => b.dataset.a.slice(6));
  comprobar(reserva().length === h.e.plantel.length - 5, 'La reserva no enseña todas las cartas');
  tocar('rol:especial');
  comprobar(reserva().length && reserva().every(id => window.__DATA.personajes[id].origen !== 'obra'), 'Filtro de promociones');
  tocar('rol:');
  const titulares = h.e.titulares.slice(), entra = reserva()[0];
  tocar('hueco:1');
  comprobar(String(h.e.titulares) === String(titulares), 'Elegir un hueco no cambia el equipo');
  tocar('entra:' + entra);
  comprobar(h.e.titulares.includes(entra) && new Set(h.e.titulares).size === 5 && titulares.filter(id => h.e.titulares.includes(id)).length === 4, 'Cambio de titular');
  h.navegar('despensa');
  const comensal = h.e.plantel.at(-1), oroAntes = h.e.oro = 5000;
  tocar('comida:crepes');
  tocar('ver:' + comensal);
  tocar('comprar');
  comprobar(h.e.mods[comensal].extra.velocidad >= 5 && h.e.oro < oroAntes, 'Comprar en el mercado');
  const v = await ir('Historia', 'Viaje');
  const figura = () => objetos(v.capa).find(o => o.texture?.key === 'ilu_frieren' && o.input);
  await esperar(figura, 'ilustración de Frieren');
  figura().emit('pointerdown');
  const boton = nombre => objetos(v.children).find(o => o.label?.text.replaceAll('\u200C','') === nombre);
  await esperar(() => boton('Ampliar ilustración'), 'ilustración en ficha');
  boton('Ampliar ilustración').rect.emit('pointerdown');
  comprobar(boton('Volver a la ficha'), 'Vista ampliada');
  boton('Volver a la ficha').rect.emit('pointerdown');
  boton('Cerrar').rect.emit('pointerdown');
  pulsar(v, 'Elegir a Frieren');
  for (let i = 0; i < 4; i++) elegir(v, 270);
  for (let i = 0; i < 16; i++) {
    while (v.e.fase === 'reclutar') elegir(v, 270);
    if (i % 4 === 0) {
      pulsar(v,'Carta del norte');
      pulsar(v,'Elegir');
      while (v.e.fase === 'reclutar') elegir(v,270);
      pulsar(v,'Leer el diario');
      pulsar(v,'Volver al camino');
    }
    const o = v.e.opciones.find(op => op.rival);
    comprobar(o && v.e.fase === 'mapa', 'Sin combate en etapa ' + i);
    v.e.paradaActual = o;
    v.e.fase = 'combate';
    v.procesarResultado('L');
    v.e.viajando = null;
    v.mostrar();
  }
  comprobar(v.e.ganado && v.e.victorias === 16, 'No se llega a Aureole');
  comprobar(Object.keys(v.e.cartas).length === 4,'Faltan cartas del norte');
  pulsar(v,'Leer el diario');
  pulsar(v,'Volver al final');
  let x = await ir('Viaje', 'Examen');
  x.empezar('stark_inicio');
  for (let i = 0; i < 4; i++) elegir(x, 300);
  pulsar(x,'Pergaminos · 3');
  pulsar(x,'Equipar Barrera');
  const sorteo = JSON.stringify(x.e.ultimoRival);
  x.combatir(false);
  await esperar(() => escena('Battle'), 'inicio del Examen');
  comprobar(escena('Battle').battle.bonus.L.sello === 1.25, 'Barrera en tiempo real');
  await ir('Battle', 'Title');
  x = await ir('Title', 'Examen');
  comprobar(x.e?.fase === 'hub' && x.e.vidas === 1 && x.e.ronda === 0 &&
    JSON.stringify(x.e.ultimoRival) === sorteo, 'Prueba interrumpida: se pierde progreso');
  x.procesarResultado('empate');
  comprobar(x.e.pergamino === 'barrera', 'Pergamino perdido tras interrupción o empate');
  comprobar(x.e.vidas === 1, 'El empate no debe gastar vida');
  x.procesarResultado('R');
  comprobar(x.e.usados.includes('barrera') && !x.e.pergamino, 'Consumo tras derrota');
  comprobar(x.e.vidas === 0 && x.e.fase === 'hub', 'Segunda oportunidad');
  for (let i = 0; i < 5; i++) {
    comprobar(x.e.ultimoRival.titulares.length === 5 && x.e.fase === 'hub', 'Prueba ' + i);
    x.procesarResultado('L');
    x.mostrar();
    if (i < 4) {
      const opcion = cx => x.capa.list.find(o => o.x === cx && o.y === 300 && o.rect).rect.emit('pointerdown');
      const ver = cx => {
        opcion(cx);
        const lista = x.e.ofertas.slice();
        pulsar(x, 'Volver');
        return lista.join(',');
      };
      const fichajes = ver(240);
      const hechizos = ver(1040);
      comprobar(fichajes && hechizos, 'Recompensa vacía');
      if (i === 0) {
        await ir('Examen','Title');
        x = await ir('Title','Examen');
      }
      comprobar(ver(240) === fichajes && ver(1040) === hechizos, 'Se ha repetido el sorteo al volver');
      if (i === 0) {
        opcion(240);
        elegir(x, 300);
        comprobar(x.e.plantel.length === 6, 'No se incorpora el fichaje');
      } else if (i === 1) {
        opcion(1040);
        opcion(240);
        const aprender = x.capa.list.find(o => o.activo && o.label?.text.startsWith('Olvidar'));
        comprobar(aprender, 'No hay destinatarios para el hechizo');
        aprender.rect.emit('pointerdown');
        comprobar(Object.values(x.e.mods).some(m => m.habilidades), 'Falta el hechizo aprendido');
      } else opcion(640);
      comprobar(!x.e.ofertasRecompensa, 'Recompensas antiguas sin limpiar');
    }
  }
  comprobar(x.e.ganado && x.e.ronda === 5, 'Examen sin final');
  await ir('Examen','Title');
  const semanal = await ir('Title','Semanal');
  pulsar(semanal,'Ajustar por rol');
  pulsar(semanal,'Jugar desafío');
  await esperar(() => escena('TurnBattle'),'desafío semanal');
  const duelo = escena('TurnBattle');
  duelo.tw = duelo.esperar = async () => {};
  await esperar(() => {
    if (escena('Result')) return true;
    if (duelo.modo === 'menu') duelo.turnoAuto();
    return false;
  },'resultado semanal');
  delete duelo.tw; delete duelo.esperar;
  pulsar({capa:escena('Result').children},'Volver al desafío');
  await esperar(() => escena('Semanal')?.marca?.intentos === 1,'marca semanal');
  pulsar(semanal,'A la aldea');
  await esperar(() => escena('Historia')?.tab === 'plaza','regresar a la aldea');
  // Los modos ya jugados han traído experiencia y pergaminos: se gastan en Mejorar.
  const hg = escena('Historia');
  comprobar(hg.e.bolsa?.exp >= 38 && hg.e.bolsa.pergaminos.length === 3,'Premios del Viaje y del Examen para el gremio');
  hg.navegar('progreso');
  const elegido = hg.pr.id, media0 = hg.mediaDe(elegido);
  tocar('subir');
  comprobar(hg.e.mods[elegido].nivel >= 1 && hg.mediaDe(elegido) > media0,'Subir de nivel');
  tocar('leer');
  document.querySelector('#capa [data-a^="aprender:"]:not(:disabled)').click();
  tocar('hueco:0');
  document.querySelector('#capa [data-a^="poner:"]').click();
  comprobar(hg.e.bolsa.pergaminos.length === 2 && hg.e.mods[elegido].habilidades,'Aprender un hechizo');
  hg.navegar('plaza');
  tocar('lugar:Torre sin fin');
  tocar('modo:3');
  comprobar(html('volver') && html('paso:0'),'Entrada de la Torre');
  tocar('entrar');
  await esperar(() => escena('Torre'),'subir a la Torre desde la aldea');
  const torre = escena('Torre');
  comprobar(torre.partida.actual.propio?.cartas.length === 5,'Subir con tu gremio');
  pulsar(torre,'Elegir ruta');
  const puerta = torre.partida.actual.rivales[1].nombre;
  await ir('Torre','Title');
  await ir('Title','Torre');
  comprobar(torre.partida.actual.puerta === 1,'Ruta de torre sin guardar');
  pulsar(torre,'Ver simulación');
  await esperar(() => escena('TurnBattle'),'simular planta');
  const planta = escena('TurnBattle');
  comprobar(planta.cfg.rival.nombre === puerta,'Rival de otra ruta');
  planta.tw = planta.esperar = async () => {};
  await esperar(() => escena('Result'),'resultado de torre');
  delete planta.tw; delete planta.esperar;
  pulsar({capa:escena('Result').children},'Volver a la torre');
  await esperar(() => escena('Torre'),'regreso a torre');
  if (torre.partida.actual.fase === 'botin') pulsar(torre,'Recoger');
  comprobar(torre.partida.actual.fase === 'puertas','Segunda planta o reintento');
  pulsar(torre,'Retirarse');
  pulsar(torre,'Terminar ascenso');
  comprobar(torre.partida.actual.fase === 'fin','Retirada');
  await ir('Torre','Title');
  const menu = await ir('Title','Menu');
  pulsar(menu,'Duelo local o IA');
  // Hoja sintética efímera. No se guarda ningún recurso de prueba.
  const hoja = document.createElement('canvas');
  hoja.width = 128; hoja.height = 64;
  hoja.getContext('2d').fillRect(20,20,16,16);
  const prueba = window.__DATA.torre.grupos[0].cartas[0];
  const previa = window.__DATA.animaciones[prueba];
  window.__DATA.animaciones[prueba] = { ruta:hoja.toDataURL(),reposo:{fps:5,cuadros:[0]},ataque:{fps:12,cuadros:[1,0]} };
  pulsar(menu,'Comenzar duelo');
  await esperar(() => escena('TurnBattle')?.modo === 'relevo','primer jugador');
  const local = escena('TurnBattle');
  const animado = [...local.vista.entries()].find(([u]) => u.id === prueba)[1].img;
  await esperar(() => animado.atacar,'cargar hoja de movimiento');
  animado.atacar();
  comprobar(animado.anims.currentAnim.key.endsWith('_ataque'),'No se reproduce el ataque');
  await esperar(() => animado.anims.currentAnim?.key.endsWith('_reposo'),'volver al reposo');
  if (previa) window.__DATA.animaciones[prueba] = previa;
  else delete window.__DATA.animaciones[prueba];
  local.tw = local.esperar = async () => {};
  const pasar = () => pulsar({capa:local.children},'Elegir órdenes');
  pasar();
  comprobar(local.actual.equipo === 'L','Debe comenzar el lado izquierdo');
  local.turnoAuto();
  comprobar(local.modo === 'relevo' && local.acciones.size === 0 && local.ordenesUno.size === 5 &&
    local.filas.every(f => !f.accion.text && f.u.equipo === 'R'),'Órdenes del adversario visibles');
  pasar();
  comprobar(local.actual.equipo === 'R','Turno derecho');
  local.tecla('1');
  comprobar(local.objetivos.every(u => u.equipo === 'L'),'Objetivos del jugador 2');
  local.volver();
  await esperar(() => {
    if (escena('Result')) return true;
    if (local.modo === 'relevo') pasar();
    if (local.modo === 'menu') local.turnoAuto();
    return false;
  },'resultado de dos jugadores');
  delete local.tw; delete local.esperar;
  pulsar({capa:escena('Result').children},'Elegir equipos');
  await esperar(() => escena('Menu'),'elegir equipos tras duelo');
  await ir('Menu','Title');
  await ir('Title','Aula');
  const aula = escena('Aula');
  pulsar(aula,'Sello');
  comprobar(!aula.res.exito,'No se protege el sello');
  for (const [i,nombre] of ['Linie','Aura','Fern','Richter','Denken','Sello'].entries()) {
    if (i) pulsar(aula,'Siguiente ejercicio');
    pulsar(aula,nombre);
    comprobar(aula.res.exito,'Ejercicio de ' + nombre);
  }
  pulsar(aula,'A la aldea');
  await esperar(() => escena('Historia')?.tab === 'plaza','salir del aula');
  // Los cinco modos abren su entrada desde la plaza.
  for (const i of [1,2,3,4,5]) {
    escena('Historia').abrirModo(i);
    comprobar(html('entrar') && html('entrar').disabled === (i === 5),'Entrada del modo ' + i);
  }
  comprobar(!errores.length, errores.join(' / '));
  return 'Jornada rápida con redibujado en Chrome · mediana ' + tiempos[14].toFixed(1) + ' ms. Liga de 30 jornadas, temporada 2, Viaje de 16 etapas y 5 pruebas de Examen completados.';
}
