// Network only for transfers, API, signed uploads and administration.
const bucket = 'pastehub-offline-v2'
self.addEventListener('install', event => event.waitUntil(
  caches.open(bucket).then(cache => cache.add('/offline.html'))
))
self.addEventListener('activate', event => event.waitUntil(Promise.all([self.clients.claim(), caches.delete('pastehub-offline-v1')])))
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || req.mode !== 'navigate') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || !/^\/(?:[a-z]{2}(?:-TW)?\/)?(?:(?:guides\/(?:[a-z0-9-]+\/)?)|(?:extension\/(?:privacy\/)?)|(?:userscript\/)?)?$/.test(url.pathname)) return
  event.respondWith(fetch(req).catch(async () => (await caches.open(bucket)).match('/offline.html')))
})
