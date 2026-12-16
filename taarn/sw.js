const CACHE = 'talriget-taarn-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'css/spin.css', 'icons/icon-192.png', 'icons/icon-512.png', 'js/common.js', 'js/core.js', 'js/data.js', 'js/gamedata.js', 'js/gfx.js', 'js/mathgen.js', 'js/models.js', 'js/models_ext.js', 'js/taarn.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(x => x.startsWith('talriget-taarn-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // network first (always the newest version), cache as fallback when offline
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok && (e.request.url.startsWith(self.location.origin) || /cdnjs|jsdelivr/.test(e.request.url))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
