import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:date};
function segment(id,day,hits=15,target='D20',limit=30,playerId='p'){
 const at=day.length===10?day+'T12:00:00Z':day;
 let s=M.createSession('segment',{id,playerId,startedAt:at,options:{target,limit}});
 for(let i=0;i<limit;i++)s=M.recordDart(s,i<hits?target:'MISS');
 return M.completeSession(s,at);
}
const report=rows=>M.trainingLongitudinal(rows,opts),p=(r,id='D20')=>r.protocols.find(p=>p.id===id);
test('empty year, no invented levels or deltas, baseline queue',()=>{
 const r=report([]);assert.equal(r.volume.length,12);assert.equal(r.volume[0].month,'2026-01');assert.equal(r.volume.at(-1).partial,true);assert.equal(r.next.id,'score');assert.equal(p(r).delta,null);assert.equal(p(r).status,'baseline');
});
test('six distinct days compare three against three, latest duplicate-day result not best',()=>{
 const rows=Array.from({length:6},(_,i)=>segment('d'+i,'2026-12-0'+(i+1),i<3?9:18));
 rows.push(segment('later','2026-12-06T15:00:00Z',0));
 const r=p(report(rows));assert.equal(r.totalTests,7);assert.equal(r.testDays,6);assert.equal(r.prior.value,30);assert.equal(r.recent.value,40);assert.equal(r.delta,10);assert.equal(r.latest.value,0);
});
test('five days never produce delta despite many same-day tests',()=>{
 const rows=Array.from({length:10},(_,i)=>segment('d'+i,'2026-12-0'+(i%5+1),i));assert.equal(p(report(rows)).comparable,false);
});
test('volume includes varied config, not comparison, excludes other player/future/draft',()=>{
 const a=segment('a','2026-12-05'),b=segment('b','2026-12-05',18,'D20',60),c=segment('c','2026-12-05',15,'D20',30,'q'),d=segment('d','2026-12-21'),e={...a,id:'draft',endedAt:null};
 const r=report([a,b,c,d,e]);assert.equal(r.totalDarts,90);assert.equal(r.activeDays,1);assert.equal(p(r).totalTests,1);
});
test('local month boundaries respect Berlin and new year',()=>{
 const r=M.trainingLongitudinal([segment('a','2026-11-30T23:01:00Z')],{...opts,months:6});assert.equal(r.volume[0].month,'2026-07');assert.equal(r.volume.at(-1).darts,30);
 const y=M.trainingLongitudinal([],{playerId:'p',asOf:'2027-01-03T00:00:00Z',months:6});assert.equal(y.volume[0].month,'2026-08');assert.equal(y.volume.at(-1).month,'2027-01');
});
test('retest due at 14 calendar days, old baseline remains outside selected volume',()=>{
 const r=report([segment('a','2025-12-10'),segment('b','2026-12-07',15,'D16')]);assert.equal(p(r).status,'due');assert.equal(p(r,'D16').status,'current');assert.equal(r.totalDarts,30);
 assert.equal(p(report([segment('c','2026-12-06')])).status,'due');
});
test('checkout uses completed attempts not darts and high score fixed points',()=>{
 let a=M.createSession('finish-40',{id:'a',playerId:'p',startedAt:date,options:{darts:3,attempts:10}});for(let i=0;i<10;i++)a=M.recordDart(a,i<6?'D20':'T20');a=M.completeSession(a,date);
 let b=M.createSession('high-score',{id:'b',playerId:'p',startedAt:date,options:{rounds:10}});for(let i=0;i<30;i++)b=M.recordDart(b,'T20');b=M.completeSession(b,date);
 const r=report([a,b]);assert.equal(p(r,'finish40').latest.value,60);assert.equal(p(r,'score').latest.value,1800);
});
test('queue prioritises missing tests then oldest; all current no recommendation',()=>{
 const rs=M.WEEK_PROTOCOLS.map(q=>{
 let s=M.createSession(q.mode,{id:q.id,playerId:'p',startedAt:date,options:q.options});
 for(let i=0;i<(q.id==='finish40'?10:30);i++)s=M.recordDart(s,q.id==='finish40'?'D20':q.options.target??'T20');return M.completeSession(s,date);
 });assert.equal(report(rs).next,null);assert.equal(report(rs.slice(1)).next.id,'score');
});
test('immutable records, duplicate rejected and invalid options rejected',()=>{
 const a=segment('a','2026-12-20'),before=JSON.stringify(a);report([a]);assert.equal(JSON.stringify(a),before);assert.throws(()=>report([a,a]));assert.throws(()=>M.trainingLongitudinal([],{...opts,months:2}));
});
