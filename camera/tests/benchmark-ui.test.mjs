import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
test('simulated benchmark UI records explicit miss, preserves ledger on bad import or storage failure, rejects stale tab',async()=>{
 class El{constructor(){this.value='';this.children=[];this.handlers={};this.textContent='';}append(...e){this.children.push(...e);}replaceChildren(...e){this.children=e;}addEventListener(k,f){this.handlers[k]=f;}async fire(k){return this.handlers[k]?.({preventDefault(){}});}}
 const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,new El());return nodes.get(k);};
 globalThis.document={getElementById:get,createElement:()=>new El()};globalThis.confirm=()=>true;
 const key='darts-camera-benchmark-v1';let raw=null,fail=false;
 globalThis.localStorage={getItem:()=>raw,setItem(k,v){assert.equal(k,key);if(fail)throw Error('quota');raw=v;}};
 const src=(await fs.readFile(new URL('../web/benchmark.mjs',import.meta.url),'utf8')).replace("from '/src/recognition-benchmark.mjs'","from '"+new URL('../src/recognition-benchmark.mjs',import.meta.url).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 for(const [k,v] of Object.entries({source:'own',condition:'room',version:'R8',kind:'throw',actual:'MISS',proposal:'none'}))get(k).value=v;
 await get('trial').fire('submit');assert.equal(JSON.parse(raw).trials.length,1);assert.match(get('history').children[0].textContent,/nicht erkannt/);
 const saved=raw;get('actual').value='T20';get('proposal').value='T20';fail=true;await get('trial').fire('submit');assert.equal(raw,saved);assert.match(get('status').textContent,/Nicht gespeichert/);
 fail=false;get('import').files=[{size:10,text:async()=>'{'}];await get('import').fire('change');assert.equal(raw,saved);assert.match(get('status').textContent,/abgelehnt/);
 get('compare-condition').value='room';get('own-version').value='R8';get('auto-version').value='AD';await get('compare').fire('click');assert.match(get('results').children.at(-1).textContent,/Kein direkter Unterschied/);
 raw=JSON.stringify({schema:'darts-camera-benchmark/1',trials:[]});await get('trial').fire('submit');assert.match(get('status').textContent,/anderen Tab/);assert.equal(JSON.parse(raw).trials.length,0);
});
