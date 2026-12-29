const CACHE='pikachu-dex-v1.17-trim-card-margins';
const CORE=['./','./index.html','./style.css?v=1.17','./app.js?v=1.17','./data.js?v=1.17','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('pikachu-dex-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==='navigate'){
      try{const response=await fetch(request,{cache:'no-cache'});if(response.ok)await cache.put(request,response.clone());return response;}
      catch(error){return await cache.match(request)||await cache.match(new URL('./index.html',self.registration.scope).href)||Response.error();}
    }
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request,{cache:'reload'});
    if(response.ok)await cache.put(request,response.clone());
    return response;
  })());
});
