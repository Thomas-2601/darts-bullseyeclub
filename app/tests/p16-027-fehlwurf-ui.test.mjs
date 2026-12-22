// 0.27.1 AP03: Fehlwurf-Übung auf der Akademie-Seite (Harness wie web-ui-smoke, ohne Browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('Fehlwurf-Übung: Start, Antwort, Auswertung', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>{events.click({target:{closest:()=>({dataset:{[kind]:value}})}});assert.equal(node('#notice').textContent,'');};
 const nav=p=>sel('nav',p),act=a=>sel('action',a);
 const submit=(id,values,dataset={})=>{events.submit({preventDefault(){},target:{id,values,dataset}});assert.equal(node('#notice').textContent,'');};
 const has=txt=>assert.ok(node('#app').innerHTML.includes(txt),txt+' fehlt');
 await import('../web/app.mjs');
 nav('checkout');
 has('Fehlwurf-Übung');
 act('drill-new');
 has('Der Dart war');
 has('Welcher Dart kommt als Nächstes?');
 submit('drill-form',{answer:'kein-gueltiger-wert'});
 has('Falsch');
 has('Nächste Übung');
 act('drill-new');
 has('Der Dart war');
});

test('Fehlwurf-Übungen werden gespeichert und ungültige Einträge beim Import abgelehnt', async () => {
  const FB = await import('../web/full-backup.mjs');
  const good = { ...S.fresh(), drillResultsV1: [{ id: 'd1', correct: true }] };
  assert.doesNotThrow(() => FB.validateSnapshot(good));
  assert.throws(() => FB.validateSnapshot({ ...S.fresh(), drillResultsV1: [{ id: 'd1', correct: 'ja' }] }), /Fehlwurf-Übungen/);
});
