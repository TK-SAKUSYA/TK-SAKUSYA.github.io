// 宿題のお知らせ 専用 Service Worker
// スコープは登録側で ./shukudai-notice.html に限定されており、
// fetch もこのアプリの3ファイル以外には一切介入しない。
const CACHE_NAME = 'shukudai-notice-v3';
const APP_FILES = [
  './shukudai-notice.html',
  './shukudai-notice.webmanifest',
  './shukudai-notice-icon.svg?v=2'
];
const ALLOWED_PATHS = new Set([
  '/shukudai-notice.html',
  '/shukudai-notice.webmanifest',
  '/shukudai-notice-icon.svg'
]);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('shukudai-notice-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // このアプリのファイル以外（他のTKアプリ全部を含む）には一切介入しない
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !ALLOWED_PATHS.has(url.pathname)) {
    return;
  }
  if (url.pathname === '/shukudai-notice.html') {
    // HTMLは network-first、オフライン時だけキャッシュにfallback
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./shukudai-notice.html', copy));
          return response;
        })
        .catch(() => caches.match('./shukudai-notice.html'))
    );
    return;
  }
  // manifest / icon は cache-first
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
