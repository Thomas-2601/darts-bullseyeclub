// 0.27.1 AP07: Änderung in einem zweiten Tab wird erkannt, die Seite blockiert Überschreiben und bietet Neuladen an.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('Zweiter Tab: Änderung wird gemeldet, nichts wird überschrieben', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 const d=S.fresh();
 storage.set(S.KEY,JSON.stringify(d));
 await import('../web/app.mjs');
 // Der andere Tab schreibt einen neuen Stand.
 const other=JSON.stringify({...d,profile:{...d.profile,name:'Anderer Tab'}});
 storage.set(S.KEY,other);
 winEvents.storage({key:S.KEY});
 const html=node('#app').innerHTML;
 assert.ok(html.includes('anderen Tab'),'Hinweis fehlt');
 assert.ok(html.includes('data-action="reload"'),'Neuladen fehlt');
 // Dieser Tab darf den Stand des anderen nicht überschreiben.
 events.click({target:{closest:()=>({dataset:{nav:'settings'}})}});
 assert.equal(storage.get(S.KEY),other,'Stand des anderen Tabs wurde überschrieben');
});
