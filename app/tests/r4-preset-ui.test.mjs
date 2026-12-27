import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
test('selected profile target is displayed and actually starts 501 with that target',async()=>{
 let db={...S.fresh(),profile:{id:'local-player',name:'Thomas'}};
 for(let i=1;i<=3;i++){
  let a=S.newMatch({mode:501,start:'straight',end:'double',players:[{name:'Thomas',bot:null}],seed:i},['local-player']);
  for(const hit of [...Array(24).fill('MISS'),...Array(8).fill('T20'),'S1','D10'])a=S.matchAction(a,{type:'dart',hit});
  db=S.finishMatch({...db,active:a},new Date(Date.now()-i*86400000).toISOString());
 }
 const nodes=new Map(),events={},memory=new Map([[S.KEY,JSON.stringify(db)]]);
 const node=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:'',textContent:'',value:'',showModal(){this.open=true;},close(){this.open=false;}});return nodes.get(k);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{dataset:{}}};
 globalThis.window={addEventListener(){},scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 const act=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 await import('../web/app.mjs');act('nav','sparring');
 events.submit({preventDefault(){},target:{id:'sparring-config',values:{type:'balanced',estimate:'40',legs:'1',starter:'fixed',preset:'plus5'},dataset:{}}});
 assert.match(node('#app').innerHTML,/Gewählte Profil-Vorgabe/);
 assert.match(node('#app').innerHTML,/Mit Profil-Vorgabe starten/);
 act('action','sparring-continuous:preset');
 const state=JSON.parse(memory.get(S.KEY));
 assert.equal(state.active.cpuPreset,'plus5');
 assert.equal(state.active.options.strength.version,4);assert.equal(state.active.options.players[1].type,'balanced');
 // 0.26.0 AP02: Konstanz-Anpassung (−1) ist im Ziel enthalten; vorher 49.2 (Rohwert + 5).
 assert.equal(state.active.options.strength.target,48.2);
 assert.equal(state.cpuAdaptiveByProfile,undefined);
});
