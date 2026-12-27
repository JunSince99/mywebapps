// Offline support: the garage may have no signal, so the page opens from the cache when the network is slow or gone.
// Caches are shared by every app on this origin, so this app only touches caches with its own prefix.
const PREFIX = 'ride-';
const CACHE = PREFIX + '__VERSION__';
const OCR = PREFIX + 'ocr-1'; // the text reader (8 MB): kept across versions; raise the number when public/ocr changes
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== OCR).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const fromNet = async (req, cache, key) => { const res = await fetch(req); if (res.ok) await (await caches.open(cache)).put(key || req, res.clone()); return res; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // newest page when the network answers within 2 seconds, otherwise the saved one
    const net = fromNet(new Request(req.url, { cache: 'no-cache' }), CACHE, './index.html');
    e.waitUntil(net.catch(() => {}));
    e.respondWith((async () => {
      const saved = await caches.match('./index.html');
      if (!saved) return net;
      return Promise.race([net.then(r => r.ok ? r : saved), new Promise(r => setTimeout(r, 2000, saved))]).catch(() => saved);
    })());
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || (url.pathname.includes('/ocr/') ? fromNet(req, OCR) : fetch(req))));
});
