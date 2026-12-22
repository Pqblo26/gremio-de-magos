import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, configFile: false });
after(() => vite.close());
const premios = await vite.ssrLoadModule('/src/core/recompensasExamen.js');

const tactica = await vite.ssrLoadModule('/src/core/tacticaExamen.js');
const { DATA } = await vite.ssrLoadModule('/src/core/data.js');
const { Battle } = await vite.ssrLoadModule('/src/battle/Battle.js');
const meritos = await vite.ssrLoadModule('/src/core/meritosExamen.js');
const honor = await vite.ssrLoadModule('/src/core/honorExamen.js');
const seleccion = await vite.ssrLoadModule('/src/core/seleccionExamen.js');
const oral = await vite.ssrLoadModule('/src/core/oralExamen.js');
const sorteos = await vite.ssrLoadModule('/src/core/convocatoriaExamen.js');
const { expediente, diplomas } = await vite.ssrLoadModule('/src/core/diplomasExamen.js');
const { resolverDuelo, TECNICAS, multEscuela } = await vite.ssrLoadModule('/src/battle/rules.js');

function partida() {
  const titulares = ['fern_inicio', 'stark', 'eisen', 'land', 'sein'];
  return {
    fase: 'fichar', titulares, plantel: [...titulares], ofertas: ['denken', 'aura', 'edel'],
    mods: { stark: { nivel: 2 } }, usados: ['temple'], cristales: 30,
  };
}

test('El relevo compara los niveles sin cambiar el equipo. Fichar solo añade un suplente', () => {
  const e = partida();
  const antes = structuredClone(e);
  const media = (id, nivel = 0) => (id === 'denken' ? 60 : 50) + nivel * 5;
  assert.deepEqual(premios.compararFichaje(e, 'denken', media), { actual: 52, relevos: [54, 52, 54, 54, 54] });
  assert.deepEqual(e, antes);
  assert.ok(!premios.fichar(e, 'serie'));
  assert.ok(premios.fichar(e, 'denken'));
  assert.ok(!premios.fichar(e, 'denken'));
  assert.deepEqual(e, { ...antes, plantel: [...antes.plantel, 'denken'] });
  e.plantel.push('ubel', 'heiter');
  assert.ok(!premios.fichar(e, 'aura'));
});

test('Recupera el sorteo visible de partidas antiguas sin pisar la otra oferta', () => {
  for (const fase of ['fichar', 'copiar', 'copiarUnidad']) {
    const e = partida();
    e.fase = fase;
    const tipo = fase === 'fichar' ? fase : 'copiar';
    if (tipo === 'copiar') e.ofertas = ['zoltraak', 'defensa'];
    assert.ok(premios.conservarOfertas(e));
    assert.deepEqual(e.ofertasRecompensa[tipo], e.ofertas);
    assert.ok(!premios.conservarOfertas(e));
  }
});

test('Compara la técnica aprendida, respeta las demás y solo permite confirmar una vez', () => {
  const e = partida();
  Object.assign(e, { fase: 'copiarUnidad', hechizo: 'zoltraak', ofertas: ['zoltraak', 'defensa'] });
  e.mods.stark.habilidades = ['tajo', 'defensa', 'provocar'];
  e.mods.fern_inicio = { habilidades: ['zoltraak', 'rafaga', 'defensa'] };
  const antes = structuredClone(e);
  const cambio = premios.compararCopia(e, 'stark', 1);
  assert.equal(cambio.pierde, 'defensa');
  assert.equal(cambio.aprende, 'zoltraak');
  assert.equal(premios.compararCopia(e, 'fern_inicio', 1), null);
  assert.equal(premios.compararCopia(e, 'stark', 3), null);
  assert.equal(premios.compararCopia(e, 'aura', 0), null);
  assert.ok(!premios.copiar(e, { ...cambio, pierde: 'tajo' }));
  assert.deepEqual(e, antes);
  assert.ok(premios.copiar(e, cambio));
  assert.ok(!premios.copiar(e, cambio));
  antes.mods.stark.habilidades[1] = 'zoltraak';
  antes.mods.stark.archivo = ['golpe_relampago','defensa'];
  antes.hechizo = null;
  assert.deepEqual(e, antes);
});

