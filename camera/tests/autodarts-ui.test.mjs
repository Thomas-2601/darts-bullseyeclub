import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
test('simulated DOM: manual selection, review, empty gate, export and identical re-download',async()=>{
 class El{constructor(){this.value='';this.children=[];this.disabled=false;this.textContent='';}append(...els){this.children.push(...els);}replaceChildren(...els){this.children=els;this.value=els[0]?.value??'';}remove(){}click(){if(!this.disabled)return this.onclick?.();}}
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new El());return nodes.get(id);},downloads=[];
 const doc={getElementById:get,createElement:()=>new El(),body:new El()};globalThis.document=doc;globalThis.addEventListener=()=>{};globalThis.confirm=()=>true;
 const realInterval=globalThis.setInterval,realFetch=globalThis.fetch,realCreate=URL.createObjectURL,realRevoke=URL.revokeObjectURL;
 let interval,seq=1,fields=[],phase='idle';
 const snap=()=>({mapping:'data.throws|segment',seq,epoch:'stream',at:new Date().toISOString(),fields});
 globalThis.setInterval=fn=>{interval=fn;return 1;};
 globalThis.fetch=async(url)=>{if(url.endsWith('/start'))phase='connected';if(url.endsWith('/stop'))phase='stopped';return {ok:true,json:async()=>({phase,reason:'',messages:seq,ignored:0,candidates:phase==='connected'?[snap()]:[],shapes:[]})};};
 URL.createObjectURL=b=>{downloads.push(b);return 'blob:fake';};URL.revokeObjectURL=()=>{};
 try{
  get('board').value='board';get('equipment').value='setup';
  const src=(await fs.readFile(new URL('../web/autodarts.mjs',import.meta.url),'utf8')).replace("from '/src/autodarts-review.mjs'","from '"+new URL('../src/autodarts-review.mjs',import.meta.url).href+"'");
  await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));await new Promise(r=>setImmediate(r));
  await get('connect').click();assert(get('begin').disabled);get('mapping').value='data.throws|segment';get('mapping').onchange();assert(!get('begin').disabled);
  await get('begin').click();assert.match(get('review-status').textContent,/Sitzung läuft/);
  seq=2;fields=['T20','S20'];await interval();get('load').click();get('dart2').value='MISS';get('dart3').value='S20';await get('accept').click();assert.match(get('totals').textContent,/3 bestätigte Darts/);assert(get('load').disabled);
  seq=3;fields=[];await interval();await get('empty').click();assert.match(get('review-status').textContent,/Entnahme bestätigt/);
  seq=4;fields=['DB'];await interval();get('load').click();await get('accept').click();assert.match(get('totals').textContent,/4 bestätigte Darts/);
  get('export').click();get('export').click();const [a,b]=await Promise.all(downloads.map(x=>x.text()));assert.equal(a,b);assert.deepEqual(JSON.parse(a).darts.map(x=>x.hit),['T20','MISS','S20','DB']);
 }finally{globalThis.setInterval=realInterval;globalThis.fetch=realFetch;URL.createObjectURL=realCreate;URL.revokeObjectURL=realRevoke;}
});
