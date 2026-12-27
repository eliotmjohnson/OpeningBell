// Offline support. Online players always get the newest version; the saved copy is for no (or very slow) signal.
const CACHE = 'opening-bell-3', FILES = ['./', 'manifest.webmanifest', 'icons/tab-32.png', 'icons/tab-96.png', 'favicon.ico', 'apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('opening-bell-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  const key = q.mode === 'navigate' ? './' : q;
  const net = fetch(q).then(async r => { if (r.ok) { const copy = r.clone(), c = await caches.open(CACHE); await c.put(key, copy); } return r; });
  e.waitUntil(net.catch(() => { }));
  e.respondWith((async () => {
    const slow = new Promise(ok => setTimeout(ok, 3000)), r = await Promise.race([net.catch(() => null), slow]);
    return r || await caches.match(key) || net;
  })());
});
