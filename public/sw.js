// Service worker sencillo: guarda lo que se descarga para poder jugar sin conexión.
// Red primero (así siempre llega la última versión) y, si no hay red, lo guardado.
const CACHE = 'gremio-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const propio = url.origin === self.location.origin;
  const fuentes = url.host.includes('fonts.googleapis.com') || url.host.includes('fonts.gstatic.com');
  if (!propio && !fuentes) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./'))),
  );
});