test('Puede enseñar a un suplente sin modificar la carta original', () => {
  const e = partida();
  e.plantel.push('aura');
  const originales = premios.tecnicas(e, 'aura');
  const hechizo = ['tajo', 'defensa', 'zoltraak', 'provocar'].find(h => !originales.includes(h));
  Object.assign(e, { fase: 'copiarUnidad', hechizo, ofertas: [hechizo] });
  assert.ok(premios.copiar(e, premios.compararCopia(e, 'aura', 2)));
  assert.equal(e.mods.aura.habilidades[2], hechizo);
  assert.ok(!originales.includes(hechizo));
});


test('La mesa coincide con los puestos y vínculos del motor en todas las formaciones', () => {
  const e = partida();
  const rivales = DATA.examen.pruebas.at(-1).fijo.titulares;
  for (const formacion of Object.keys(DATA.formaciones)) {
    const plan = tactica.analizarEquipo(e.titulares, formacion, rivales);
    const b = new Battle({ simular: true, L: { cartas: e.titulares, formacion }, R: { cartas: rivales, formacion } });
    assert.deepEqual(plan.filas.map(f => [f.id, f.rol, f.fuera, f.aliados.length]),
      b.aliados('L').map(u => [u.id, u.rol, u.fueraDeRol, u.vinculos.length]));
  }
});

test('Aplicar exige cinco miembros distintos del plantel y conserva al saliente', () => {
  const e = partida();
  e.fase = 'hub';
  e.plantel.push('aura');
  const ids = [...e.titulares.slice(0,4), 'aura'];
  assert.ok(!tactica.aplicarEquipo(e, [...ids.slice(0,4), 'stark'], '2-2-1'));
  assert.ok(!tactica.aplicarEquipo(e, ids, 'otra'));
  assert.ok(tactica.aplicarEquipo(e, ids, '1-3-1'));
  assert.deepEqual(e.titulares, ids);
  assert.ok(e.plantel.includes('sein'));
});

test('El ensayo vuelve a la preparación incluso tras recargar, sin consumir nada', () => {
  for (const resultado of ['L','R','empate',undefined]) {
    const e = { ...partida(), ensayo: true, fase: 'combate', ronda: 3, vidas: 1, pergamino: 'flujo' };
    const antes = structuredClone(e);
    assert.ok(tactica.resolverEnsayo(e,resultado));
    delete antes.ensayo;
    assert.deepEqual(e, { ...antes, fase: 'hub', aviso: e.aviso });
    assert.ok(!tactica.resolverEnsayo(e,resultado));
  }
});

test('Los ocho retos se aplican sin acumular efectos ni modificar el rival', () => {
  for (const [ronda, pareja] of DATA.examen.retos.entries()) {
    for (const r of pareja) {
      const e = { ...partida(), ronda, fase:'hub', pergamino:'barrera', ultimoRival:{ titulares:['aura'], mods:{aura:{nivel:2}} } };
      assert.ok(meritos.elegirReto(e,r.id));
      const antes = structuredClone(e);
      const cfg = meritos.prepararPrueba(e);
      assert.deepEqual(meritos.prepararPrueba(e),cfg);
      assert.deepEqual(e,antes);
      assert.equal(cfg.bonus.sello,1.25*(r.propio?.sello || 1));
      assert.equal(cfg.rival.mods.aura.nivel,2);
      assert.deepEqual(cfg.rival.mods.aura.extra,r.extra);
      assert.deepEqual(cfg.rival.bonus,r.rival || {});
      assert.ok(meritos.elegirReto(e,null));
      assert.equal(meritos.prepararPrueba(e).rival,e.ultimoRival);
    }
  }
});

