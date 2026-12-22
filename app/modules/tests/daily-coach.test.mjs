import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../engine/src/engine/index.js';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:date};
function session(id,mode,options,hits,startedAt='2026-12-20T10:00:00Z',endedAt=startedAt,playerId='p'){
 let s=M.createSession(mode,{id,playerId,startedAt,options});for(const hit of hits)s=M.recordDart(s,hit);return M.completeSession(s,endedAt);
}
const segment=(id,target,hit='MISS',when,player='p',n=30)=>session(id,'segment',{target,limit:n},Array(n).fill(hit),when,when,player);
const day=(rows=[])=>M.dailyCoach(rows,opts);
const leg=(id,when=date,hits=['T20','T20','T20','T20','T20','T20','T20','T19','D12'])=>{
 const m=E.createMatch({mode:501,players:[{name:'T'}],seed:1,keepHistory:false});
 for(const hit of hits){const d=M.field(hit);E.throwDart(m,E.dart(d.segment,d.multiplier));}
 return M.adaptEngineMatch(E.toRecord(m),{matchId:id,date:when,playerIds:['p']}).legs[0];
};
const records=(legs=[],training=[])=>M.personalBests({legs,training},opts).records;
const best=(rs,k)=>rs.find(x=>x.metric===k);
test('daily three fixed executable blocks without prior evidence',()=>{const r=day();assert.equal(r.completed,0);assert.deepEqual(r.blocks.map(b=>b.options.target),['T20','D20',undefined]);assert.equal(r.total,3);});
test('daily picks weak prior exact targets, not today or future',()=>{const p='2026-12-19T10:00:00Z';const r=day([segment('a','D16','MISS',p),segment('b','D20','D20',p),segment('c','T19','MISS',p),segment('d','D8','MISS'),segment('e','T18','MISS','2026-12-21T10:00:00Z')]);assert.equal(r.blocks[0].options.target,'T19');assert.equal(r.blocks[1].options.target,'D16');assert.equal(r.completed,0);});
test('daily only prior 30 days and minimum 20 attempts per field',()=>{const r=day([segment('a','D8','MISS','2026-11-19T10:00:00Z'),segment('b','D16','MISS','2026-12-19T10:00:00Z','p',19)]);assert.equal(r.blocks[1].options.target,'D20');});
test('daily completed blocks count once, actual darts and hits',()=>{const a=segment('a','T20','T20'),b=segment('b','D20','MISS'),c=session('c','finish-40',{darts:3,attempts:10},Array(10).fill('D20'));const r=day([a,b,c,segment('d','T20','MISS')]);assert.equal(r.completed,3);assert.equal(r.darts,70);assert.deepEqual(r.blocks.map(x=>x.hits),[30,0,10]);});
test('daily different player, unfinished and wrong config excluded',()=>{const unfinished=M.createSession('segment',{id:'draft',playerId:'p',startedAt:date,options:{target:'D20',limit:30}});assert.equal(day([unfinished,segment('x','D20','D20',date,'other'),segment('y','D20','D20',date,'p',29)]).completed,0);});
test('daily Berlin midnight: crosses day, no completion credit',()=>{const x=session('x','segment',{target:'D20',limit:30},Array(30).fill('D20'),'2026-12-19T22:59:00Z','2026-12-19T23:01:00Z');assert.equal(day([x]).completed,0);});
test('daily duplicate identity rejected and records immutable',()=>{const x=segment('x','D20');assert.throws(()=>day([x,x]));const before=JSON.stringify(x);day([x]);assert.equal(JSON.stringify(x),before);});
test('personal records: exact nine dart leg and 141 finish',()=>{const r=records([leg('a')]);assert.equal(best(r,'leg-average').best.value,167);assert.equal(best(r,'first9').best.value,167);assert.equal(best(r,'shortest-leg').best.value,9);assert.equal(best(r,'highest-visit').best.value,180);assert.equal(best(r,'highest-finish').best.value,141);});
test('personal records: chronology and strict improvement, ties retain first',()=>{const slow=['S20','S20','S20','T20','T20','T20','T20','T20','T20','T20','S1','D10'];const a=leg('a','2026-12-17T10:00:00Z',slow),b=leg('b','2026-12-18T10:00:00Z'),c=leg('c','2026-12-19T10:00:00Z');const r=best(records([c,b,a]),'shortest-leg');assert.equal(r.best.value,9);assert.equal(r.previousBest.value,12);assert.equal(r.improvements,2);assert.equal(r.best.date,b.date);});
test('personal records: ignore other rules, bots, player, future',()=>{const a=leg('a'),b={...leg('b'),mode:301},c={...leg('c'),inRule:'double'},d={...leg('d'),players:[{...a.players[0],isBot:true}]},e={...leg('e'),players:[{...a.players[0],playerId:'other'}]},f=leg('f','2026-12-21T10:00:00Z');assert.equal(records([b,c,d,e,f]).length,0);});
test('personal records: historical unknown count prevents shortest and leg average',()=>{const a=leg('a');a.players[0].visits[0].darts=null;a.players[0].visits[0].dartsThrown=null;const r=records([a]);assert.equal(best(r,'shortest-leg'),undefined);assert.equal(best(r,'leg-average'),undefined);assert.equal(best(r,'highest-finish').best.value,141);});
test('personal records: fixed training configs not mixed',()=>{const a=session('a','high-score',{rounds:10},Array(30).fill('T20')),b=session('b','high-score',{rounds:11},Array(33).fill('T20')),c=segment('c','D20','D20'),d=segment('d','D20','D20',date,'p',60);const r=records([],[a,b,c,d]);assert.equal(best(r,'training-score').best.value,1800);assert.equal(best(r,'training-D20').best.value,30);assert.equal(best(r,'training-D20').samples,1);});
test('personal records: empty, duplicates, immutable',()=>{assert.equal(records().length,0);const a=leg('a');assert.throws(()=>records([a,a]));const before=JSON.stringify(a);records([a]);assert.equal(JSON.stringify(a),before);});
