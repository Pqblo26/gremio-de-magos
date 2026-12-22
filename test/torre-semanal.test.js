import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,ws:false,watch:null}});
after(()=>vite.close());
const cargar = nombre=>vite.ssrLoadModule('/src/core/'+nombre+'.js');
const { DATA } = await cargar('data');
const { torreNueva, reanudarTorre, configurarTorre, recoger } = await cargar('torre');
const { desafio, configurar, recuperarEquipo, iniciarSemanal, registrarSemanal, marca } = await cargar('semanal');
const azar = ()=>0.31;
const memoria = new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>memoria.get(k) ?? null, setItem:(k,v)=>memoria.set(k,v),
}});
const { guardarPendiente, recogerPendiente } = await cargar('pendiente');

test('Torre cobra cada abandono una sola vez sin volver a sortear las puertas',()=>{
  const partida={actual:torreNueva(0,azar)}, e=partida.actual;
  const rivales=structuredClone(e.rivales);
  // La primera interrupción se perdona; la segunda en la misma planta ya cuenta.
  e.fase='combate';
  reanudarTorre(partida,{},azar);
  assert.equal(e.intentos,DATA.torre.vidas);
  assert.equal(e.fase,'puertas');
  for (let i=1;i<=DATA.torre.vidas;i++) {
    e.cortes=1;
    e.fase='combate';
    reanudarTorre(partida,{},azar);
    reanudarTorre(partida,{},azar);
    assert.deepEqual(e.rivales,rivales);
    assert.equal(e.intentos,DATA.torre.vidas-i);
    assert.equal(e.derrotas,i);
  }
  assert.equal(e.fase,'fin');
});

test('Torre respeta el resultado pendiente tras recargar y no duplica el botín',()=>{
  const partida={actual:torreNueva(1,azar)}, e=partida.actual;
  e.fase='combate';
  guardarPendiente('torre',{resultado:'L',rondas:6});
  reanudarTorre(partida,recogerPendiente('torre',{}),azar);
  const botin=[...e.botin];
  reanudarTorre(partida,recogerPendiente('torre',{}),()=>0.8);
  assert.deepEqual(e.botin,botin);
  assert.equal(partida.record,1);
  assert.equal(e.intentos,DATA.torre.vidas);
  assert.ok(recoger(e,botin[0],azar));
  assert.ok(!recoger(e,botin[0],azar));
});

test('Torre limita copias incluso al cargar y repara un botín antiguo',()=>{
  const e=torreNueva(2,azar);
  e.reliquias={tinta:50,amuleto:5};
  e.fase='botin';
  e.botin=['tinta','amuleto','retirada'];
  assert.equal(configurarTorre(e).bonus.coste,0.68);
  assert.equal(configurarTorre(e).bonus.sello,1.8);
  assert.ok(!recoger(e,'tinta'));
  assert.ok(!recoger(e,'retirada'));
  reanudarTorre({actual:e},{},azar);
  assert.deepEqual(e.reliquias,{tinta:4,amuleto:4});
  assert.equal(new Set(e.botin).size,3);
  assert.ok(!e.botin.some(id=>['tinta','amuleto','retirada','fuente','campana'].includes(id)));
});

test('Torre recupera una puerta ausente y conserva planta, récord e intentos',()=>{
  const partida={record:11,actual:{grupo:0,piso:7,intentos:2,puerta:5,fase:'puertas'}};
  reanudarTorre(partida,{},azar);
  const e=partida.actual;
  assert.equal(configurarTorre(e).rival.titulares.length,5);
  assert.deepEqual([e.piso,e.intentos,partida.record],[7,2,11]);
  e.rivales[0].titulares[0]='retirada';
  reanudarTorre(partida,{},azar);
  assert.ok(e.rivales[0].titulares.every(id=>DATA.personajes[id]));
});

test('Semanal rechaza guardados con duplicados, cartas ajenas o equipo incompleto',()=>{
  const d=desafio(2920);
  for (const equipo of [Array(5).fill(d.oferta[0]),['falta',...d.oferta.slice(1,5)],'abcde',d.oferta.slice(0,4)]) {
    assert.deepEqual(recuperarEquipo(d,{equipo}),d.titulares);
    assert.equal(configurar(d,equipo,d.formacion),null);
  }
});

test('Préstamos independientes de Historia incluso si faltan cartas de un rol',()=>{
  assert.equal(localStorage.getItem('gremio_historia'),null);
  const original=DATA.personajes;
  try {
    const ids=desafio(2900).oferta;
    for (const n of [6,4,0]) {
      DATA.personajes=Object.fromEntries(ids.slice(0,n).map(id=>[id,original[id]]));
      const d=desafio(2900);
      assert.equal(new Set(d.oferta).size,n);
      assert.equal(d.titulares.length,Math.min(5,n));
      assert.equal(!!configurar(d,d.titulares,d.formacion),n>=5);
    }
  } finally { DATA.personajes=original; }
});

test('El intento semanal se cuenta al entrar, no se duplica al volver y los premios solo se cobran una vez',()=>{
  memoria.clear();
  const d=desafio(2901);
  const comenzar=()=>iniciarSemanal(configurar(d,d.titulares,d.formacion));
  comenzar(); // Cierre antes del resultado
  assert.equal(marca(d.semana).intentos,1);
  const fin={cfg:comenzar(),fin:{ganador:'L',motivo:'sello'},rondas:5,sellos:{L:1},stats:{R:{kos:0}}};
  registrarSemanal(fin);
  registrarSemanal(fin);
  assert.equal(marca(d.semana).intentos,2);
  registrarSemanal({...fin,cfg:comenzar()});
  assert.equal(marca(d.semana).intentos,3);
  assert.equal(Number(memoria.get('gremio_cristales')),DATA.semanal.primera+DATA.semanal.extra);
});

test('El refuerzo semanal se suma a la regla sin afectar a los préstamos del jugador',()=>{
  for (let semana=3000;semana<3000+DATA.semanal.reglas.length;semana++) {
    const d=desafio(semana);
    const cfg=configurar(d,d.titulares,d.formacion);
    for (const id of d.titulares) {
      assert.deepEqual(cfg.mods[id].extra,d.regla.extra || {});
      for (const [k,v] of Object.entries(DATA.semanal.refuerzo))
        assert.equal(cfg.rival.mods[id].extra[k],(d.regla.extra?.[k] || 0)+v);
    }
  }
});

test('El nivel rival crece también en las siguientes vueltas de la Torre',()=>{
  const e=torreNueva(0,azar);
  let nivel=0;
  for (let piso=1;piso<=60;piso++) {
    e.piso=piso;
    e.rivales=[];
    reanudarTorre({actual:e},{},azar);
    const r=configurarTorre(e).rival;
    assert.ok(r.nivel>=nivel && r.nivel<=nivel+1);
    assert.ok(r.titulares.every(id=>r.mods[id].nivel===r.nivel));
    nivel=r.nivel;
  }
  assert.ok(nivel>20);
});
