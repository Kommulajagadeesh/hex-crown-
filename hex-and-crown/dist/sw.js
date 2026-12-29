const prefix = 'hex-and-crown:';
const cacheName = prefix + 'v38';
const files = [
  './index.html', './play.html', './privacy.html', './landing.css', './landing.js',
  './lobby.html', './lobby.css',
  './arena.css', './arena.js', './pieces.js', './rules.js', './install.js', './native.js', './native.css',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'
];
const scope = self.registration.scope;
const assets = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {/*  */
  event.waitUntil(
    caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const asset = url.href === scope ? new URL('index.html', scope).href : url.href;
  if (!assets.has(asset)) return;

  event.respondWith(fetch(event.request).catch(async error => {
    const cache = await caches.open(cacheName);
    const saved = await cache.match(asset);
    if (saved) return saved;
    throw error;
  }));
});
