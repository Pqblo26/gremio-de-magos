// node pruebas/historia.js [partidas por combinación] [semilla]
// Cada hilo tiene su propio azar. No se simulan pausas de seis horas ni tiradas de pago.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { createServer } from 'vite';
import assert from 'node:assert/strict';

const perfiles = ['Descuidado','Normal','Experto','Normal+','Experto+'];
// Los perfiles con «+» juegan además los otros modos: experiencia y victorias juntos por temporada, y una
// reliquia al llegar a cada guardián. Es lo que darían unos dos viajes, dos exámenes y tres retos semanales.
const modos = { 3:{ base:1,exp:60,guardianes:[5] }, 4:{ base:2,exp:140,guardianes:[5,10,15] } };
const iniciales = ['frieren_inicio','fern_inicio','stark_inicio'];
const n = Number(process.argv[2] || 20), semilla = Number(process.argv[3] || 26012);
assert(Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(semilla) && semilla > 0);
if (isMainThread) {
  console.time('Historia');
  const tareas = Array.from({length:15*n},(_,i) => [i%5,Math.floor(i/5)%3,Math.floor(i/15)]);
  const hilos = Math.min(6,availableParallelism());
  const filas = (await Promise.all(Array.from({length:hilos},(_,k) => new Promise((resolve,reject) => {
    const w = new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:tareas.filter((_,i)=>i%hilos===k)});
    w.once('message',resolve).once('error',reject);
    w.once('exit',code => { if (code) reject(Error('Hilo interrumpido '+code)); });
  })))).flat();
  assert.equal(filas.length,60*n);
  console.log('Semilla',semilla,'·',15*n,'partidas · oro disponible tras premios · fase 0–5');
  console.log('Perfil Inicial T Puesto Títulos Oro Fase Leyendas');
  for (const perfil of perfiles) for (const inicial of [...iniciales,'todos']) for (let t=1;t<=4;t++) {
    const grupo = filas.filter(f=>f.perfil===perfil && (inicial==='todos'||f.inicial===inicial) && f.t===t);
    const media = (k,d=2) => (grupo.reduce((s,f)=>s+f[k],0)/grupo.length).toFixed(d);
    console.log(perfil,inicial.split('_')[0],t,media('puesto'),grupo.filter(f=>f.puesto===1).length+'/'+grupo.length,
      media('oro',0),media('fase'),media('leyendas'));
  }
  console.timeEnd('Historia');
} else {
  // Se sustituye únicamente la base gráfica. La escena ejecuta fundación, jornada y cierre reales.
  globalThis.window = {devicePixelRatio:1,addEventListener(){}};
  globalThis.addEventListener ??= () => {};
  globalThis.document ??= {addEventListener(){},createElement:()=>({style:{},append(){}}),querySelector:()=>null,baseURI:'http://x/'};
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem:()=>{}}});
  const vite = await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},ssr:{noExternal:['phaser']},server:{ws:false,middlewareMode:true,hmr:false,watch:null},
    plugins:[{name:'sin-lienzo',enforce:'pre',resolveId(id){if(id==='phaser') return '\0sin-lienzo';},
      load(id){if(id==='\0sin-lienzo') return 'export default {Scene:class {}}';}}]});
  try {
    const core = id => vite.ssrLoadModule('/src/core/'+id+'.js');
    const { HistoriaScene } = await vite.ssrLoadModule('/src/scenes/HistoriaScene.js');
    const { DATA } = await core('data');
    const { disponible } = await core('descubrimiento');
    const { altas, asignar } = await core('trayectorias');
    const { candidatos, buscar, fichar, revisarBusqueda } = await core('busqueda');
    const { enviar, ofertas } = await core('encargos');
    const { construir } = await core('obras');
    const { costeMejora, puedeMejorar, comprobarFase } = await core('aldea');
    const { sortear, jugarCopa, cerrarCopa } = await core('copa');
    const { resolverBatalla } = await vite.ssrLoadModule('/src/battle/TurnBattle.js');
    const { aplicarPremio, subirNivel, equipar, reliquiasDe } = await core('progreso');
    const filas = [];
    function gestionar(h,perfil) {
      const e = h.e, experto = perfil === 2, j = e.jornada;
      if (h.recibirCarruaje()) {
        e.plantel.push(...e.oferta);
        e.oferta = null;
        altas(e);
        revisarBusqueda(e);
      }
      h.alinearAuto();
      if (!perfil) return;
      const puede = id => disponible(e,id);
      const prioridades = experto ? ['entreno','plaza','posada','murallas','biblioteca','iglesia'] :
        ['plaza','entreno','murallas','biblioteca','posada','iglesia'];
      const a = e.aldea;
      if (experto && puede('busqueda')) {
        fichar(e);
        if (!e.busqueda) {
          const objetivo = candidatos(e).filter(id=>['oro','leyenda'].includes(DATA.personajes[id].rareza))
            .sort((x,y)=>h.mediaDe(y)-h.mediaDe(x)).find(id=>DATA.busqueda[DATA.personajes[id].rareza].posada<=a.edificios.posada);
          if (objetivo) buscar(e,objetivo);
        }
      }
      if (experto && puede('obras')) for (const obra of DATA.obras) construir(e,obra.id,obra.rutas[0].id);
      if (experto || j%3===0) {
        const id = prioridades.find(k=>puede(k) && puedeMejorar(a,k,e.oro));
        if (id) {
          e.oro -= costeMejora(a,id);
          a.edificios[id]++;
          comprobarFase(a);
        }
      }
      if (experto) {
        const suplentes = e.plantel.filter(id=>!e.titulares.includes(id));
        if (puede('escuela') && !e.mentor) suplentes.some(id=>asignar(e,id));
        if (puede('encargos') && !e.encargos?.activo) {
          const m = ofertas(e).sort((a,b)=>b.oro/b.duracion-a.oro/a.duracion)[0];
          enviar(e,m.id,suplentes.filter(id=>id!==e.mentor).slice(0,2));
        }
        if (puede('estrategia')) {
          e.plan = h.rivalDeJornada().local ? 'celeridad' : 'asalto';
          e.ordenes = { media:'heridos',retaguardia:'heridos' };
        }
      }
      const dia = (e.temporada-1)*30+j;
      const focos = experto ? ['poder','velocidad','poder','defensa'] : ['poder','control','defensa','velocidad'];
      if (experto || j%4!==0) h.entrenar(focos[experto ? dia%4 : (dia-Math.floor(j/4))%4]);
      if (puede('despensa') && j%(experto ? 1 : 3)===0) {
        const comida = DATA.liga.comidas[experto ? 4 : Math.floor(dia/3)%5];
        h.comprar(comida,e.titulares[dia%5]);
      }
      if (puede('copa')) {
        sortear(e);
        const cfg = jugarCopa(e,true);
        if (cfg) cerrarCopa(e,cfg.eliminatoria,resolverBatalla(cfg,cfg.rival).ganador);
      }
    }
    for (const [perfil,i,r] of workerData) {
      let x = (semilla + r*7919) % 2147483647 || 1;
      Math.random = () => (x=x*48271%2147483647)/2147483647;
      const h = new HistoriaScene();
      h.mostrar = () => {};
      h.nombre = 'Prueba';
      h.fundar(iniciales[i]);
      const e = h.e;
      for (let t=1;t<=4;t++) {
        const m = modos[perfil];
        for (let j=0;j<30;j++) {
          gestionar(h,m ? m.base : perfil);
          if (m && j%6===3) {
            aplicarPremio(e,{exp:m.exp/5,guardian:m.guardianes[Math.min(t-1,m.guardianes.length-1)],juntos:e.titulares});
            while ([...e.titulares].sort((a,b)=>(e.mods[a]?.nivel || 0)-(e.mods[b]?.nivel || 0)).some(id=>subirNivel(e,id)));
            reliquiasDe(e).slice(0,5).forEach((r,k)=>equipar(e,e.titulares[k],r.id));
          }
          h.rapido();
        }
        assert(e.finTemporada && e.tabla.every(f=>f.pj===30));
        const puesto = h.clasificacion().findIndex(f=>f.i===0)+1;
        assert(h.renovar() && e.oro >= 0);
        filas.push({perfil:perfiles[perfil],inicial:iniciales[i],t,puesto,oro:e.oro,fase:e.aldea.fase,
          leyendas:e.plantel.filter(id=>DATA.personajes[id].rareza==='leyenda').length});
      }
    }
    parentPort.postMessage(filas);
  } finally { await vite.close(); }
}
