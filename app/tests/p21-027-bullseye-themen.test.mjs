// BullseyeClub: Farbthema-Auswahl, Anwendung auf <html> und Speicherung im Browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('Farbthema: Auswahl wird gespeichert, auf <html> gesetzt und ist ungültigen Werten gesperrt', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 const html={dataset:{}};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}},documentElement:html};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 const act=a=>sel('action',a);
 const has=txt=>assert.ok(node('#app').innerHTML.includes(txt),txt+' fehlt');
 await import('../web/app.mjs');
 sel('nav','settings');
 has('palette-chip');
 assert.equal(html.dataset.theme,'gruen','Standard ist Clubhouse Grün');
 act('palette:navy');
 assert.equal(storage.get('bullseyeclub.palette'),'navy');
 assert.equal(html.dataset.theme,'navy');
 has('aria-pressed="true"');
 act('palette:hell');
 assert.equal(html.dataset.theme,'hell');
 act('palette:unbekannt');
 assert.equal(node('#notice').textContent,'Unbekanntes Farbthema');
 assert.equal(storage.get('bullseyeclub.palette'),'hell','ungültiger Wert wird nicht gespeichert');
});
