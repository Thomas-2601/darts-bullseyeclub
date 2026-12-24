// Offline-Hülle (PWA und Android-App): beim Installieren werden alle Dateien aus precache.json vorgeladen,
// danach gilt „Netz zuerst, sonst gespeicherter Stand“. Daten der App liegen im Gerät, nicht hier.
const BASE=new URL('./',self.location).href;
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil((async()=>{
    try{
      const r=await fetch(BASE+'precache.json',{cache:'no-store'});if(!r.ok)return;
      const {version,files}=await r.json();const c=await caches.open('bullseyeclub-'+version);
      await Promise.all(files.map(f=>c.add(new URL(f,BASE).href).catch(()=>{})));
    }catch(err){}
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    let keep='';try{const r=await fetch(BASE+'precache.json',{cache:'no-store'});if(r.ok)keep='bullseyeclub-'+(await r.json()).version;}catch(err){}
    for(const k of await caches.keys())if(k.startsWith('bullseyeclub-')&&k!==keep)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/')||u.pathname.includes('/sync/'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.keys().then(async ks=>{const k=ks.find(x=>x.startsWith('bullseyeclub-'));if(k)(await caches.open(k)).put(e.request,c);});}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
