const CACHE='pikachu-dex-v2.2-legendary-v5';
const CORE=["./","./index.html","./legendary.html","./style.css?v=1.17","./tabs.css?v=2.0","./legendary.css?v=2.0","./app.js?v=2.0","./data.js?v=1.17","./legendary-app.js?v=2.2","./legendary-data.js?v=2.2","./manifest.webmanifest","./assets/legendary-v5/gmax-01.webp","./assets/legendary-v5/gmax-02.webp","./assets/legendary-v5/gmax-03.webp","./assets/legendary-v5/gmax-04.webp","./assets/legendary-v5/gmax-05.webp","./assets/legendary-v5/legendary-01.webp","./assets/legendary-v5/legendary-02.webp","./assets/legendary-v5/legendary-03.webp","./assets/legendary-v5/legendary-04.webp","./assets/legendary-v5/legendary-05.webp","./assets/legendary-v5/legendary-06.webp","./assets/legendary-v5/legendary-07.webp","./assets/legendary-v5/legendary-08.webp","./assets/legendary-v5/legendary-09.webp","./assets/legendary-v5/legendary-10.webp","./assets/legendary-v5/legendary-11.webp","./assets/legendary-v5/legendary-12.webp","./assets/legendary-v5/legendary-13.webp","./assets/legendary-v5/legendary-14.webp","./assets/legendary-v5/legendary-15.webp","./assets/legendary-v5/legendary-16.webp","./assets/legendary-v5/legendary-17.webp","./assets/legendary-v5/legendary-18.webp","./assets/legendary-v5/legendary-19.webp","./assets/legendary-v5/legendary-20.webp","./assets/legendary-v5/legendary-21.webp","./assets/legendary-v5/ultra-01.webp","./assets/legendary-v5/ultra-02.webp","./assets/legendary-v5/ultra-03.webp"];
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
      catch(error){return await cache.match(request)||await cache.match(new URL(new URL(request.url).pathname.endsWith('/legendary.html')?'./legendary.html':'./index.html',self.registration.scope).href)||Response.error();}
    }
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request,{cache:'reload'});
    if(response.ok)await cache.put(request,response.clone());
    return response;
  })());
});
