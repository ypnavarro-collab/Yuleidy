/* Service worker: permite abrir la app sin internet.
   - index.html y listas/: primero red (para recibir actualizaciones), si no hay red usa la copia guardada.
   - librería de Excel e íconos: primero la copia guardada.
   Los datos de la notaría NO pasan por aquí: viven cifrados en IndexedDB. */
const VERSION = 'n81-v5.1.0';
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
    e.respondWith(fetch(req, { cache: 'no-store' }).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((x) => { if (x.ok) { const cp = x.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return x; })));
  }
});
```[cite: 4]

### 2. Ajustes clave en `index.html` (organización e intuición)
* **CSS (añadir al final de `<style>`):**
```css
.pasos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.paso{display:flex;gap:10px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--sf);text-decoration:none;color:inherit}
.paso:hover{border-color:var(--pri);background:var(--sf2)}
.paso .nump{width:26px;height:26px;border-radius:999px;background:var(--priS);color:var(--pri);font-weight:800;font-size:12px;display:grid;place-items:center;flex:none}
.paso.ok .nump{background:var(--verS);color:var(--verT)}
.alerta.al-r>svg,.alerta.al-n>svg{color:inherit}
@media (max-width:900px){.pasos{grid-template-columns:1fr}}
```[cite: 3]
* **En `VISTAS.inicio`:**
  * Cambia el ícono de la alerta de Cumplimiento UAFE de `${I('ok')}` a `${r.cumplimiento.vencidos ? I('ros') : I('reloj')}`[cite: 2, 3].
  * Agrega justo encima de `.grid.g4` una barra de 3 pasos del mes (`1. Cargar índices CJ`, `2. Debida diligencia ≥ umbral`, `3. RESU / NO ROS / ROS`) para que cualquier usuario sepa qué sigue sin leer todo el tablero[cite: 3].
* **En `VISTAS.libros` y `VISTAS.dd`:**
  * Muestra un contador rápido de cuántos trámites tienen **forma de pago pendiente** en el encabezado de `libros` y mantén visible el período activo (`mesC(S.mes) + ' ' + S.anio`)[cite: 3].

### 3. Cómo subirlo a GitHub sin romper tus datos
1. En tu repo `Yuleidy`, entra a `sw.js` → lápiz (*Edit*) → pega el `sw.js` de arriba → *Commit changes*[cite: 1, 4].
2. Entra a `index.html` → lápiz (*Edit*) → aplica los bloques de arriba (o pídemelo en **Parte A** y **Parte B** si quieres que te reescriba los bloques completos) → *Commit changes*[cite: 1, 3].
3. Tus datos en IndexedDB no se borran al actualizar `index.html` y `sw.js`[cite: 3, 4].

<FollowUp label="¿Quieres que te genere index.html completo en 2 partes (Parte A y Parte B) listas para copiar y pegar?" query="Sí, dame index.html completo en 2 partes (Parte A y Parte B) con la barra de 3 pasos, el ícono corregido y los ajustes de UX."/>
