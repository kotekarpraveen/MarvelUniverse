/* MARVELVERSE offline shell + static asset cache.
 * Cache version is deliberately explicit: bump it when cache rules or shell change.
 */
const VERSION = '2026-12-01-1';
const PREFIX = 'marvelverse-';
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`;
const ASSET_CACHE = `${PREFIX}assets-${VERSION}`;
const IMAGE_CACHE = `${PREFIX}images-${VERSION}`;
const AUDIO_CACHE = `${PREFIX}audio-${VERSION}`;
const SHELL_URLS = ['/', '/manifest.webmanifest', '/marvelverse-icon.svg'];
const MAX_IMAGE_ENTRIES = 100;
const MAX_AUDIO_ENTRIES = 8;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL_URLS.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (response.ok) await cache.put(url, response);
      } catch {
        // Installation should still succeed if one optional shell resource is unavailable.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, AUDIO_CACHE]);
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && !keep.has(name)).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  while (keys.length > maxEntries) {
    await cache.delete(keys[0]);
    keys.shift();
  }
}

async function cacheFirst(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
    if (maxEntries) await trimCache(cacheName, maxEntries);
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
      if (maxEntries) await trimCache(cacheName, maxEntries);
    }
    return response;
  });
  if (cached) {
    // Keep the old image visible while refreshing it in the background.
    return cached;
  }
  return network;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const update = (async () => {
      const shell = await caches.open(SHELL_CACHE);
      const response = await fetch(request);
      if (response.ok) await shell.put('/', response.clone());
      return response;
    })();
    // Attach the refresh to the event immediately so it can finish after cached HTML is returned.
    event.waitUntil(update.then(() => undefined).catch(() => undefined));
    event.respondWith((async () => {
      const shell = await caches.open(SHELL_CACHE);
      const cached = await shell.match('/');
      return cached || update;
    })());
    return;
  }

  if (request.destination === 'script' || request.destination === 'style' || request.destination === 'font' ||
      url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  if (request.destination === 'image' || url.pathname.startsWith('/api/tmdb-image')) {
    const refresh = (async () => {
      const cache = await caches.open(IMAGE_CACHE);
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
        await trimCache(IMAGE_CACHE, MAX_IMAGE_ENTRIES);
      }
      return response;
    })();
    event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(IMAGE_CACHE);
      return (await cache.match(request)) || refresh;
    })());
    return;
  }

  if (request.destination === 'audio' || /\\.mp3(?:$|\\?)/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(AUDIO_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      const size = Number(response.headers.get('content-length') || 0);
      // Avoid filling device storage with long audio files; cache only small previews/tracks.
      if (response.ok && response.type === 'basic' && (!size || size <= 6 * 1024 * 1024)) {
        await cache.put(request, response.clone());
        await trimCache(AUDIO_CACHE, MAX_AUDIO_ENTRIES);
      }
      return response;
    })());
  }
});
