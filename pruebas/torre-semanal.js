// node pruebas/torre-semanal.js [semilla] [ascensos por grupo] [semanas] [vueltas]
// Por defecto, una vuelta completa de guardianes. Todas las tasas usan el total de salidas.
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const [semilla=26012, ascensos=150, semanas=312, vueltas=1] = process.argv.slice(2).map(Number);
for (const n of [semilla,ascensos,semanas,vueltas]) assert(Number.isSafeInteger(n) && n>0);
const azar = seed => {
  let x = seed % 2147483647 || 1;
  return () => (x=x*48271%2147483647)/2147483647;
};
const vite = await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,ws:false,watch:null}});
try {
  const cargar = id => vite.ssrLoadModule('/src/'+id+'.js');
  const { DATA,media } = await cargar('core/data');
  const { resolverBatalla } = await cargar('battle/TurnBattle');
  const { torreNueva,configurarTorre,resultadoTorre,recoger,esJefe } = await cargar('core/torre');
  const { desafio,equipoPorRol,configurar } = await cargar('core/semanal');
  const T = DATA.torre, meta = T.jefes.length*T.intervalo*vueltas;
  const valor = id => media(DATA.personajes[id].stats);
  const tasa = (x,total) => (100*x/total).toFixed(1)+'%';
  const elegir = (lista,rnd) => lista[Math.floor(rnd()*lista.length)];
  // Solo información visible. No se prueban combates futuros para decidir.
  function ascender(perfil,grupo,seed) {
    const mapa = azar(seed), decisiones = azar(seed+8191), combate = azar(seed+65537);
    const e = torreNueva(grupo,mapa);
    let superados = 0, intentos = 0;
    while (e.fase !== 'fin' && e.piso<=meta) {
      assert(++intentos <= meta*3+T.vidas);
      if (perfil===0) e.puerta = Math.floor(decisiones()*e.rivales.length);
      else if (e.rivales.length>1) {
        const fuerza = e.rivales.map(r => r.titulares.reduce((s,id)=>s+valor(id),0));
        const mejor = Number(fuerza[1]<fuerza[0]);
        e.puerta = perfil===2 || e.intentos<T.vidas ? mejor : 0;
      }
      const cfg = configurarTorre(e,true);
      e.fase='combate';
      const r = resolverBatalla(cfg,cfg.rival,combate);
      resultadoTorre(e,r.ganador,r.rondas,mapa);
      if (e.fase!=='botin') continue;
      superados=e.piso;
      const orden = perfil===2 ?
        ['fuente','campana','espejo','brasa','pluma','raiz','roca','rosa','tinta','amuleto'] :
        ['campana','fuente','raiz','brasa','roca'];
      const id = (perfil && orden.find(k=>e.botin.includes(k))) || elegir(e.botin,decisiones);
      assert(recoger(e,id,mapa));
    }
    return superados;
  }
  function semanal(perfil,d,seed) {
    const rnd = azar(seed+8191);
    let f=d.formacion, equipo=d.titulares;
    if (perfil===0) {
      const libres=[...d.oferta];
      equipo=Array.from({length:5},()=>libres.splice(Math.floor(rnd()*libres.length),1)[0]);
    } else if (perfil===2) {
      const puntos = id => valor(id)+DATA.personajes[id].stats.poder;
      const lista=[...d.oferta].sort((a,b)=>puntos(b)-puntos(a));
      let mejor=-Infinity;
      for (const formacion of Object.keys(DATA.formaciones)) {
        const ids=equipoPorRol(lista,formacion);
        const bases=ids.map(id=>DATA.personajes[id].base);
        const parejas=DATA.vinculos.filter(v=>bases.includes(v.a)&&bases.includes(v.b)).length;
        const nota=ids.reduce((s,id)=>s+puntos(id),0)+12*parejas;
        if (nota>mejor) { f=formacion; equipo=ids; mejor=nota; }
      }
    }
    const cfg=configurar(d,equipo,f);
    return resolverBatalla(cfg,cfg.rival,azar(seed+65537)).ganador==='L';
  }
  const jefes=Array.from({length:meta},(_,i)=>i+1).filter(esJefe);
  const retos=Array.from({length:semanas},(_,i)=>desafio(2900+i));
  const repeticiones=4;
  console.log('Semilla',semilla,'·',ascensos*T.grupos.length,'ascensos y',semanas*repeticiones,'intentos semanales por perfil');
  console.log('Perfil | Piso medio (tope '+meta+') | '+jefes.join(' | ')+' | Semanal | Meta por grupo');
  for (const [perfil,nombre] of ['Descuidado','Normal','Experto'].entries()) {
    const grupos=T.grupos.map((_,g)=>Array.from({length:ascensos},(_,i)=>ascender(perfil,g,semilla+7919*i+g*997)));
    const lista=grupos.flat();
    const mediaPiso=lista.reduce((s,k)=>s+Math.min(k+1,meta),0)/lista.length;
    const paso=(a,j)=>tasa(a.filter(k=>k>=j).length,a.length);
    let ganados=0;
    for (const [i,d] of retos.entries()) for(let r=0;r<repeticiones;r++)
      ganados+=Number(semanal(perfil,d,semilla+7919*i+997*r));
    console.log([nombre,mediaPiso.toFixed(2),...jefes.map(j=>paso(lista,j)),tasa(ganados,semanas*repeticiones),
      grupos.map(a=>paso(a,meta)).join(' / ')].join(' | '));
  }
} finally { await vite.close(); }
