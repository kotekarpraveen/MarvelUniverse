/* MARVELVERSE offline shell + static asset cache.
 * Vite injects a content-based build version and the initial route's precache list.
 */
const VERSION = '__BUILD_VERSION__';
const IS_DEV_SW = VERSION === '__' + 'BUILD_VERSION__';
const PRECACHE_URLS = [];
const PREFIX = 'marvelverse-';
const SHELL_CACHE = `${PREFIX}shell-${VERSION}`;
const ASSET_CACHE = `${PREFIX}assets-v2`;
const IMAGE_CACHE = `${PREFIX}images-v1`;
const AUDIO_CACHE = `${PREFIX}audio-${VERSION}`;
const SHELL_URLS = ['/', '/manifest.webmanifest', '/marvelverse-icon.svg'];
const MAX_ASSET_ENTRIES = 180;
const MAX_IMAGE_ENTRIES = 100;
const MAX_AUDIO_ENTRIES = 8;

self.addEventListener('install', (event) => {
  if (IS_DEV_SW) {
    event.waitUntil(self.skipWaiting());
    return;
  }
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    const assets = await caches.open(ASSET_CACHE);
    const urls = [...new Set([...SHELL_URLS, ...PRECACHE_URLS])];
    await Promise.all(urls.map(async (url) => {
      try {
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok) return;
        if (url === '/') await shell.put('/', response);
        else await assets.put(url, response);
      } catch {
        // A missing optional asset should not prevent the app shell from installing.
      }
    }));
    await trimCache(ASSET_CACHE, MAX_ASSET_ENTRIES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  if (IS_DEV_SW) {
    event.waitUntil((async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith(PREFIX)).map((name) => caches.delete(name)));
      const windowClients = await self.clients.matchAll({ type: 'window' });
      await self.registration.unregister();
      await Promise.all(
        windowClients.map((client) => client.navigate(client.url).catch(() => undefined)),
      );
    })());
    return;
  }
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, AUDIO_CACHE]);
    const names = await caches.keys();
    // Keep the versioned HTML shell and audio cache only for the current build.
    // Audio URLs are stable across releases, so versioning prevents stale MP3s
    // from masking newly deployed soundtrack files. Static/image caches persist.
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

async function imageCacheFirst(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  const contentType = response.headers.get('content-type') || '';
  if (response.ok && response.type === 'basic' && contentType.startsWith('image/')) {
    await cache.put(request, response.clone());
    await trimCache(IMAGE_CACHE, MAX_IMAGE_ENTRIES);
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  if (IS_DEV_SW) return;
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

  // Never intercept or cache Vite dev server modules or unhashed source files.
  if (
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/@')
  ) {
    return;
  }

  if (
    url.pathname.startsWith('/assets/') ||
    request.destination === 'font'
  ) {
    event.respondWith(cacheFirst(request, ASSET_CACHE, MAX_ASSET_ENTRIES));
    return;
  }

  if (request.destination === 'image' || url.pathname.startsWith('/api/tmdb-image')) {
    // Movie artwork URLs are stable; cache-first avoids a round trip on repeat visits.
    event.respondWith(imageCacheFirst(request));
    return;
  }
  if (request.destination === 'audio' || /\.mp3(?:$|\?)/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(AUDIO_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      const size = Number(response.headers.get('content-length') || 0);
      // Avoid filling device storage with long audio files; cache only small previews/tracks.
      if (response.ok && response.type === 'basic' && (size > 0 && size <= 6 * 1024 * 1024)) {
        await cache.put(request, response.clone());
        await trimCache(AUDIO_CACHE, MAX_AUDIO_ENTRIES);
      }
      return response;
    })());
  }
});
