// 0.27.1 AP04: einfaches K.o.-Turnier auf der Turnierseite (Harness wie web-ui-smoke, ohne Browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';

test('K.o.-Turnier: anlegen, Halbfinale und Finale eintragen', async () => {
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{scrollHeight:1000}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 globalThis.confirm=()=>true;
 const nav=p=>events.click({target:{closest:()=>({dataset:{nav:p}})}});
 const submit=(id,values)=>events.submit({preventDefault(){},target:{id,values,dataset:{}}});
 const has=txt=>assert.ok(node('#app').innerHTML.includes(txt),txt+' fehlt');
 await import('../web/app.mjs');
 nav('cups');
 submit('ko-form',{name:'Pokal',players:'Anna\nBen\nClara\nDaniel',legs:'1'});
 has('Pokal');
 has('Runde 1');
 submit('ko-result',{matchId:'R1-M1',winner:'Anna'});
 submit('ko-result',{matchId:'R1-M2',winner:'Clara'});
 has('Runde 2');
 const st=JSON.parse(storage.get(S.KEY));
 const c=st.knockoutCups[0];
 assert.equal(c.tree.rounds.length,2);
 const final=c.tree.rounds[1][0];
 assert.equal(final.a,'Anna');
 assert.equal(final.b,'Clara');
});

test('K.o.-Turniere: Import prüft ID und Baum', async () => {
  const FB = await import('../web/full-backup.mjs');
  assert.doesNotThrow(() => FB.validateSnapshot({ ...S.fresh(), knockoutCups: [{ id: 'k1', tree: { rounds: [[]] } }] }));
  assert.throws(() => FB.validateSnapshot({ ...S.fresh(), knockoutCups: [{ tree: { rounds: [] } }] }), /K\.o\.-Turniere/);
});
