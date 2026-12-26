// Network first so updates show up; saved copy when offline.
const C = 'daily-moves', FILES = ['./', 'index.html', 'style.css', 'plan.js', 'plans.js', 'app.js', 'setup.js', 'ready.js', 'charts.js', 'goals.js', 'universe.js', 'apps.js', 'backup.js', 'gym.js', 'scene.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); } return r; }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