test('El reto concede un único crédito tras vencer y la lección se suma a Temple sin gastarlo', () => {
  const e = { ...partida(), ronda:0, fase:'hub', usados:[], pergamino:'temple' };
  assert.ok(!meritos.elegirReto(e,'asedio'));
  assert.ok(meritos.elegirReto(e,'fragil'));
  e.fase='combate';
  e.ensayo=true;
  meritos.cerrarReto(e,'L');
  delete e.ensayo;
  for (const r of ['empate','R']) meritos.cerrarReto(e,r);
  assert.equal(meritos.creditos(e),0);
  meritos.cerrarReto(e,'L');
  meritos.cerrarReto(e,'L');
  assert.equal(meritos.creditos(e),1);
  e.fase='hub';
  e.ronda++;
  assert.ok(!meritos.estudiar(e,'aura','impacto'));
  assert.ok(meritos.estudiar(e,'stark','impacto'));
  assert.equal(e.mods.stark.nivel,2);
  assert.equal(e.mods.stark.extra.poder,4);
  assert.equal(meritos.prepararPrueba(e).mods.stark.extra.poder,9);
  assert.equal(meritos.creditos(e),0);
  assert.ok(!meritos.estudiar(e,'land','ritmo'));
  e.meritos[1]='eco';
  assert.ok(!meritos.estudiar(e,'stark','guardia'));
  assert.ok(meritos.estudiar(e,'land','ritmo'));
});

test('El acta resume reintentos, conserva los titulares y omite ensayos', () => {
  const e = { ...partida(), fase:'combate', ronda:0, reto:'fragil', ultimoRival:{nombre:'Prueba'} };
  honor.registrarIntento(e,'empate');
  honor.registrarIntento(e,'L');
  e.ensayo=true;
  honor.registrarIntento(e,'R');
  e.titulares.pop();
  assert.equal(e.acta[0].intentos,2);
  assert.equal(e.acta[0].resultado,'L');
  assert.equal(e.acta[0].titulares.length,5);
  assert.equal(e.acta[0].reto,'Cristal fino');
});

test('El honor exige aprobar y solo permite un resultado, sin alterar la partida oficial', () => {
  for (const h of DATA.examen.honor) for (const res of ['L','R','empate']) {
    const e = { ...partida(), fase:'fin', ronda:5, cristales:350 };
    assert.equal(honor.iniciarHonor(e,h.id),null);
    e.ganado=true;
    if (h.aciertos) e.oral = Array.from({length:h.aciertos},()=>({correcta:true}));
    const antes=structuredClone(e);
    const cfg=honor.iniciarHonor(e,h.id);
    assert.ok(cfg.rival.titulares.every(id=>DATA.personajes[id].origen==='obra'));
    if (h.id==='espejo') {
      assert.deepEqual(cfg.rival.mods,e.mods);
      assert.notEqual(cfg.rival.mods,e.mods);
    } else {
      for (const id of h.titulares) assert.equal(cfg.rival.mods[id].nivel,h.nivel);
    }
    assert.ok(honor.cerrarHonor(e,res));
    assert.equal(honor.iniciarHonor(e,h.id),null);
    assert.deepEqual(e,{...antes,honor:{id:h.id,resultado:res}});
  }
});

test('Cerrar la pestaña en la prueba de honor conserva el aprobado y permite volver', () => {
  const e = { ...partida(), fase:'fin', ganado:true, ronda:5 };
  honor.iniciarHonor(e,'espejo');
  assert.ok(honor.cerrarHonor(e));
  assert.equal(e.fase,'fin');
  assert.ok(honor.iniciarHonor(e,'heroes'));
});

