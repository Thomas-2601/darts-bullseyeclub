// 0.27.1 AP05: Eine Übung, die im Trainingsplan offen ist, startet als verknüpfter Plan-Schritt.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as M from '../modules/src/training-program.mjs';

test('Übung aus dem Plan startet als Plan-Schritt und verknüpft sich', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000,dataset:{}}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 const d=S.fresh();
 d.trainingPrograms=[M.createProgram(d,{programId:'plan-1',playerId:'local-player',asOf:'2026-12-21T10:00:00Z',weeks:4,days:[1,3,5],minutes:20})];
 storage.set(S.KEY,JSON.stringify(d));
 await import('../web/app.mjs');
 const block=d.trainingPrograms[0].sessions[0].blocks[0];
 sel('nav','training');
 sel('action','train-setup:'+block.mode);
 const html=node('#training-config').innerHTML;
 assert.ok(html.includes('Als Plan-Schritt starten'),'Plan-Hinweis fehlt');
 sel('action','plan-step:plan-1|'+block.id);
 const active=JSON.parse(storage.get(S.KEY)).active;
 assert.equal(active.kind,'training');
 assert.equal(active.programLink.blockId,block.id);
});
