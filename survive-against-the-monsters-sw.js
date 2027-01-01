const CACHE='survive-monsters-v7';
const ASSETS=['./survive-against-the-monsters.html','./survive-against-the-monsters-manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('survive-monsters-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const mine=/\/(survive-against-the-monsters\.html|survive-against-the-monsters-manifest\.webmanifest)$/.test(url.pathname);
  const cdn=url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/three@');
  if(!mine&&!cdn)return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
