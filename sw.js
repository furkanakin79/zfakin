// Service Worker - Çevrimdışı Çalışma & Anında Güncelleme Desteği
const CACHE_NAME = 'ders-yildizi-v6.1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './sayi-avcilari.css',
  './app.js',
  './planner.js',
  './math.js',
  './clock.js',
  './multiplication.js',
  './area-multiplication.js',
  './sayi-avcilari.js',
  './fractions.js',
  './bar-model.js',
  './geometry.js',
  './measurements.js',
  './angles.js',
  './notes.js',
  './vocab-data.js',
  './vocab.js',
  './comics.json',
  './confetti.js',
  './manifest.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Network First Stratejisi: İnternet varken daima en güncel kodu sunar
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  const isPdf = /\.pdf(\?|$)/i.test(e.request.url);
  if (isPdf) {
    // PDF dosyalarını önbelleğe alma (iPad depolama sınırını korumak için)
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true })));
    return;
  }

  e.respondWith(
    fetch(e.request)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
        }
        return networkRes;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
