const CACHE='apury-v2';
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(['./','./index.html','./manifest.webmanifest','./icon.svg']))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.origin!==self.location.origin)return;
  /* アプリー自身のファイルだけ扱う（他のアプリのアイコンやページはキャッシュしない） */
  const scopePath=new URL(self.registration.scope).pathname;
  if(!u.pathname.startsWith(scopePath))return;
  e.respondWith(fetch(e.request).then(r=>{
    const cp=r.clone();
    caches.open(CACHE).then(c=>c.put(e.request,cp));
    return r;
  }).catch(()=>caches.match(e.request)));
});