test('La alternativa del reclutamiento conserva el rol, el sorteo y el límite tras recargar', () => {
  const e = { fase:'draft', draft:3, plantel:['fern_inicio','edel','laufen','draht'], ofertas:['stoltz','land','sein'] };
  const originales = [...e.ofertas];
  assert.ok(seleccion.buscarAlternativa(e,1,()=>0));
  const nueva = e.ofertas[1];
  assert.equal(DATA.personajes[nueva].rol,'media');
  assert.equal(DATA.personajes[nueva].rareza,'plata');
  assert.ok(!nueva.endsWith('_inicio'));
  assert.ok(!originales.includes(nueva));
  const vuelta = JSON.parse(JSON.stringify(e));
  assert.ok(!seleccion.buscarAlternativa(vuelta,0));
  assert.ok(seleccion.alternar(vuelta,1));
  assert.deepEqual(vuelta.ofertas,originales);
  assert.ok(seleccion.alternar(vuelta,1));
  assert.equal(vuelta.ofertas[1],nueva);
  vuelta.draft++;
  assert.ok(!seleccion.alternar(vuelta,1));
  assert.deepEqual(seleccion.afinidades(['fern_inicio','stark_inicio'],'frieren'),['fern_inicio','stark_inicio']);
});

test('Sin suplentes válidos de plata no se gasta la búsqueda ni se rebaja la rareza', () => {
  const e = { fase:'draft', draft:3, plantel:['fern_inicio','sein','methode','lernen'], ofertas:['stoltz','land','milliarde'] };
  assert.ok(!seleccion.buscarAlternativa(e,2));
  assert.ok(!e.alternativa);
});

test('El grimorio recupera originales y copias anteriores sin duplicar ni transferir técnicas', () => {
  const e = { ...partida(), fase:'hub' };
  e.mods.stark.habilidades = ['tajo','defensa','provocar'];
  assert.deepEqual(premios.reserva(e,'stark'),['golpe_relampago']);
  assert.ok(premios.recuperar(e,'stark',1,'golpe_relampago'));
  assert.ok(!premios.recuperar(e,'stark',2,'golpe_relampago'));
  assert.ok(!premios.recuperar(e,'land',0,'defensa'));
  assert.ok(!premios.recuperar(e,'stark',3,'defensa'));
  const vuelta = JSON.parse(JSON.stringify(e));
  assert.ok(premios.recuperar(vuelta,'stark',0,'defensa'));
  assert.deepEqual(premios.reserva(vuelta,'stark'),['tajo']);
  assert.equal(vuelta.mods.stark.nivel,2);
  Object.assign(vuelta,{fase:'copiarUnidad',hechizo:'tajo',ofertas:['tajo']});
  assert.equal(premios.compararCopia(vuelta,'stark',1),null);
  assert.ok(!premios.recuperar(vuelta,'stark',0,'tajo'));
});

test('Solo apoya un suplente. Los efectos de lección, apoyo, pergamino y reto no contaminan el guardado', () => {
  const e = { ...partida(), fase:'hub', ronda:0, usados:[], pergamino:'temple', meritos:{}, ultimoRival:{titulares:[]} };
  e.plantel.push('aura','himmel','heiter');
  e.mods.stark.extra = { poder:4 };
  assert.ok(!tactica.aplicarEquipo(e,e.titulares,'2-2-1','stark'));
  assert.ok(tactica.aplicarEquipo(e,e.titulares,'2-2-1','aura'));
  const deMedia = meritos.prepararPrueba(e);
  assert.equal(deMedia.mods.stark.extra.poder,11);
  assert.equal(deMedia.mods.aura.extra.poder,5);
  assert.equal(e.mods.stark.extra.poder,4);
  e.pergamino='barrera';
  meritos.elegirReto(e,'fragil');
  tactica.aplicarEquipo(e,e.titulares,'2-2-1','himmel');
  assert.equal(meritos.prepararPrueba(e).bonus.sello,1.25*1.12*0.7);
  e.pergamino='flujo';
  tactica.aplicarEquipo(e,e.titulares,'2-2-1','heiter');
  assert.equal(meritos.prepararPrueba(e).bonus.coste,0.8*0.92);
  tactica.aplicarEquipo(e,e.titulares,'2-2-1');
  assert.equal(meritos.prepararPrueba(e).bonus.coste,0.8);
});

