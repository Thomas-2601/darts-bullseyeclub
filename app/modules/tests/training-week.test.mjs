import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const opts={playerId:'p',asOf:'2026-12-20T12:00:00Z'};
function session(id,when,hit='D20',playerId='p',target='D20',limit=30){
 let s=M.createSession('segment',{id,playerId,startedAt:when,options:{target,limit}});
 for(let i=0;i<limit;i++)s=M.recordDart(s,hit);
 return M.completeSession(s,when);
}
const week=rows=>M.trainingWeek(rows,opts);
const field=(r,id='D20')=>r.protocols.find(p=>p.id===id);
test('empty weeks include seven calendar days, no invented zero performance',()=>{
 const r=week([]);assert.equal(r.current.from,'2026-12-07');assert.equal(r.current.to,'2026-12-13');assert.equal(r.previous.from,'2026-11-30');assert.equal(r.current.days.length,7);assert.equal(field(r).delta,null);assert.equal(field(r).current.value,null);
});
test('Berlin week boundary excludes current week, future and other player',()=>{
 const rows=[session('a','2026-12-06T22:59:00Z'),session('b','2026-12-06T23:00:00Z'),session('c','2026-12-13T23:00:00Z'),session('d','2026-12-10T12:00:00Z','D20','q'),session('e','2026-12-21T00:00:00Z')];
 const r=week(rows);assert.equal(r.current.sessions,1);assert.equal(r.previous.sessions,1);assert.equal(r.current.days[0].darts,30);
});
test('same-day counts and exact protocol ratios; different lengths affect volume only',()=>{
 const rows=[session('a','2026-12-08T12:00:00Z'),session('b','2026-12-08T13:00:00Z','MISS'),session('c','2026-12-01T12:00:00Z','MISS'),session('d','2026-12-08T14:00:00Z','D20','p','D20',60)];
 const r=week(rows);assert.equal(r.current.darts,120);assert.equal(r.current.activeDays,1);assert.equal(field(r).current.denominator,60);assert.equal(field(r).current.value,50);assert.equal(field(r).delta,50);
});
test('unmatched targets not pooled and legitimate zero distinguished from missing',()=>{
 const r=week([session('x','2026-12-10T12:00:00Z','MISS','p','D16')]);assert.equal(field(r,'D16').current.value,0);assert.equal(field(r,'D20').current.value,null);assert.equal(field(r,'D16').delta,null);
});
test('finish uses attempts rather than darts; ignores asserted result',()=>{
 const t='2026-12-09T12:00:00Z';let s=M.createSession('finish-40',{id:'f',playerId:'p',startedAt:t,options:{darts:3,attempts:10}});
 for(let i=0;i<10;i++)s=M.recordDart(s,'D20');
 s=M.completeSession(s,t);const r=field(week([{...s,result:{successes:0}}]),'finish40');assert.equal(r.current.numerator,10);assert.equal(r.current.denominator,10);assert.equal(r.current.value,100);
});
test('high score points per comparable 30 dart session',()=>{
 const t='2026-12-09T12:00:00Z';let s=M.createSession('high-score',{id:'h',playerId:'p',startedAt:t,options:{rounds:10}});for(let i=0;i<30;i++)s=M.recordDart(s,'S20');s=M.completeSession(s,t);assert.equal(field(week([s]),'score').current.value,600);
});
test('duplicates rejected, drafts excluded, input immutable',()=>{
 const s=session('a','2026-12-10T12:00:00Z'),before=JSON.stringify(s);assert.throws(()=>week([s,s]));assert.equal(week([s,{...s,id:'draft',endedAt:null}]).current.sessions,1);assert.equal(JSON.stringify(s),before);
});
test('DST and year boundary use local calendar days',()=>{
 const r=M.trainingWeek([],{playerId:'p',asOf:'2026-03-30T00:00:00Z'});assert.equal(r.current.from,'2026-03-23');assert.equal(r.current.to,'2026-03-29');assert.equal(r.current.days.length,7);
 const y=M.trainingWeek([],{playerId:'p',asOf:'2027-01-04T00:00:00Z'});assert.equal(y.current.from,'2026-12-28');assert.equal(y.current.to,'2027-01-03');
});
