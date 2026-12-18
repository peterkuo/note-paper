importScripts('./version.js');
const prefix = 'webapp:' + self.registration.scope + ':';
const version = prefix + 'ink:' + RELEASE;
const files = [
  './', './index.html', './style.css', './app.js', './manifest.webmanifest',
  './version.js', './locales.js', './site.js', './download.js', './offline.html', './LICENSE',
  './icons/app-180.png', './icons/app-192.png', './icons/app-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(async cache => {
    await cache.addAll(files.map(url => new Request(url, { cache: 'reload' })));
    // A deployment may change while the files are downloading.
    const cached = await cache.match('./version.js');
    if ((await cached.text()).trim() !== "const RELEASE = '" + RELEASE + "';") {
      throw Error('Inconsistent release');
    }
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

// Only a worker with a complete installation can control the page.
self.addEventListener('message', event => {
  if (event.data === 'webNotePaper:version') {
    event.source?.postMessage({type: 'webNotePaper:version', release: RELEASE});
  }
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(version).then(async cache =>
    await cache.match(event.request, { ignoreSearch: true }) || fetch(event.request)
  ));
});
