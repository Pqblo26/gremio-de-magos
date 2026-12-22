// La instalación no sustituye una copia funcional hasta tener el juego básico.
const rutas = /* LISTA */ [];
const version = /* VERSION */ "dev";
const base = self.registration.scope;
const prefijo = 'gremio:' + base + ':';
const cache = prefijo + version;
const inicio = new URL('index.html', base).href;
const basicos = new Set(rutas.map(r => new URL(r, base).href));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const almacen = await caches.open(cache);
    await almacen.addAll([...basicos].map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre.startsWith(prefijo) && nombre !== cache) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range') || !req.url.startsWith(base)) return;
  const url = new URL(req.url);
  const portada = req.mode === 'navigate' && [base, inicio].includes(url.origin + url.pathname);
  const arte = req.url.startsWith(base + 'assets/ilustraciones/');
  if (!portada && !basicos.has(req.url) && !arte) return;

  // En línea siempre se comprueba la portada. El paquete de reserva solo cambia
  // durante la instalación, para no mezclar HTML y JS de dos versiones.
  const tarea = (async () => {
    const almacen = await caches.open(cache).catch(() => null);
    if (basicos.has(req.url) && !portada && req.url !== inicio) {
      const copia = await almacen?.match(req, { ignoreVary: true });
      if (copia) return copia;
    }
    try {
      const respuesta = await fetch(req);
      if (respuesta.ok || respuesta.status < 500) {
        if (arte && almacen && respuesta.ok && respuesta.headers.get('content-type')?.startsWith('image/')) {
          await almacen.put(req, respuesta.clone()).catch(() => {});
        }
        return respuesta;
      }
      return (await almacen?.match(portada ? inicio : req, { ignoreVary: true })) || respuesta;
    } catch {
      return (await almacen?.match(portada ? inicio : req, { ignoreVary: true })) || Response.error();
    }
  })();
  e.respondWith(tarea);
});
