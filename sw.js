// 有網路時永遠拿最新版；沒網路時用上次存下來的版本
const C = 'bgt-1', CORE = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', ...['voice-data', 'core', 'art', 'seats', 'race', 'dice', 'timer', 'avalon', 'home'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, e.request.url.startsWith(self.location.origin) ? { cache: 'no-cache' } : {}).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(r => r || Response.error())));
});
