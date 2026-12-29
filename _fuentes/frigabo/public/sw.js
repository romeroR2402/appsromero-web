// Service worker de la tienda Fri & Gabo: guarda código, letras y fotos para que abra rápido.
// Nunca guarda datos privados: pedidos, cuenta y catálogo siempre se piden en vivo a Supabase.
const CACHE = 'fg-tienda-v3';
const FOTOS = 'fg-fotos-v1';
const MAX_FOTOS = 250;

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './logo.svg', './tienda.webmanifest', './app-icon-192.png', './app-icon-512.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('fg-tienda-') && k !== CACHE) || (k.startsWith('fg-fotos-') && k !== FOTOS)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function recortar() { const c = await caches.open(FOTOS); const ks = await c.keys(); for (let i = 0; i < ks.length - MAX_FOTOS; i++) await c.delete(ks[i]); }

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Página: primero la red (siempre la versión nueva); sin conexión, la guardada
  // Sólo la tienda en sí (…/frigabo/ o index.html); las páginas de producto y el catálogo para buscadores van directo a la red
  const raiz = new URL('./', self.registration.scope).pathname;
  if (req.mode === 'navigate' && url.origin === location.origin && (url.pathname === raiz || url.pathname === raiz + 'index.html')) {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put('./', c)); return r; }).catch(() => caches.match('./')));
    return;
  }
  // Código, estilos y letras con nombre versionado: de la caché
  if (url.origin === location.origin && !url.pathname.endsWith('admin.html') && (url.pathname.includes('/assets/') || /\.(svg|png|woff2?)$/.test(url.pathname))) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); } return r; })));
    return;
  }
  // Fotos de productos (Supabase Storage público): se muestran de la caché y se actualizan por detrás
  if (url.pathname.includes('/storage/v1/object/public/')) {
    e.respondWith(caches.open(FOTOS).then(async (c) => {
      const hit = await c.match(req);
      const red = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { c.put(req, r.clone()); recortar(); } return r; }).catch(() => hit);
      return hit || red;
    }));
  }
  // Todo lo demás (API de Supabase, sesión, pedidos): directo a la red, sin guardar
});
