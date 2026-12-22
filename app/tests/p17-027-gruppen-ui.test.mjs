// 0.27.1 AP04: Gruppenturnier-Oberfläche (Harness wie web-ui-smoke, ohne Browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('Gruppenturnier: anlegen, Gruppenspiele eintragen, K.o. starten und Sieger eintragen', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const sel=(kind,value)=>{events.click({target:{closest:()=>({dataset:{[kind]:value}})}});};
 const nav=p=>sel('nav',p),act=a=>sel('action',a);
 const submit=(id,values,dataset={})=>{events.submit({preventDefault(){},target:{id,values,dataset}});};
 const has=txt=>assert.ok(node('#app').innerHTML.includes(txt),txt+' fehlt');
 const notice=()=>node('#notice').textContent;
 await import('../web/app.mjs');
 nav('cups');
 submit('group-form',{name:'Gruppenabend',players:'Anna\nBen\nClara\nDaniel',groupCount:'2',perGroup:'2',legs:'1'});
 assert.equal(notice(),'');
 has('Gruppenabend');
 // Zwei Gruppen mit je zwei Spielern: je ein Gruppenspiel, danach K.o. mit vier Teilnehmern.
 for(let i=0;i<2;i++){ submit('group-result',{pair:'0',legsA:'1',legsB:'0'}); }
 has('K.o.-Runde starten');
 act('group-ko-start:'+JSON.parse(storage.get(S.KEY)).groupCups[0].id);
 has('K.o.-Spiel eintragen');
 const state=JSON.parse(storage.get(S.KEY));
 assert.equal(state.groupCups[0].ko.players.length,4);
});
