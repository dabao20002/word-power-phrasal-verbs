const CACHE_NAME = 'word-power-pv-v4';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/styles.css',
  './js/sorter.js',
  './js/speech.js',
  './js/ui.js',
  './js/app.js',
  './data/registry.js',
  './data/out.js',
  './data/in.js',
  './data/into.js',
  './data/up.js',
  './data/down.js',
  './data/off.js',
  './data/away.js',
  './data/on.js',
  './data/over.js',
  './data/under.js',
  './data/back.js',
  './data/about.js',
  './data/around.js',
  './data/across.js',
  './data/through.js',
  './data/by.js',
  './data/along.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // 不攔截 Range 請求（避免 Safari / iOS 與部分瀏覽器播放 MP3 音檔異常）
  if (event.request.headers.has('range')) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});
