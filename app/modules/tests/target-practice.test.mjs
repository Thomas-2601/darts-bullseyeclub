import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const date='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:date};
function s(id,target,hits,mode='segment',playerId='p',at=date){
 let a=M.createSession(mode,{id,playerId,startedAt:at,options:{target,limit:hits.length}});
 for(const hit of hits)a=M.recordDart(a,hit);return M.completeSession(a,at);
}
const row=(r,t)=>r.fields.find(x=>x.target===t);
test('D20 wrong ring, physical adjacent segments 5 and 1, other and miss partition',()=>{
 const r=M.targetPractice([s('a','D20',['D20','S20','T20','D5','T1','D19','MISS'])],opts),d=row(r,'D20');
 assert.deepEqual([d.hits,d.wrongRing,d.neighbor,d.other,d.miss],[1,2,2,1,1]);assert.equal(d.attempts,7);assert.equal(d.dominant,null);
});
test('bull outer vs inner wrong ring, no fictional segment neighbors',()=>{
 const r=M.targetPractice([s('a','DB',['SB','D20','MISS','DB'],'bull-practice')],opts),d=row(r,'DB');assert.deepEqual([d.hits,d.wrongRing,d.neighbor,d.other,d.miss],[1,1,0,1,1]);
});
test('explicit target marathon included, numeric segment excluded, other player/future excluded',()=>{
 const a=s('a','D16',Array(30).fill('D16'),'d16-marathon'),b=s('b',16,['D16','S16']),c=s('c','D16',['MISS'],'segment','q'),d=s('d','D16',['D16'],'segment','p','2026-12-21T12:00:00Z');
 const r=M.targetPractice([a,b,c,d],opts);assert.equal(row(r,'D16').attempts,30);assert.equal(r.eligible,1);assert.equal(r.plan.reason,'baseline');
});
test('weak target with adequate sample selected, dominant unique error only',()=>{
 const r=M.targetPractice([s('a','D20',Array(30).fill('S20')),s('b','D16',Array(30).fill('D8'))],opts);assert.equal(r.plan.target,'D16');assert.equal(row(r,'D20').dominant,'wrongRing');assert.equal(row(r,'D16').dominant,'neighbor');
});
test('unknown data not a zero quote, group excludes other ring',()=>{
 const r=M.targetPractice([s('a','T20',['T20'])],opts);assert.equal(r.tested,0);assert.equal(row(r,'D20').hitPct,null);assert.equal(M.targetPractice([],{...opts,group:'all'}).fields.length,62);
});
test('duplicate rejected and immutable records',()=>{
 const a=s('a','D20',['D20']),before=JSON.stringify(a);M.targetPractice([a],opts);assert.equal(JSON.stringify(a),before);assert.throws(()=>M.targetPractice([a,a],opts));
});
