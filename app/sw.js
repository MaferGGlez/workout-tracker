// Keeps a copy of the app so it opens without internet. Uses the newest version when online.
const CACHE = 'workout-app';
const FILES = ['./', 'style.css', 'core.js', 'library.js', 'export.js', 'flex.js', 'cat.js', 'poses.js', 'demo.js', 'app.js', 'guide.js', 'skills.js', 'plan.js', 'train.js', 'feel.js', 'health.js', 'screens.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // no-cache: ask the site if the file changed, so an update never mixes old and new files
      const fresh = await fetch(e.request, { cache: 'no-cache' });
      if (fresh.ok) await cache.put(e.request.url.split('?')[0], fresh.clone());
      return fresh;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
