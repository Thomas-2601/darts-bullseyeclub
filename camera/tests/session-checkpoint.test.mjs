import test from 'node:test';
import assert from 'node:assert/strict';
import {checkpointStore,CHECKPOINT_KEY,encodeCheckpoint,decodeCheckpoint} from '../src/session-checkpoint.mjs';
import {createVisitSession,confirmEmpty,flagRemoval,confirmDart,correctDart,finishSession,exportLabSession} from '../src/visit-session.mjs';
import {makeViews} from '../tools/synthetic.mjs';
import {assessScene} from '../src/scene-state.mjs';
const date=i=>new Date(Date.UTC(2026,11,21,12,0,i)).toISOString();
const begin=()=>confirmEmpty(createVisitSession({sessionId:'saved',boardId:'b',calibrationId:'c',equipmentId:'e',target:'T20',startedAt:date(0)}),{at:date(1),scene:{kind:'empty-board'},operatorConfirmed:true});
const scene=assessScene(makeViews({x:0,y:-103}).map(v=>({...v,empty:v.before})));
const add=(s,i,actual='T20',r=scene)=>confirmDart(s,{at:date(i),scene:r,actual,operatorConfirmed:true});
function memory(){
 const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
test('checkpoint preserves exact confirmed entries and session identity, no images or tickets',()=>{
 const s=add(add(begin(),2),3,'MISS',{kind:'unchanged'});
 const raw=encodeCheckpoint(s,{experimental:true});
 assert.deepEqual(decodeCheckpoint(raw),{schema:'darts-tracker.camera-checkpoint.v1',session:s,experimental:true,strictThree:false});
 assert.doesNotMatch(raw,/"frames"|"deviceId"|"claimId"|"data"/);
});
test('recovery retains a correction and never resurrects its original coordinate',()=>{
 let s=add(begin(),2);s=correctDart(s,{at:date(3),eventId:s.entries[0].id,actual:'S20',operatorConfirmed:true});s=correctDart(s,{at:date(4),eventId:s.entries[0].id,actual:'T20',operatorConfirmed:true});
 assert.equal(decodeCheckpoint(encodeCheckpoint(s)).session.entries[0].position,null);
});
test('recovery preserves partial visit and three-dart removal phase',()=>{
 let s=add(begin(),2);s=flagRemoval(s,{at:date(3),scene:{kind:'possible-removal'}});s=confirmEmpty(s,{at:date(4),scene:{kind:'empty-board'},operatorConfirmed:true});
 for(let i=5;i<=7;i++)s=add(s,i);
 const r=decodeCheckpoint(encodeCheckpoint(s)).session;assert.equal(r.phase,'await-removal');assert.equal(r.visitNo,2);assert.equal(r.entries.length,4);
});
test('new storage instance recovers and finalized export retains original event IDs',()=>{
 const storage=memory(),a=checkpointStore(storage);assert.equal(a.load(),null);const s=add(begin(),2);a.save(s);
 const b=checkpointStore(storage);const r=b.load().session;const f=finishSession(r,{at:date(3),operatorConfirmed:true});b.save(f);
 assert.deepEqual(exportLabSession(checkpointStore(storage).load().session).darts[0].id,s.entries[0].id);
});
test('quota failure keeps the last confirmed state',()=>{
 const storage=memory(),store=checkpointStore(storage);store.load();const s=add(begin(),2);store.save(s);const original=storage.getItem(CHECKPOINT_KEY);
 storage.setItem=()=>{throw Error('QuotaExceeded');};assert.throws(()=>store.save(add(s,3)),/QuotaExceeded/);assert.equal(storage.getItem(CHECKPOINT_KEY),original);
});
test('stale tab cannot overwrite or clear a newer checkpoint',()=>{
 const storage=memory(),a=checkpointStore(storage),b=checkpointStore(storage);a.load();b.load();a.save(add(begin(),2));const raw=a.raw();
 assert.throws(()=>b.save(begin()),/anderen Tab/);assert.throws(()=>b.clear(),/Andere/);assert.equal(a.raw(),raw);
});
test('malformed storage is not silently discarded and can be explicitly cleared',()=>{
 const storage=memory(),store=checkpointStore(storage);storage.setItem(CHECKPOINT_KEY,'broken');assert.throws(()=>store.load());assert.equal(store.raw(),'broken');store.clear();assert.equal(store.raw(),null);
});
for(const [label,edit] of [
 ['wrong phase',s=>s.phase='finished'],['wrong dart counter',s=>s.dartNo=3],['wrong hit',s=>s.entries[0].hit='T19'],['wrong id',s=>s.entries[0].id='other'],['invalid position',s=>s.entries[0].position={x:180,y:0}],['missing audit event',s=>s.audit.pop()],['injected image',s=>s.entries[0].frames=[]]
])test('rejects '+label,()=>{const r=JSON.parse(encodeCheckpoint(add(begin(),2)));edit(r.session);assert.throws(()=>decodeCheckpoint(JSON.stringify(r)));});
