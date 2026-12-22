// 0.27.1 UI-Politur: Verwerfen einer laufenden Einheit nur per Halten oder nach Bestätigung.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('Verwerfen: kurzer Klick fragt nach, Halten verwirft ohne Rückfrage', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 let asked=0,answer=false;
 globalThis.confirm=()=>{asked++;return answer;};
 const sel=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 const nav=p=>sel('nav',p),act=a=>sel('action',a);
 const submit=(id,values,dataset={})=>events.submit({preventDefault(){},target:{id,values,dataset}});
 const state=()=>JSON.parse(storage.get(S.KEY));
 const btnHold={isTrusted:true,target:{closest:()=>({dataset:{action:'discard',hold:'1'},classList:{add(){},remove(){}}})}};
 const clickHold={target:{closest:()=>({dataset:{action:'discard',hold:'1'}})}};
 await import('../web/app.mjs');
 nav('play');
 submit('match-form',{opponent:'solo',mode:'501',start:'straight',end:'double',legs:'1',sets:'1',starter:'alternate'});
 assert.ok(state().active,'Einheit muss laufen');

 // Kurzer Klick: Rückfrage, Abbruch behält die Einheit.
 act('discard');
 assert.equal(asked,1);
 assert.ok(state().active,'Abbruch der Rückfrage verwirft nichts');

 // Zu kurz gehalten (Loslassen vor 900 ms): nichts wird verworfen.
 events.pointerdown(btnHold);
 events.pointerup({});
 await new Promise(r=>setTimeout(r,1000));
 assert.ok(state().active,'Loslassen vor 900 ms verwirft nichts');
 assert.equal(asked,1);

 // Halten: 900 ms gedrückt verwirft ohne Rückfrage.
 events.pointerdown(btnHold);
 await new Promise(r=>setTimeout(r,1000));
 assert.equal(state().active,null,'Halten verwirft die Einheit');
 assert.equal(asked,1,'Halten fragt nicht erneut nach');
 // Der anschließende Klick auf den gehaltenen Knopf wird nicht als zweiter Versuch gewertet.
 events.click(clickHold);
 assert.equal(asked,1);
});
