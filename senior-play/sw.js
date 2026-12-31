// Offline support: every file is saved on the first visit, so the center can play without Wi-Fi.
// VERSION and the file list are filled in at build time. Caches are shared by every app on this origin,
// so this app only touches caches with its own prefix.
const PREFIX = 'senior-play-';
const CACHE = PREFIX + '8f761bf416';
const ASSETS = ["./","./art/autumn.jpg","./art/azalea.jpg","./art/balloons.jpg","./art/beach.jpg","./art/boat.jpg","./art/bridge.jpg","./art/bulguksa.jpg","./art/canola.jpg","./art/cheomseong.jpg","./art/cosmos.jpg","./art/dance.jpg","./art/ducks.jpg","./art/f_baechu.jpg","./art/f_beoseot.jpg","./art/f_bibim.jpg","./art/f_bulgogi.jpg","./art/f_cheong.jpg","./art/f_curry.jpg","./art/f_dalguk.jpg","./art/f_dalzzim.jpg","./art/f_doen.jpg","./art/f_dubujo.jpg","./art/f_gajib.jpg","./art/f_galbijjim.jpg","./art/f_gamjajo.jpg","./art/f_ganjang.jpg","./art/f_godeung.jpg","./art/f_hobakb.jpg","./art/f_hwachae.jpg","./art/f_jangjo.jpg","./art/f_japchae.jpg","./art/f_kimbokk.jpg","./art/f_kimjji.jpg","./art/f_kkakdugi.jpg","./art/f_mari.jpg","./art/f_miyeok.jpg","./art/f_muchae.jpg","./art/f_muguk.jpg","./art/f_naengguk.jpg","./art/f_oim.jpg","./art/f_potsal.jpg","./art/f_salad.jpg","./art/f_sundubu.jpg","./art/f_tteokb.jpg","./art/f_tteokguk.jpg","./art/f_yeongyang.jpg","./art/f_yukgae.jpg","./art/falls.jpg","./art/fandance.jpg","./art/farm.jpg","./art/flowerhall.jpg","./art/jang.jpg","./art/jeju.jpg","./art/lotus.jpg","./art/palace.jpg","./art/pretendard.woff2","./art/puppies.jpg","./art/railblossom.jpg","./art/sea.jpg","./art/snow.jpg","./art/steam.jpg","./art/street.jpg","./art/tag0.webp","./art/tag1.webp","./art/tag2.webp","./art/temple.jpg","./art/tulips.jpg","./art/valley.jpg","./art/wall.jpg","./art/winter.jpg","./boards.js","./content.js","./credits.js","./engine.js","./flowers.js","./icons/apple-touch-icon.png","./icons/favicon-32.png","./icons/icon-192.png","./icons/icon-512.png","./icons/icon-maskable-512.png","./manifest.webmanifest","./pairs.js","./pics.js","./reward.js","./snds.js","./sound.js","./thumbs.js","./voices.js","./words.js"];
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
