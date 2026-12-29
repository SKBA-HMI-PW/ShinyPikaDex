const CACHE='pikachu-dex-v2.3-ownership-filter';
const CORE=["./","./index.html","./legendary.html","./style.css?v=2.3","./tabs.css?v=2.0","./legendary.css?v=2.0","./app.js?v=2.3","./data.js?v=1.17","./legendary-app.js?v=2.3","./legendary-data.js?v=2.3","./manifest.webmanifest"];
const LEGENDARY_ASSETS='pikachu-dex-legendary-v5-assets';
const isLegendaryAsset=url=>/\/assets\/legendary-(?:v5|preview-v5)\//.test(new URL(url).pathname);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  const imageCache=await caches.open(LEGENDARY_ASSETS);
  for(const key of keys.filter(k=>k==='pikachu-dex-v2.2-legendary-v5')){
    const prior=await caches.open(key);
    for(const request of await prior.keys()){
      if(!isLegendaryAsset(request.url)) continue;
      try{const response=await prior.match(request);if(response&&response.ok)await imageCache.put(request,response);}catch(_){}
    }
  }
  await Promise.all(keys.filter(key=>key.startsWith('pikachu-dex-')&&key!==CACHE&&key!==LEGENDARY_ASSETS).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(isLegendaryAsset(request.url)?LEGENDARY_ASSETS:CACHE);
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
