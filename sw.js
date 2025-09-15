
const CACHE_NAME = 'hsk1-cards-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/data.json',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Network-first for data.json to keep vocab fresh, fallback to cache
  if (url.pathname.endsWith('/data.json')) {
    event.respondWith((async () => {
      try {
        const net = await fetch(event.request);
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, net.clone());
        return net;
      } catch (e) {
        const cached = await caches.match(event.request);
        return cached || new Response('[]', {headers: {'Content-Type': 'application/json'}});
      }
    })());
    return;
  }
  // Cache-first for app shell
  event.respondWith(
    caches.match(event.request).then(resp => resp || fetch(event.request))
  );
});