test('Las preguntas se apoyan en el motor y solo una de las tres respuestas es válida', () => {
  const e = { ...partida(), inicial:'fern_inicio', fase:'hub' };
  const id = nombre => TECNICAS.find(t=>t.nombre===nombre).id;
  const escuela = nombre => Object.keys(DATA.escuelas.escuelas).find(k=>DATA.escuelas.escuelas[k].nombre===nombre);
  for (const [ronda,modelo] of DATA.examen.oral.entries()) {
    e.ronda = ronda;
    for (const rival of Object.keys(DATA.personajes)) {
      e.ultimoRival = { titulares:[rival] };
      const q = oral.pregunta(e);
      assert.equal(new Set(q.opciones).size,3);
      assert.ok(!q.texto.includes('{') && !q.explicacion.includes('{'));
      const correctas = q.opciones.filter(op => {
        if (modelo.tipo==='ataque') return multEscuela(escuela(op),escuela(q.rival))>1;
        if (modelo.tipo==='defensa') return multEscuela(escuela(q.rival),escuela(op))<1;
        if (modelo.tipo==='cadena') assert.equal(resolverDuelo(id(q.rival),id(q.pista),1,99),'L');
        return resolverDuelo(id(op),id(q.rival),1,99)==='L';
      });
      assert.deepEqual(correctas,[q.solucion]);
    }
  }
});

test('El oral conserva errores al recargar y el cuarto acierto abre el duelo secreto solo tras aprobar', () => {
  const e = { ...partida(), inicial:'stark_inicio', fase:'hub', ultimoRival:{titulares:['aura','fern']} };
  for (let ronda=0; ronda<5; ronda++) {
    e.ronda=ronda;
    const q=oral.pregunta(e);
    assert.ok(!oral.responder(e,'otra'));
    assert.ok(oral.responder(e,ronda ? q.solucion : q.opciones.find(o=>o!==q.solucion)));
    const vuelta=JSON.parse(JSON.stringify(e));
    assert.equal(vuelta.oral[ronda].texto,q.texto);
    assert.equal(vuelta.oral[ronda].explicacion,q.explicacion);
    assert.deepEqual(oral.pregunta(vuelta),q);
    assert.ok(!oral.responder(vuelta,q.solucion));
    assert.equal(oral.aciertos(vuelta),ronda);
    assert.equal(honor.iniciarHonor(e,'catedra'),null);
  }
  e.ganado=true;
  e.fase='fin';
  e.ronda=5;
  assert.equal(honor.iniciarHonor({...e,oral:{}},'catedra'),null);
  assert.ok(honor.iniciarHonor(e,'catedra'));
});

test('Los diplomas conservan el récord antiguo y no se duplican al volver del duelo', () => {
  const viejo = { pruebas:5, inicial:'fern_inicio', otroCampo:true };
  assert.deepEqual(expediente(viejo).diplomas,['fern_inicio']);
  const e = { ...partida(), inicial:'stark_inicio', fase:'fin', ronda:5, ganado:true, vidas:1, usados:[],
    oral:Array(5).fill({correcta:true}), meritos:['fragil','eco','caza','pulso'] };
  e.plantel.push('aura');
  e.mods.stark.habilidades = ['tajo','defensa','provocar'];
  const fin = expediente(viejo,e);
  assert.equal(fin.inicial,'fern_inicio');
  assert.equal(fin.otroCampo,true);
  assert.ok(fin.diplomas.includes('versatil'));
  assert.deepEqual(new Set(fin.diplomas),new Set(['fern_inicio','stark_inicio','invicto','austero','versatil','merito','oral']));
  e.honor={id:'espejo',resultado:'L'};
  const completo = expediente(fin,e);
  assert.equal(completo.diplomas.length,8);
  assert.deepEqual(expediente(completo,e),completo);
  assert.deepEqual(expediente(completo,{...partida(),ronda:0}),completo);
  assert.equal(new Set(diplomas.map(d=>d.id)).size,12);
});

