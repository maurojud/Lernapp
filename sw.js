// Immutable release cache. Only same-origin app shell resources may be read offline.
// Keep the list explicit: no credentials, OAuth paths or database traffic are cached.
const scopePath = new URL(self.registration.scope).pathname;
const prefix = 'lernapp-shell-' + encodeURIComponent(scopePath) + '-';
const release = prefix + '06';
const files = ['./','config.js','auth.js','start.js','math.js','styles.css','app.webmanifest','app.js','core.js','source.js','cloud.js','storage.js','views.js','ui.js','forms.js',
  'assets/icon.svg','assets/icon-192.png','assets/icon-512.png','assets/icon-180.png',
  'assets/surface.svg','assets/mechanik.svg','assets/physik.svg','assets/funktion.svg','assets/mikro.svg'];
const urls = new Set(files.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(release);
  await Promise.all([...urls].map(async url=>{
    const response=await fetch(url,{cache:'reload',redirect:'error'});
    if (!response.ok || (url!==self.registration.scope && response.headers.get('Content-Type')?.includes('text/html'))) throw new Error('Asset unavailable');
    await cache.put(url,response);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) {
    const previous = scopePath==='/' && key.startsWith('lernkurve-shell-');
    if ((previous || key.startsWith(prefix)) && key!==release) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if (req.method!=='GET' || !urls.has(req.url)) return;
  const url=req.url;
  event.respondWith((async()=>{
    try {
      const response=await fetch(req);
      if(url.endsWith("/config.js") && response.ok) {
        const cache=await caches.open(release);
        await cache.put(url,response.clone()).catch(()=>{});
      }
      return response;
    }
    catch(error) {
      const cache=await caches.open(release);
      const response=await cache.match(url);
      if(response) return response;
      throw error;
    }
  })());
});
