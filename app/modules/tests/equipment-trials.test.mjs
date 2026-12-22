import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date='2026-12-01T10:00:00.000Z',opts={playerId:'p',asOf:'2026-12-12T10:00:00.000Z'};
const setups=['a','b'].map(id=>M.createEquipment({id,playerId:'p',name:id,createdAt:date}));
const trial=(options={})=>M.createEquipmentTrial({id:'trial',playerId:'p',setupA:'a',setupB:'b',startedAt:date,...options},setups);
function session(i,setup,n=30,hitCount=20,over={}){
 const when=new Date(Date.parse(date)+i*86400000).toISOString();
 const darts=Array.from({length:n},(_,j)=>({id:i+'-'+j,visitId:'v'+Math.floor(j/3),dartNo:j%3+1,capturedAt:when,hit:j<hitCount?'T20':'S20',target:'T20',position:{x:0,y:j<hitCount?-103:-120},targetPosition:{x:0,y:-103}}));
 return M.normalizeLabSession({schema:M.LAB_SCHEMA,source:'measurement',boardId:'board',calibrationId:'cal',equipmentId:setup,sessionId:'s'+i,revision:1,coordinates:'board-mm-x-right-y-down',startedAt:when,endedAt:when,darts,...over},{playerId:'p',allowDemo:over.source==='demo'});
}
const sessions=()=>[session(1,'a',30,27),session(2,'b',30,3),session(3,'b',30,3),session(4,'a',30,27)];
function linkAll(h=sessions(),x=trial()){
 let ts=M.addEquipmentTrial([],x);
 for(let i=0;i<4;i++){const c=M.trialCandidates(ts[0],ts,h,opts).find(c=>c.sessionId==='s'+(i+1));assert.ok(c);ts=M.linkEquipmentTrial(ts,x.id,c.key,h,opts);}
 return ts[0];
}
test('ABBA material plan and complete balanced report: actual hit counts and spatial error',()=>{
 const h=sessions(),x=linkAll(h),r=M.equipmentTrialReport(x,h,opts);
 assert.deepEqual(r.blocks.map(b=>b.setupId),['a','b','b','a']);assert.ok(r.complete);assert.equal(r.a.attempts,60);assert.equal(r.b.attempts,60);assert.equal(r.a.hits,54);assert.equal(r.b.hits,6);assert.equal(r.hitDelta,-80);assert.equal(r.indication,'A');assert.ok(r.spatialComparable);assert.ok(r.errorDeltaMm>0);assert.equal(r.a.positions,60);
});
test('BAAB order, equal setup and archived setup validation',()=>{
 const x=trial({first:'B'});assert.deepEqual(M.equipmentTrialReport(x,[],opts).blocks.map(b=>b.setupId),['b','a','a','b']);assert.throws(()=>trial({setupB:'a'}));assert.throws(()=>M.createEquipmentTrial({id:'t',playerId:'p',setupA:'a',setupB:'b',startedAt:date},[{...setups[0],archivedAt:date},setups[1]]));
});
test('different calibration or wrong setup cannot be linked; target-only equal volume',()=>{
 const x=trial(),h=[session(1,'a',29),session(2,'a',30),session(3,'b',30,3,{calibrationId:'other'}),session(4,'b',31),session(5,'a',30)];
 let ts=[x];let c=M.trialCandidates(x,ts,h,opts);assert.deepEqual(c.map(s=>s.sessionId),['s2','s5']);ts=M.linkEquipmentTrial(ts,x.id,c[0].key,h,opts);assert.equal(M.trialCandidates(ts[0],ts,h,opts).length,0);
});
test('no overlap, no pretrial or future sessions, no demo',()=>{
 const x=trial(),h=[session(-1,'a'),session(1,'a',30,20,{source:'demo'}),session(13,'a'),session(2,'a')];assert.deepEqual(M.trialCandidates(x,[x],h,opts).map(s=>s.sessionId),['s2']);
});
test('no cross-trial reuse and no overlapping plans',()=>{
 const x=trial(),h=sessions(),c=M.trialCandidates(x,[x],h,opts)[0],ts=M.linkEquipmentTrial([x],x.id,c.key,h,opts);const y=trial({id:'y'});assert.throws(()=>M.addEquipmentTrial(ts,y));assert.ok(!M.trialCandidates(y,[...ts,y],h,opts).some(s=>s.key===c.key));
});
test('latest revision changes counts transparently and invalidated revision cancels comparison',()=>{
 const h=sessions(),x=linkAll(h),latest=session(1,'a',30,0,{revision:2});let r=M.equipmentTrialReport(x,[...h,latest],opts);assert.ok(r.complete);assert.ok(r.blocks[0].revised);assert.equal(r.a.hits,27);const broken=session(1,'a',29,0,{revision:3});r=M.equipmentTrialReport(x,[...h,latest,broken],opts);assert.equal(r.invalid,true);assert.equal(r.hitDelta,null);
});
test('incomplete test has no differential or winner',()=>{
 const x=trial(),h=sessions(),c=M.trialCandidates(x,[x],h,opts)[0],ts=M.linkEquipmentTrial([x],x.id,c.key,h,opts),r=M.equipmentTrialReport(ts[0],h,opts);assert.equal(r.complete,false);assert.equal(r.hitDelta,null);assert.equal(r.indication,'not-comparable');assert.equal(M.removeLastTrialLink(ts,x.id,opts)[0].links.length,0);
});
test('coordinate omission hides millimeter metrics; geometry conflict suppresses hit comparison',()=>{
 const h=sessions(),x=linkAll(h),incomplete=structuredClone(h[0]);incomplete.revision=2;incomplete.darts[0].position=null;let r=M.equipmentTrialReport(x,[...h,incomplete],opts);assert.ok(r.complete);assert.ok(!r.spatialComparable);assert.equal(r.errorDeltaMm,null);const bad=structuredClone(h[0]);bad.revision=2;bad.darts[0].geometryMatches=false;r=M.equipmentTrialReport(x,[...h,bad],opts);assert.equal(r.hitDelta,null);assert.equal(r.indication,'not-comparable');
});
test('historical cutoff excludes later revision, and after expiry linking earlier sessions is allowed',()=>{
 const h=sessions(),x=linkAll(h),late=session(1,'a',30,0,{revision:2,endedAt:'2026-12-16T10:00:00.000Z'});const r=M.equipmentTrialReport(x,[...h,late],opts);assert.equal(r.a.hits,54);assert.equal(M.trialCandidates(trial(),[trial()],h,{...opts,asOf:'2026-12-20T10:00:00.000Z'}).length,2);
});
test('restore original revisions after later invalidation, no overwrite or reused links',()=>{
 const h=sessions(),x=linkAll(h),latest=session(1,'a',29,0,{revision:2});
 const archived=M.archiveEquipment(setups,'a',{playerId:'p',at:'2026-12-10T10:00:00Z'});
 const r=M.restoreEquipmentTrial([],x,archived,[...h,latest]);assert.equal(r.added,true);assert.deepEqual(r.trials,[x]);
 assert.equal(M.restoreEquipmentTrial(r.trials,x,archived,h).added,false);
 assert.throws(()=>M.restoreEquipmentTrial([],x,archived,h.slice(1)),/ungültige/);
 assert.throws(()=>M.restoreEquipmentTrial(r.trials,{...x,target:'D20'},archived,h),/ID-Konflikt/);
});
