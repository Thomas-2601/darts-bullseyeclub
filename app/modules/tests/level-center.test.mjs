import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/src/engine/index.js';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:date};
function leg(id,when=date,aim=true){
 const m=E.createMatch({mode:501,players:[{name:'T'}],seed:1,keepHistory:false});
 for(const hit of ['T20','T20','T20','T20','T20','T20','T20','T19','D12']){
  const d=M.field(hit);E.throwDart(m,E.dart(d.segment,d.multiplier),aim?E.dart(d.segment,d.multiplier):null);
 }
 return M.adaptEngineMatch(E.toRecord(m),{matchId:id,date:when,playerIds:['p']}).legs[0];
}
function sample(id,when='2026-12-20T10:00:00Z',playerId='p'){
 let s=M.createSession('segment',{id,playerId,startedAt:when,options:{target:'D20',limit:2},seed:1});
 s=M.recordDart(M.recordDart(s,'D20'),'MISS');return M.completeSession(s,when);
}
const current=legs=>M.levelCenter({legs},opts);
const goal=(r,k)=>r.goals.find(x=>x.key===k);
test('empty sample remains unknown, no fake goals',()=>{const r=current([]);assert.equal(r.current.average,null);assert.equal(r.current.checkout,null);assert.equal(goal(r,'average').state,'insufficient');assert.equal(goal(r,'trainingDarts').actual,0);});
test('cohort requires explicit straight-in and double-out 501',()=>{const l=leg('a'),b={...leg('b'),inRule:undefined},c={...leg('c'),inRule:'double'},d={...leg('d'),mode:301};const r=current([l,b,c,d]);assert.equal(l.inRule,'straight');assert.equal(r.current.legs,1);assert.equal(r.excludedUnknownInRule,1);assert.equal(r.excludedOtherInRule,1);});
test('small perfect sample is not enough to achieve goal',()=>{const r=current([leg('a')]);assert.equal(r.current.average,167);assert.equal(goal(r,'average').state,'insufficient');assert.equal(goal(r,'checkout').state,'insufficient');});
test('90 actual darts and at least 5 legs achieve average goal',()=>{const r=current(Array.from({length:10},(_,i)=>leg('m'+i)));assert.equal(r.current.darts,90);assert.equal(goal(r,'average').state,'achieved');assert.equal(goal(r,'checkout').state,'insufficient');});
test('checkout sample at 20 attempts achievement and no prior delta',()=>{const r=current(Array.from({length:20},(_,i)=>leg('m'+i)));assert.equal(goal(r,'checkout').actual,100);assert.equal(goal(r,'checkout').state,'achieved');assert.equal(goal(r,'checkout').delta,null);});
test('no target intent is never inferred as a checkout attempt',()=>{const r=current([leg('a',date,false)]);assert.equal(r.current.checkout,null);assert.equal(r.current.checkoutAttempts,0);});
test('compare adjacent, same-length Berlin date windows and ignore future',()=>{const rows=[...Array.from({length:10},(_,i)=>leg('now'+i,'2026-12-20T10:00:00Z')),...Array.from({length:10},(_,i)=>leg('before'+i,'2026-12-13T10:00:00Z')),leg('future','2026-12-20T13:00:00Z')];const r=M.levelCenter({legs:rows},{...opts,days:7});assert.equal(r.current.legs,10);assert.equal(r.previous.legs,10);assert.equal(goal(r,'average').delta,0);assert.equal(r.current.fromDay,'2026-12-14');assert.equal(r.previous.toDay,'2026-12-13');});
test('training is actual completed darts, isolated and independent of X01',()=>{const r=M.levelCenter({training:[sample('a'),sample('b','2026-12-20T10:00:00Z','q')]},{...opts,goals:{average:50,checkout:20,trainingDarts:2}});assert.equal(r.current.trainingDarts,2);assert.equal(goal(r,'trainingDarts').state,'achieved');assert.equal(r.current.average,null);});
test('goals and periods strictly validated',()=>{assert.throws(()=>M.normalizeGoals({average:181,checkout:20,trainingDarts:20}));assert.throws(()=>M.normalizeGoals({average:40,checkout:NaN,trainingDarts:20}));assert.throws(()=>M.levelCenter({}, {...opts,days:8}));});
function capture(when,offset,id,cal='cal',count=10,aim={x:0,y:-103},playerId='p'){
 return M.normalizeCapture({schema:M.CAMERA_SCHEMA,source:'autodarts',boardId:'b',calibrationId:cal,coordinates:'board-mm-x-right-y-down',darts:Array.from({length:count},(_,i)=>({id:id+i,capturedAt:when,hit:'T20',target:'T20',position:{x:offset,y:-103},targetPosition:aim}))},{playerId});
}
test('camera comparisons only same calibrated board + target, actual mm delta',()=>{const r=M.cameraProgress([...capture('2026-12-20T10:00:00Z',1,'a'),...capture('2026-12-13T10:00:00Z',3,'b')],{...opts,days:7});assert.equal(r.length,1);assert.equal(r[0].errorDeltaMm,-2);assert.equal(r[0].hitDelta,0);});
test('camera never combines different calibrations',()=>{const r=M.cameraProgress([...capture(date,1,'a'),...capture('2026-12-13T10:00:00Z',3,'b','new')],{...opts,days:7});assert.equal(r.length,2);assert.ok(r.every(x=>x.hitDelta===null&&x.errorDeltaMm===null));});
test('camera distances not compared when aiming at different points in same field',()=>{const r=M.cameraProgress([...capture(date,1,'a'),...capture('2026-12-13T10:00:00Z',3,'b','cal',10,{x:1,y:-103})],{...opts,days:7});assert.equal(r[0].hitDelta,0);assert.equal(r[0].errorDeltaMm,null);});
test('camera insufficient sample, another player and demo ignored',()=>{const r=M.cameraProgress([...capture(date,1,'a','cal',9),...capture('2026-12-13T10:00:00Z',3,'b'),...capture(date,1,'q','cal',10,{x:0,y:-103},'q'),...M.demoCapture('p')],{...opts,days:7});assert.equal(r.length,1);assert.equal(r[0].current.count,9);assert.equal(r[0].hitDelta,null);});
test('career portfolio shows no invented rank before play; preserves input',()=>{const s=M.createSeason({careerId:'c',playerId:'p',playerName:'T',seed:42});const before=JSON.stringify(s),r=M.careerCenter([s],opts);assert.equal(r.seasons[0].rank,null);assert.equal(r.seasons[0].remaining,7);assert.equal(r.seasons[0].maximumPoints,14);assert.equal(r.totals.completedSeasons,0);assert.equal(JSON.stringify(s),before);});
test('career portfolio excludes other players and rejects duplicate competition',()=>{const s=M.createSeason({careerId:'c',playerId:'p',playerName:'T',seed:42});assert.equal(M.careerCenter([s],{...opts,playerId:'q'}).seasons.length,0);assert.throws(()=>M.careerCenter([s,s],opts));});
