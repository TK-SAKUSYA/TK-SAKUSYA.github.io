// YouTube_Player service worker
// キャッシュ名は他アプリ（youtube- 等）と衝突しない接頭辞にする。
// 更新時はバージョンを上げること（古いキャッシュは activate で削除される）。
const CACHE = 'yt-player-v4';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg?v=2'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // 同一オリジンの他アプリのキャッシュは消さない
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('yt-player-') && k !== CACHE)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 外部（YouTube埋め込み等）はキャッシュしない
  // 自分のスコープ（youtube-clone/ 配下）以外は対象にしない
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  if (req.mode === 'navigate') {
    // network-first: 更新をすぐ届け、オフライン時はキャッシュで開く
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // その他の同一スコープ資産は stale-while-revalidate
  e.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
