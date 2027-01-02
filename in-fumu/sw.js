const CACHE='in-fumu-v7-timerfix';
const ASSETS=['./','./index.html','./manifest.webmanifest'];
const THREE_CDN='https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(async c=>{
  await c.addAll(ASSETS);
  try{await c.add(THREE_CDN);}catch(err){}
}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('in-fumu-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const scope=new URL(self.registration.scope);
  if(e.request.url===THREE_CDN){
    e.respondWith(caches.match(THREE_CDN).then(hit=>hit||fetch(e.request).then(r=>{
      const copy=r.clone();caches.open(CACHE).then(c=>c.put(THREE_CDN,copy));return r;
    })));
    return;
  }
  if(!(url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)))return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
