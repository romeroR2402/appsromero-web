// Service worker del panel de Fri & Gabo.
// Guarda la "cáscara" de la app (HTML, JS, CSS, fuentes, íconos) para que abra rápido.
// NUNCA guarda datos: pedidos, productos y sesiones siempre se piden en vivo a Supabase.
const CACHE = 'fg-panel-v1';
const SHELL = ['./admin.html', './admin.webmanifest', './admin-icon-192.png', './admin-icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('fg-panel-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // Supabase y todo lo externo: directo a la red
  // Página del panel: primero la red (para tener siempre la versión nueva); sin conexión, la guardada
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./admin.html', c)); return r; })
      .catch(() => caches.match('./admin.html')));
    return;
  }
  // IA para quitar fondos (motor y modelo, ~16 MB): se descargan una vez y se quedan guardados
  if (url.pathname.includes('/ort/') || url.pathname.includes('/modelos/')) {
    e.respondWith(caches.open('fg-ia-v1').then((c) => c.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  // Archivos con nombre versionado (assets/…): de la caché, y si no está, de la red
  if (url.pathname.includes('/assets/') || /\.(png|svg|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; })));
  }
});
