// Service worker: permite instalar la app y abrirla aunque la señal sea mala.
// Generar una guía igual necesita internet (el número lo entrega Google Drive).
const CACHE = 'guias-sc-v12';
const BASE = ['./', 'index.html', 'guia-pdf.js?v=5', 'recepcion.html', 'logo.png', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.url.includes('script.google.com')) return;
  // Primero la red (para tener siempre la última versión); si no hay señal, la copia guardada.
  const mismo = new URL(req.url).origin === location.origin;
  e.respondWith((mismo ? fetch(req.url, { cache: 'no-cache' }) : fetch(req)).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
