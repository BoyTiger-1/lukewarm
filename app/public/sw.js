// Keeps the app opening without a connection. Only our own files are stored; weather is never cached here.
const C = 'lukewarm-2'
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', './favicon.svg', ...['out', 'hall', 'living', 'kitchen', 'bath'].map(z => `./light/${z}.bin`)]))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return
  const keep = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)) } return r }
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(keep).catch(() => caches.match('./')))
  else e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(keep)))
})
