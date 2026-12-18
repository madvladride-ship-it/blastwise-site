const STATIC_CACHE = 'blastwise-static-v66';
const PAGE_CACHE = 'blastwise-pages-v66';
const SCOPE = self.registration.scope;
const BASE_PATH = new URL(SCOPE).pathname;
const CORE = ['manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png']
  .map((path) => new URL(path, SCOPE).href);

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => (key.startsWith("blastwise-static-") || key.startsWith("blastwise-pages-")) && ![STATIC_CACHE, PAGE_CACHE].includes(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.startsWith(BASE_PATH) ? url.pathname.slice(BASE_PATH.length) : '';

  if (path === 'sw.js') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        return response;
      } catch {
        return (await caches.match(request)) || Response.error();
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(PAGE_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match(new URL('index.html', SCOPE).href)) || Response.error();
      }
    })());
    return;
  }

  const isVideo = /\.(?:mp4|webm|mov)$/i.test(path);
  const isCacheable = path.startsWith('css/') ||
    path.startsWith('js/') ||
    path.startsWith('icons/') ||
    path.startsWith('assets/fonts/') ||
    path.startsWith('assets/twin/') ||
    path === 'manifest.webmanifest';

  if (!isVideo && isCacheable) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(STATIC_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
});
