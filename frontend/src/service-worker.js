/* global config, self, caches */
const shellPrefix = 'darja-shell-';
const shellCache = shellPrefix + config.version;
const mediaCache = 'darja-media-v1';
const mediaLimit = 64;
const shellPaths = new Set(config.shell);
const offlineStorefront = /^\/(?:kids|adults|about|celebrities|search|wishlist|cart|product\/[^/]+)?\/?$/;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(shellCache).then(cache =>
    cache.addAll(config.shell.map(url => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(shellPrefix) && key !== shellCache)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function navigate(request, pathname) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(shellCache);
    const fallback = offlineStorefront.test(pathname) ? '/index.html' : '/offline.html';
    return (await cache.match(fallback)) || Response.error();
  }
}

async function serveShellAsset(request, pathname) {
  const cache = await caches.open(shellCache);
  return (await cache.match(pathname)) || fetch(request);
}

async function serveImage(request) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    return (await caches.match(request, { cacheName: mediaCache })) || Response.error();
  }
  if (response.ok && !response.redirected && response.headers.get('content-type')?.startsWith('image/')) {
    try {
      const cache = await caches.open(mediaCache);
      await cache.put(request, response.clone());
      const entries = await cache.keys();
      await Promise.all(entries.slice(0, Math.max(0, entries.length - mediaLimit)).map(key => cache.delete(key)));
    } catch {
      // Image delivery still works when the browser denies cache writes.
    }
  }
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin ||
      pathname === '/api' || pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request, pathname));
  } else if (shellPaths.has(pathname)) {
    event.respondWith(serveShellAsset(request, pathname));
  } else if (request.destination === 'image') {
    event.respondWith(serveImage(request));
  }
});
