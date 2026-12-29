const CACHE='pikachu-dex-v2.0-independent-legendary';
const CORE=["./","./index.html","./legendary.html","./style.css?v=1.17","./tabs.css?v=2.0","./legendary.css?v=2.0","./app.js?v=2.0","./data.js?v=1.17","./legendary-app.js?v=2.0","./legendary-data.js?v=2.0","./manifest.webmanifest","./assets/legendary/gmax-1.webp","./assets/legendary/legendary-1.webp","./assets/legendary/legendary-2.webp","./assets/legendary/legendary-3.webp","./assets/legendary/legendary-4.webp","./assets/legendary/legendary-5.webp","./assets/legendary/ultra-1.webp"];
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
