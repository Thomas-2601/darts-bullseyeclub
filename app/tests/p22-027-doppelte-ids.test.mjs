// 0.27.2 AP01: doppelte Kennungen blockieren den Start nicht, werden gemeldet und nicht verändert.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('duplicateIds meldet Doppelte, ignoriert ohne Kennung und ändert nichts', () => {
 const d=S.fresh();
 d.matches=[{id:'m1'},{id:'m1'},{id:'m2'},{}];
 d.friends=[{id:'f1'},{id:'f1'}];
 const before=JSON.stringify(d);
 const r=S.duplicateIds(d);
 assert.equal(r.count,2);
 assert.ok(r.examples.includes('matches: m1'));
 assert.equal(JSON.stringify(d),before,'Daten bleiben unverändert');
 assert.equal(S.duplicateIds(S.fresh()).count,0);
});

test('App startet mit doppelten Kennungen und zeigt eine schließbare Warnung', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 const d=S.fresh();
 d.academyAnswersV1=[{id:'a1',correct:true},{id:'a1',correct:true}];
 const before=JSON.stringify(d);
 storage.set(S.KEY,before);
 await import('../web/app.mjs');
 events.click({target:{closest:()=>({dataset:{nav:'home'}})}});
 const html=node('#app').innerHTML;
 assert.ok(html.includes('doppelte Kennung'),'Warnung fehlt: '+html.slice(0,200));
 assert.equal(storage.get(S.KEY),before,'Daten bleiben unverändert');
 events.click({target:{closest:()=>({dataset:{action:'data-warning-ok'}})}});
 assert.ok(!node('#app').innerHTML.includes('doppelte Kennung'),'Warnung bleibt nach Bestätigung');
});