test('La práctica conjunta requiere un suplente de apoyo y haber copiado una técnica', () => {
  const e = { ...partida(), fase:'hub', ronda:3, pergamino:'temple', usados:[] };
  e.plantel.push('aura');
  assert.ok(!tactica.aplicarEquipo(e,e.titulares,'2-2-1','aura','defensa'));
  e.mods.stark.habilidades = ['tajo','defensa','provocar'];
  assert.ok(!tactica.aplicarEquipo(e,e.titulares,'2-2-1',null,'asalto'));
  assert.ok(!tactica.aplicarEquipo(e,e.titulares,'2-2-1','aura','inventada'));
  assert.ok(tactica.aplicarEquipo(e,e.titulares,'2-2-1','aura','defensa'));
  const copia = structuredClone(e);
  const defensa = meritos.prepararPrueba(e);
  assert.deepEqual(defensa.mods.stark.extra,{poder:7,defensa:10,vida:12});
  assert.deepEqual(defensa.mods.aura.extra,{poder:5,defensa:5});
  assert.deepEqual(e,copia);
  assert.ok(tactica.aplicarEquipo(e,e.titulares,'2-2-1','aura','asalto'));
  assert.deepEqual(meritos.prepararPrueba(e).mods.stark.extra,{poder:11,defensa:5,velocidad:5});
  assert.ok(tactica.aplicarEquipo(e,e.titulares,'2-2-1'));
  assert.deepEqual(meritos.prepararPrueba(e).mods.stark.extra,{poder:5,defensa:5});
  assert.equal(e.practica,undefined);
});

test('Los códigos conservan ceros iniciales y separan los sorteos sin tocar el azar global', () => {
  assert.deepEqual(sorteos.convocatoria('0005'),{codigo:'0005',simulacro:true});
  assert.ok(!sorteos.codigoValido('00050'));
  assert.ok(!sorteos.codigoValido('5e02'));
  assert.ok(!sorteos.convocatoria().simulacro);
  assert.equal(sorteos.generador(partida(),'copiar'),Math.random);
  for (const codigo of ['0000','1709','9999']) {
    const e = { ...partida(), codigo, ronda:0, draft:0 };
    const rival = sorteos.rivalDePrueba(e);
    const draft = sorteos.aspirantes(e);
    const guardado = structuredClone(e);
    sorteos.fichajes(e);
    sorteos.aspirantes({...e,draft:2});
    assert.deepEqual(sorteos.rivalDePrueba(guardado),rival);
    assert.deepEqual(sorteos.aspirantes(guardado),draft);
    e.ultimoRival = rival;
    assert.deepEqual(sorteos.copias(e),sorteos.copias(structuredClone(e)));
    assert.deepEqual(sorteos.fichajes(e),sorteos.fichajes(guardado));
    assert.deepEqual(sorteos.rivalDePrueba({...e,plantel:['fern_inicio']}),rival);
  }
});

test('El sorteo de cada ronda respeta roles, identidades, nivel, rarezas y la escolta final', () => {
  for (const inicial of sorteos.INICIALES) for (let i=0;i<24;i++) {
    const e={codigo:String(391*i).padStart(4,'0'),plantel:[inicial]};
    for (e.draft=0;e.draft<4;e.draft++) {
      const ids=sorteos.aspirantes(e);
      assert.deepEqual(ids.map(id=>DATA.personajes[id].rol),sorteos.ROLES);
      if (e.draft===3) assert.ok(ids.every(id=>DATA.personajes[id].rareza==='plata'));
      e.plantel.push(ids[(e.draft+i)%3]);
    }
    for (e.ronda=0;e.ronda<5;e.ronda++) {
      const r=sorteos.rivalDePrueba(e);
      const prueba=DATA.examen.pruebas[e.ronda];
      assert.equal(new Set(r.titulares).size,5);
      assert.ok(r.titulares.every(id=>r.mods[id].nivel===prueba.nivel));
      if (prueba.fijo) assert.deepEqual(r.titulares,prueba.fijo.titulares);
      if (!e.ronda) continue;
      const fichas=sorteos.fichajes(e);
      assert.equal(fichas.length,3);
      assert.equal(new Set([...fichas,...e.plantel].map(id=>DATA.personajes[id].base)).size,8);
      assert.ok(fichas.every(id=>DATA.personajes[id].origen==='obra'&&!id.endsWith('_inicio')));
      assert.ok(fichas.filter(id=>DATA.personajes[id].rareza==='leyenda').length<=(e.ronda>2?1:0));
    }
  }
});

