import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date=d=>'2026-12-'+String(d).padStart(2,'0')+'T12:00:00Z';
const opts={playerId:'p',asOf:date(20),days:30};
const obs=(target,hits,sessions=2)=>({target,hits,attempts:Object.values(hits).reduce((a,b)=>a+b,0),sessions});
const model=(...rows)=>({rows,blocked:false});
function train(target,hit,id,n,playerId='p'){
 let s=M.createSession('segment',{id,playerId,seed:1,startedAt:date(n),options:{target,limit:30}});
 for(let i=0;i<30;i++)s=M.recordDart(s,hit);
 return M.completeSession(s,date(n));
}
test('empirical direct double, includes missed darts and busts, no invented probabilities',()=>{
 const r=M.personalCheckout(40,1,'double',model(obs('D20',{D20:30,S20:20,MISS:5,T20:5})));
 assert.equal(r.best.aim,'D20');assert.equal(r.best.success,0.5);assert.equal(r.best.unresolved,0);assert.equal(r.best.branches.find(b=>b.hit==='T20').status,'bust');assert.equal(r.best.branches.find(b=>b.hit==='S20').status,'no-finish');
});
test('second dart adapts if S20 instead of D20',()=>{
 const r=M.personalCheckout(40,2,'double',model(obs('D20',{D20:30,S20:30}),obs('D10',{D10:60})));
 const b=r.measured.find(x=>x.aim==='D20');assert.equal(b.success,1);assert.equal(b.branches.find(x=>x.hit==='S20').nextAim,'D10');
});
test('unknown next aim remains unresolved, never invented as measured failure or guaranteed finish',()=>{
 const r=M.personalCheckout(40,2,'double',model(obs('D20',{D20:30,S20:30})));
 assert.equal(r.measured[0].success,.5);assert.equal(r.measured[0].unresolved,.5);assert.equal(r.best,null);assert.ok(r.missing.length>0);
});
test('profile samples need 60 darts and two sessions',()=>{
 for(const a of [obs('D20',{D20:59}),obs('D20',{D20:90},1)]){const r=M.personalCheckout(40,1,'double',model(a));assert.equal(r.best,null);assert.equal(r.measured.length,0);}
});
test('straight-out 1, master 180, double bogey, validated darts',()=>{
 assert.equal(M.personalCheckout(1,1,'straight',model(obs('S1',{S1:60}))).best.aim,'S1');
 assert.equal(M.personalCheckout(180,3,'master',model(obs('T20',{T20:60}))).best.success,1);
 assert.equal(M.personalCheckout(169,3,'double',model(obs('T20',{T20:60}))).possible,false);
 assert.throws(()=>M.personalCheckout(40,0,'double',model()));
});
test('profile validation rejects inconsistent field counts/duplicate rows',()=>{
 assert.throws(()=>M.personalCheckout(40,1,'double',model({...obs('D20',{D20:60}),attempts:61})));
 assert.throws(()=>M.personalCheckout(40,1,'double',model(obs('D20',{D20:60}),obs('D20',{D20:60}))));
});
test('manual training profile only exact explicit targets, own completed records, no mixing',()=>{
 const a=train('D20','S20','a',1),b=train('D20','D20','b',2),c=train('D20','D20','c',3,'friend'),d=train(20,'D20','d',4);
 const p=M.checkoutTrainingProfile([a,b,c,d],opts);assert.equal(p.rows.length,1);assert.equal(p.eligible,1);assert.deepEqual(p.rows[0].hits,{S20:30,D20:30});
});
function lab(id,d,hit,{source='measurement',equipmentId='setup',rev=1,geo=false,playerId='p',target='D20'}={}){
 const when=date(d),darts=Array.from({length:30},(_,i)=>({id:id+'-'+i,visitId:'v'+Math.floor(i/3),dartNo:i%3+1,capturedAt:when,hit,target,position:geo?{x:0,y:-103}:null,targetPosition:null}));
 return M.normalizeLabSession({schema:M.LAB_SCHEMA,source,boardId:'b',calibrationId:'c',equipmentId,sessionId:id,revision:rev,startedAt:when,endedAt:when,coordinates:'board-mm-x-right-y-down',darts},{playerId,allowDemo:true});
}
test('camera cohort latest revision only, excludes demos/other players/setups and disagreements',()=>{
 const a=lab('a',1,'S20'),a2=lab('a',1,'D20',{rev:2}),b=lab('b',2,'D20'),c=lab('c',3,'D20',{geo:true}),d=lab('d',4,'D20',{equipmentId:'other'}),e=lab('e',5,'D20',{source:'demo'}),f=lab('f',6,'D20',{playerId:'friend'});
 const p=M.checkoutCameraProfile([a,a2,b,c,d,e,f],{...opts,reference:b});assert.equal(p.attempts,60);assert.equal(p.excluded,30);assert.equal(p.eligible,1);assert.deepEqual(p.rows[0].hits,{D20:60});
 const latest=M.checkoutCameraProfile([a,a2,b,c,d,e,f],opts);assert.equal(latest.cohort.equipmentId,'other');assert.equal(latest.eligible,0);
});
test('camera duplicate or overlapping records block model',()=>{
 const a=lab('a',1,'D20'),b=lab('b',2,'D20');b.darts[0].id=a.darts[0].id;
 assert.equal(M.checkoutCameraProfile([a,b],opts).blocked,true);
});
test('no geometry guesses or targets inferred from hits',()=>{
 const a=lab('a',1,'D20',{target:null}),p=M.checkoutCameraProfile([a],opts);assert.equal(p.unknown,30);assert.equal(p.eligible,0);
});
