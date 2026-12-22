import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const src=fs.readFileSync(fileURLToPath(new URL('../web/sw.js',import.meta.url)),'utf8');

function sandbox(net){
  const store=new Map(),handlers={};
  const cacheFor=n=>{if(!store.has(n))store.set(n,new Map());const m=store.get(n);return {add:async u=>{const r=await net(u);if(!r.ok)throw Error('x');m.set(u,r);},put:async(rq,r)=>{m.set(rq.url??rq,r);},keys:async()=>[...m.keys()]};};
  const caches={open:async n=>cacheFor(n),keys:async()=>[...store.keys()],delete:async n=>store.delete(n),match:async rq=>{for(const m of store.values())if(m.has(rq.url))return m.get(rq.url);}};
  const self={location:new URL('https://example.org/app/web/sw.js'),addEventListener:(t,f)=>{handlers[t]=f;},skipWaiting(){},clients:{claim:async()=>{}}};
  const ctx={self,caches,fetch:async u=>net(String(u)),URL,Promise,location:self.location,console};
  vm.runInNewContext(src,ctx);
  return {handlers,store,ctx};
}
const okRes=body=>({ok:true,status:200,json:async()=>JSON.parse(body),clone(){return this;}});

test('Service Worker lädt die Offline-Liste vor und räumt alte Stände weg',async()=>{
  const files=['./','app.mjs','../engine/src/x.js'];let online=true;
  const net=async u=>{if(!online)throw Error('offline');return u.endsWith('precache.json')?okRes(JSON.stringify({version:'9',files})):okRes('"'+u+'"');};
  const {handlers,store}=sandbox(net);
  store.set('bullseyeclub-alt',new Map());
  let wait;await handlers.install({waitUntil:p=>{wait=p;}});await wait;
  assert.deepEqual([...store.get('bullseyeclub-9').keys()].sort(),['https://example.org/app/engine/src/x.js','https://example.org/app/web/','https://example.org/app/web/app.mjs']);
  await handlers.activate({waitUntil:p=>{wait=p;}});await wait;
  assert.equal(store.has('bullseyeclub-alt'),false);assert.equal(store.has('bullseyeclub-9'),true);
  // offline: gespeicherter Stand
  online=false;let answer;
  handlers.fetch({request:{method:'GET',url:'https://example.org/app/web/app.mjs'},respondWith:p=>{answer=p;}});
  assert.ok(await answer);
  // API und Abgleich laufen nie über den Cache
  let called=false;handlers.fetch({request:{method:'GET',url:'https://example.org/api/x'},respondWith:()=>{called=true;}});
  assert.equal(called,false);
});