test('Los quince relevos por formación anticipan los puestos y vínculos sin modificar el sorteo', () => {
  const e=partida();
  const antes=structuredClone(e);
  for (const formacion of Object.keys(DATA.formaciones)) for (const id of e.ofertas) {
    const cambios=tactica.compararPuestos(e,id,formacion);
    cambios.forEach(({fuera,vinculos},i)=>{
      const cartas=[...e.titulares.filter(t=>t!==e.titulares[i]),id];
      const b=new Battle({simular:true,L:{cartas,formacion},R:{cartas:e.titulares,formacion}});
      assert.equal(fuera,b.aliados('L').filter(u=>u.fueraDeRol).length);
      assert.equal(vinculos,b.aliados('L').reduce((n,u)=>n+u.vinculos.length,0)/2);
    });
  }
  assert.deepEqual(e,antes);
});

test('El tribunal fijo varía la última pregunta según la convocatoria, sin cambiar al recargar', () => {
  const e={inicial:'fern_inicio',ronda:4,ultimoRival:DATA.examen.pruebas[4].fijo};
  const soluciones=new Set();
  for (let i=0;i<60;i++) {
    e.codigo=String(i).padStart(4,'0');
    const q=oral.pregunta(e);
    assert.deepEqual(q,oral.pregunta(structuredClone(e)));
    soluciones.add(q.solucion);
  }
  assert.equal(soluciones.size,6);
});

test('El acta conserva el apoyo y la práctica del último intento oficial de cada ronda', () => {
  const e = { ...partida(), fase:'combate', ronda:0, ultimoRival:{nombre:'Prueba'} };
  e.plantel.push('aura');
  e.mods.stark.habilidades = ['tajo','defensa','provocar'];
  e.apoyo = 'aura';
  e.practica = 'defensa';
  honor.registrarIntento(e,'R');
  const recarga = JSON.parse(JSON.stringify(e));
  assert.equal(recarga.acta[0].apoyo,'aura');
  assert.equal(recarga.acta[0].practica,'Cobertura');
  delete recarga.apoyo;
  delete recarga.practica;
  honor.registrarIntento(recarga,'L');
  assert.equal(recarga.acta[0].apoyo,undefined);
  assert.equal(recarga.acta[0].practica,undefined);
  assert.equal(recarga.acta[0].intentos,2);
});

test('El sello se abre al caer sus defensores y un golpe corta la orden de atacarlo', () => {
  const e = partida();
  const rivales = DATA.examen.pruebas.at(-1).fijo.titulares;
  const nuevo = () => new Battle({ simular: true, L: { cartas: e.titulares, formacion: '2-2-1' }, R: { cartas: rivales, formacion: '2-2-1' } }, () => 0.5);
  const dano = caidos => {
    const b = nuevo();
    b.enemigos('L').slice(0, caidos).forEach(u => { u.ko = true; });
    const antes = b.sellos.R.vida;
    b.danarSello(b.aliados('L')[0], b.sellos.R, 1);
    return antes - b.sellos.R.vida;
  };
  assert.ok(dano(0) < dano(1) && dano(1) < dano(2) && dano(2) > dano(0) * 5);

  const b = nuevo();
  const [u] = b.aliados('L'), [rival] = b.enemigos('L');
  assert.equal(b.ordenSello(u), true);
  b.danar(rival, u, 0.1);
  assert.equal(u.orden, null);
  assert.equal(b.ordenSello(u), false);
  u.selloCd = 0;
  assert.equal(b.ordenSello(u), true);
});
