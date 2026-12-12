const CACHE_NAME = 'popote-v11-v41';

const FILES = [
  './',
  './index.html',
  './banniere.jpeg',
  './banniere-mobile.jpeg',
  './logo.png',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(
      FILES.map(url => new Request(url, {
        cache: 'reload'
      }))
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.filter(key =>
        key.startsWith('popote-v11-') &&
        key !== CACHE_NAME
      ).map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    try {
      const response = await fetch(event.request, {
        cache: 'no-cache'
      });

      if (response.ok) {
        try {
          await cache.put(
            event.request,
            response.clone()
          );

          if (event.request.mode === 'navigate') {
            await cache.put('./', response.clone());
            await cache.put('./index.html', response.clone());
          }
        } catch (error) {}
      }

      return response;

    } catch (error) {
      const saved = await cache.match(event.request);

      if (saved) return saved;

      if (event.request.mode === 'navigate') {
        return await cache.match('./index.html')
          || Response.error();
      }

      return Response.error();
    }
  })());
});
