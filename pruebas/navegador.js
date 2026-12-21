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
} finally {
  if (sesion) await pedir(sesion, undefined, 'DELETE').catch(() => {});
  driver.kill();
  servidor.httpServer.close();
}
