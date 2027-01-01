// 0.27.1 AP05: jede Trainingsübung ist über die Oberfläche startbar (Kachel, Einstellungen, Start).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as M from '../modules/src/training.mjs';

test('Jede Übung hat eine Startkachel und startet über die Oberfläche', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 await import('../web/app.mjs');
 sel('nav','training');
 const html=node('#app').innerHTML;
 const missing=Object.keys(M.MODES).filter(k=>!html.includes('data-action="train-setup:'+k+'"'));
 assert.deepEqual(missing,[...M.DOPPELTE_UEBUNGEN],'Übungen ohne Startkachel'); // „Count Up“ ist dieselbe Aufgabe wie „High Score“ und steht deshalb nicht mehr zur Wahl
 // Eine Übung aus der Gruppe „Weitere Übungen“ über Einstellungen starten.
 const last=Object.keys(M.MODES).find(k=>k==='pressure-9');
 sel('action','train-setup:'+last);
 assert.ok(node('#training-config').innerHTML.includes('training-form'),'Einstellungen fehlen');
 events.submit({preventDefault(){},target:{id:'training-form',values:{},dataset:{mode:last}}});
 assert.equal(node('#notice').textContent,'');
 assert.equal(JSON.parse(storage.get(S.KEY)).active?.kind,'training','Übung läuft nicht');
});
