// Service worker: funciona sin conexión con lo último visto. Sin dependencias ni cookies.
// - Datos (data/*.json): red primero; si no hay red, la última copia.
// - Resto (HTML, CSS, JS, iconos): copia en caché al instante y se refresca en segundo plano.
// Para forzar que todos descarten su caché, sube VERSION.
const VERSION = 'v1';
const CACHE = `kookyecatjobs-${VERSION}`;
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function store(request, response) {
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    return await store(request, await fetch(request));
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw new Error('Sin conexión y sin copia en caché');
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const refresh = fetch(request).then((response) => store(request, response)).catch(() => cached);
  return cached || refresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isData = url.pathname.endsWith('.json');
  event.respondWith(isData ? networkFirst(request) : staleWhileRevalidate(request));
});
