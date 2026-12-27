// Offline support. Online players always get the newest version; the saved copy is for no (or very slow) signal.
// VERSION and the ?v= on every script and style are filled in by the deploy, so one version of the game never mixes with another.
const VERSION = 'dev', CACHE = 'opening-bell-' + VERSION, v = f => VERSION === 'dev' ? f : f + '?v=' + VERSION;
const CODE = [
  'css/style.css',
  'js/engine/config.js',
  'js/engine/util.js',
  'js/engine/market.js',
  'js/engine/session.js',
  'js/engine/scoring.js',
  'js/engine/bots.js',
  'js/app/save.js',
  'js/app/audio.js',
  'js/art/draw.js',
  'js/art/characters.js',
  'js/art/teaching.js',
  'js/art/chart.js',
  'js/game/state.js',
  'js/game/days.js',
  'js/game/resume.js',
  'js/game/practice.js',
  'js/game/live.js',
  'js/game/coach.js',
  'js/game/input.js',
  'js/game/recap.js',
  'js/game/menus.js',
  'js/game/hud.js',
  'js/game/main.js',
];
const FILES = ['./', 'manifest.webmanifest', 'icons/tab-32.png', 'icons/tab-96.png', 'favicon.ico', 'apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', ...CODE.map(v)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('opening-bell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  const key = q.mode === 'navigate' ? './' : q;
  const stamped = new URL(q.url).searchParams.has('v'); // a stamped file never changes, so its saved copy is always right
  const get = () => fetch(q).then(async r => { if (r.ok) { const copy = r.clone(), c = await caches.open(CACHE); await c.put(key, copy); } return r; });
  if (stamped) { e.respondWith(caches.match(q).then(r => r || get())); return; }
  const net = get(); e.waitUntil(net.catch(() => { }));
  e.respondWith((async () => {
    const slow = new Promise(ok => setTimeout(ok, 3000)), r = await Promise.race([net.catch(() => null), slow]);
    return r || await caches.match(key) || net;
  })());
});
