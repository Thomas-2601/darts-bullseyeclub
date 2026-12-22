import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../web/store.mjs';
import * as A from '../web/active-conflict.mjs';
import * as M from '../modules/src/index.mjs';
import * as V from '../web/modes.mjs';
import * as T from '../web/team-match.mjs';
const date='2026-12-20T12:00:00Z';
const opts={mode:101,start:'straight',end:'double',players:[{name:'Player'}],seed:1};
const train=()=>({kind:'training',session:M.createSession('segment',{id:'a',playerId:'local-player',startedAt:date,options:{target:'D20',limit:1}})});
test('guard blocks all active states without mutation; discard stages only',()=>{
 const db={...S.fresh(),active:train(),matches:[{id:'historic'}]};const before=JSON.stringify(db);assert.throws(()=>A.requireIdle(db),A.ActiveConflict);const staged=A.stageReplacement(db,db.active,'discard',date);assert.equal(staged.active,null);assert.equal(staged.matches,db.matches);assert.equal(JSON.stringify(db),before);
});
test('stale action and unfinished save rejected',()=>{
 const a=train(),db={...S.fresh(),active:a};assert.throws(()=>A.stageReplacement(db,{...a},'discard',date));assert.throws(()=>A.stageReplacement(db,a,'save',date));assert.equal(db.active,a);
});
test('completed training saved with original history, no mutation',()=>{
 const a=train();a.session=M.recordDart(a.session,'D20');const db={...S.fresh(),active:a};assert.equal(A.activeSummary(a).finished,true);const next=A.stageReplacement(db,a,'save',date);assert.equal(next.trainingSessionsV1.length,1);assert.equal(next.active,null);assert.equal(db.trainingSessionsV1.length,0);
});
test('match summary and save match use canonical replay',()=>{
 let a=S.newMatch(opts,['local-player']);assert.equal(A.activeSummary(a).finished,false);for(const hit of ['T20','S1','D20'])a=S.matchAction(a,{type:'dart',hit});assert.equal(A.activeSummary(a).finished,true);const d=A.finishActive({...S.fresh(),active:a},date);assert.equal(d.matches.length,1);
});
test('mode and team summary works',()=>{
 const a=V.newMode({id:'m',game:'atc-standard',players:[{name:'Player'}],playerIds:['local-player'],seed:1});assert.equal(A.activeSummary(a).finished,false);
 const t=T.newTeam({id:'t',teams:[{name:'A',players:['A1','A2']},{name:'B',players:['B1','B2']}],playerIds:['1','2','3','4'],options:opts});assert.match(A.activeSummary(t).title,/Doppel/);
});
test('UI conflict: cancel, resume, invalid replacement rollback, save then start, explicit discard, stale storage',async()=>{
 const nodes=new Map(),events={},winEvents={},storage=new Map();
 const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',open:false,showModal(){this.open=true;},close(){this.open=false;},scrollIntoView(){}});return nodes.get(selector);};
 globalThis.document={querySelector:node,addEventListener:(k,fn)=>events[k]=fn,body:{dataset:{},scrollHeight:1000}};
 globalThis.window={addEventListener:(k,fn)=>winEvents[k]=fn,scrollTo(){}};
 globalThis.location={hash:''};
 let fail=false;globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('Storage full');storage.set(k,v);}};
 globalThis.FormData=class{constructor(el){this.entries=el.values;}*[Symbol.iterator](){yield* Object.entries(this.entries)}};
 const click=(kind,value)=>events.click({target:{closest:()=>({dataset:{[kind]:value}})}});
 const nav=p=>click('nav',p),act=a=>click('action',a);
 const submit=(id,values,dataset={})=>events.submit({preventDefault(){},target:{id,values,dataset}});
 const state=()=>JSON.parse(storage.get(S.KEY)),dialog=()=>node('#active-conflict');
 const match={opponent:'solo',mode:'101',start:'straight',end:'double',legs:'1',sets:'1',starter:'alternate'};
 await import('../web/app.mjs');nav('play');submit('match-form',match);act('hit:T20');const first=state().active;
 nav('training');act('train-setup:segment');assert.equal(dialog().open,false);
 submit('training-form',{target:'D20',limit:'2'},{mode:'segment'});assert.equal(dialog().open,true);assert.match(dialog().innerHTML,/Fortsetzen/);assert.deepEqual(state().active,first);
 act('conflict-cancel');assert.equal(dialog().open,false);assert.deepEqual(state().active,first);assert.equal(location.hash,'training');
 submit('training-form',{target:'D20',limit:'2'},{mode:'segment'});act('conflict-resume');assert.equal(location.hash,'active');assert.deepEqual(state().active,first);
 nav('training');submit('training-form',{target:'BAD',limit:'2'},{mode:'segment'});act('conflict-discard');assert.deepEqual(state().active,first);assert.match(node('#notice').textContent,/Invalid field/);
 submit('training-form',{target:'D20',limit:'2'},{mode:'segment'});fail=true;act('conflict-discard');fail=false;assert.deepEqual(state().active,first);assert.match(node('#notice').textContent,/Storage full/);
 nav('active');act('hit:S1');act('hit:D20');nav('play');submit('match-form',{...match,mode:'301'});assert.match(dialog().innerHTML,/Speichern und weiter/);
 act('conflict-save');assert.equal(state().matches.length,1);assert.equal(state().active.options.mode,301);assert.notEqual(state().active.id,first.id);
 nav('training');act('daily-block:score');assert.equal(dialog().open,true);act('conflict-discard');assert.equal(state().active.kind,'training');assert.equal(state().matches.length,1);
 nav('play');submit('match-form',match);assert.equal(dialog().open,true);winEvents.storage({key:S.KEY});assert.equal(dialog().open,false);act('conflict-discard');assert.equal(state().active.kind,'training');
});
