// Ejecuta la versión compilada en el Chrome del runner. Perfil efímero, sin partidas de usuarios.
import { preview } from 'vite';
import { spawn } from 'node:child_process';
import { setTimeout as pausa } from 'node:timers/promises';
import { probarPartidas } from './partidas.js';

const servidor = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } });
const driver = spawn('chromedriver', ['--port=9515'], { stdio: 'inherit' });
let sesion;
async function pedir(ruta, datos, method = 'POST') {
  const respuesta = await fetch('http://127.0.0.1:9515' + ruta, {
    method, body: JSON.stringify(datos), headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(105000),
  });
  const { value } = await respuesta.json();
  if (!respuesta.ok) throw Error(value.message);
  return value;
}
try {
  for (let i = 0; i < 50; i++) {
    if (await pedir('/status', undefined, 'GET').catch(() => null)) break;
    await pausa(100);
  }
  const inicio = await pedir('/session', { capabilities: { alwaysMatch: {
    browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new','--window-size=1280,720','--disable-dev-shm-usage','--enable-unsafe-swiftshader'] },
  } } });
  sesion = '/session/' + inicio.sessionId;
  await pedir(sesion + '/timeouts', { script: 90000 });
  await pedir(sesion + '/url', { url: 'http://127.0.0.1:4173/' });
  const resultado = await pedir(sesion + '/execute/async', {
    script: 'const fin = arguments[0]; (' + probarPartidas.toString() + ')().then(fin, e => fin({error: e.stack || String(e)}))',
    args: [],
  });
  if (resultado.error) throw Error(resultado.error);
  console.log(resultado);
  const controlado = await pedir(sesion + '/execute/async', {
    script: `const fin = arguments[0];
      const inicio = Date.now();
      const revisar = () => {
        if (navigator.serviceWorker.controller) return fin(true);
        if (Date.now() - inicio > 20000) return fin(false);
        setTimeout(revisar, 100);
      };
      revisar();`, args: [],
  });
  if (!controlado) throw Error('No se activó la copia sin conexión');
  // Cerramos únicamente el servidor efímero. El juego debe seguir arrancando.
  servidor.httpServer.close();
  servidor.httpServer.closeAllConnections();
  await pedir(sesion + '/url', { url: 'http://127.0.0.1:4173/?sin-red' });
  const sinRed = await pedir(sesion + '/execute/async', {
    script: `const fin = arguments[0];
      const inicio = Date.now();
      const revisar = () => {
        const g = window.__gremio;
        if (g?.scene.getScenes(true).some(s => s.scene.key === 'Title')) return fin(g.textures.exists('png_frieren') &&
          JSON.parse(localStorage.getItem('gremio_historia')).temporada === 2);
        if (Date.now() - inicio > 25000) return fin(false);
        setTimeout(revisar, 100);
      };
      revisar();`, args: [],
  });
  if (!sinRed) throw Error('Falta la portada, el sprite o el guardado al reiniciar sin servidor');
  console.log('Reinicio sin servidor verificado en Chrome.');
} finally {
  if (sesion) await pedir(sesion, undefined, 'DELETE').catch(() => {});
  driver.kill();
  if (servidor.httpServer.listening) servidor.httpServer.close();
}
