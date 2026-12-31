// Offline support: every file is saved on the first visit, so the center can play without Wi-Fi.
// VERSION and the file list are filled in at build time. Caches are shared by every app on this origin,
// so this app only touches caches with its own prefix.
const PREFIX = 'senior-play-';
const CACHE = PREFIX + '__VERSION__';
const ASSETS = __ASSETS__;
// Recorded voices (voice/<name>/<pack>.js?v=hash) are large, so they are saved when first used, not at install.
const VOICE = PREFIX + 'voice-f2';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== VOICE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.includes('/senior-play/voice/')) { e.respondWith(voice(req)); return; }
  // Saved copy first, so the page and its scripts always come from the same version.
  e.respondWith(caches.open(CACHE).then(c => c.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true })).then(hit => hit || fetch(req)));
});
async function voice(req) {
  const c = await caches.open(VOICE), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) { const copy = res.clone(); e2(c.delete(req, { ignoreSearch: true }).then(() => c.put(req, copy))); }   // drop the older recording of the same pack
  return res;
}
const e2 = p => p.catch(() => {});
