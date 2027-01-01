const CACHE='santa-is-coming-v5';
const ASSETS=['./','./index.html','./manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('santa-is-coming-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const scope=new URL(self.registration.scope);
  const mine=url.origin===scope.origin&&url.pathname.startsWith(scope.pathname);
  const three=(url.hostname==='cdn.jsdelivr.net'||url.hostname==='unpkg.com'||url.hostname==='cdnjs.cloudflare.com')&&url.pathname.includes('three');
  if(!mine&&!three)return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
