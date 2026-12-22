import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/src/engine/index.js';
import * as M from '../src/index.mjs';
const opts={playerId:'p',asOf:'2026-12-21T12:00:00Z',days:7,goals:{average:80,checkout:30,trainingDarts:300}};
function leg(id,day,fast=true,aim=true){
 const date='2026-12-'+day+'T10:00:00Z',m=E.createMatch({mode:501,players:[{name:'T'}],seed:1,keepHistory:false});
 const hits=fast?['T20','T20','T20','T20','T20','T20','T20','T19','D12']:[...Array(22).fill('S20'),'T19','D2'];
 for(const h of hits){const d=M.field(h);E.throwDart(m,E.dart(d.segment,d.multiplier),aim?E.dart(d.segment,d.multiplier):null);}
 return M.adaptEngineMatch(E.toRecord(m),{matchId:id,date,playerIds:['p']}).legs[0];
}
function period(days,fast=true,aim=true,count=6){return days.flatMap(day=>Array.from({length:count},(_,i)=>leg(day+'-'+i,day,fast,aim)));}
const earlier=()=>period(['08','09','10'],false);
const later=()=>period(['15','16','17']);
const run=(legs=[],extra={})=>M.formReport({legs},{...opts,...extra});
function training(id,day,target,hit='MISS',playerId='p'){
 const at='2026-12-'+day+'T10:00:00Z';let s=M.createSession('segment',{id,playerId,startedAt:at,options:{target,limit:30}});
 for(let i=0;i<30;i++)s=M.recordDart(s,hit);return M.completeSession(s,at);
}
test('empty record not a weakness, gives fixed reference test',()=>{const r=M.coachNext({},opts);assert.equal(r.kind,'baseline');assert.equal(r.mode,'high-score');assert.equal(r.report.metrics.average.status,'insufficient');});
test('pooled and median daily form agree on increase',()=>{const r=run([...earlier(),...later()]);assert.equal(r.metrics.average.status,'up');assert.equal(r.metrics.first9.status,'up');assert.equal(r.metrics.average.current.days,3);assert.equal(r.metrics.average.current.value,167);assert.equal(r.metrics.average.previous.value,62.625);assert.equal(r.metrics.average.delta,104.375);});
test('decrease as well as unchanged periods',()=>{assert.equal(run([...period(['08','09','10']),...period(['15','16','17'],false)]).metrics.average.status,'down');assert.equal(run([...period(['08','09','10']),...later()]).metrics.average.status,'stable');});
test('one busy day is insufficient despite large dart count',()=>{const r=run([...earlier(),...period(['15'],true,true,24)]);assert.equal(r.metrics.average.current.adequate,false);assert.equal(r.metrics.average.delta,null);});
test('unknown in-rule, other mode, future and other player excluded',()=>{const a=leg('x','15');const r=run([a,{...leg('y','16'),inRule:undefined},{...leg('z','16'),mode:301},leg('f','22'),{...leg('q','17'),players:a.players.map(p=>({...p,playerId:'q'}))}]);assert.equal(r.current.legs,1);});
test('checkout intent coverage required, cannot classify missing intent',()=>{const r=run([...period(['08','09','10'],true,false),...later()]);assert.equal(r.metrics.checkout.previous.adequate,false);assert.equal(r.metrics.checkout.delta,null);});
test('pooled/typical day divergence is not claimed as improvement',()=>{const r=run([...earlier(),...period(['15'],true,true,60),...period(['16','17'],false,true,6)]);assert.equal(r.metrics.average.status,'mixed');});
test('known match goal gap chooses same-category measured manual target',()=>{const legs=period(['15','16','17'],false);const tr=[training('a','18','T19'),training('b','19','T19'),training('c','18','T20','T20'),training('d','19','T20','T20'),training('q','19','D20','MISS','q')];const r=M.coachNext({legs,training:tr},opts);assert.equal(r.focus,'average');assert.equal(r.kind,'practice');assert.equal(r.options.target,'T19');assert.equal(r.targetEvidence.attempts,60);});
test('multiple tests in one day do not establish repeated weakness',()=>{const r=M.coachNext({legs:period(['15','16','17'],false),training:[training('a','18','T19'),training('b','18','T19')]},opts);assert.equal(r.kind,'baseline');assert.equal(r.mode,'high-score');});
test('same-day completed exact drill is deferred',()=>{const r=M.coachNext({legs:period(['15','16','17'],false),training:[training('a','18','T19'),training('b','21','T19')]},opts);assert.equal(r.completedToday,true);assert.equal(r.nextDay,'2026-12-22');});
test('fallback rotates unmeasured protocols before repeating',()=>{let s=M.createSession('high-score',{id:'h',playerId:'p',startedAt:opts.asOf,options:{rounds:10}});for(let i=0;i<30;i++)s=M.recordDart(s,'S20');s=M.completeSession(s,opts.asOf);const r=M.coachNext({training:[s]},opts);assert.equal(r.mode,'segment');assert.equal(r.options.target,'D20');});
test('invalid period or goals rejected',()=>{assert.throws(()=>run([],{days:8}));assert.throws(()=>run([],{goals:{average:0,checkout:20,trainingDarts:10}}));});

test('checkout goal gap yields double practice instead of scoring',()=>{
 const legs=['15','16','17'].flatMap(day=>Array.from({length:6},(_,i)=>{
  const m=E.createMatch({mode:501,players:[{name:'T'}],seed:1,keepHistory:false});
  for(const h of [...Array(22).fill('S20'),'T19','MISS','MISS','MISS','D2']){
   const d=M.field(h),aim=h==='MISS'?M.field('D2'):d;
   E.throwDart(m,E.dart(d.segment,d.multiplier),E.dart(aim.segment,aim.multiplier));
  }
  return M.adaptEngineMatch(E.toRecord(m),{matchId:day+'-slow-'+i,date:'2026-12-'+day+'T10:00:00Z',playerIds:['p']}).legs[0];
 }));
 const r=M.coachNext({legs,training:[training('a','18','D16'),training('b','19','D16')]},{...opts,goals:{average:1,checkout:80,trainingDarts:300}});
 assert.equal(r.focus,'checkout');assert.equal(r.options.target,'D16');assert.equal(r.report.metrics.checkout.current.value,25);
});
