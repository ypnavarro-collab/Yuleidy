/* Service worker: permite abrir la app sin internet.
   - index.html y listas/: primero red (para recibir actualizaciones), si no hay red usa la copia guardada.
   - librería de Excel e íconos: primero la copia guardada.
   Los datos de la notaría NO pasan por aquí: viven cifrados en IndexedDB. */
const VERSION = 'n81-v5.0.0';
const BASICOS = ['./', 'index.html', 'manifest.webmanifest', 'vendor/xlsx.full.min.js', 'iconos/icon-192.png', 'iconos/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(BASICOS.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const primeroRed = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname) || url.pathname.includes('/listas/') || url.pathname.endsWith('sw.js');
  if (primeroRed) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((x) => { if (x.ok) { const cp = x.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return x; })));
  }
});
