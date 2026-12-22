import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/index.mjs';
const t='2026-12-20T12:00:00Z',opts={playerId:'p',asOf:t};
function session(id,mode,options,hits,playerId='p',date=t){
 let s=M.createSession(mode,{id,playerId,startedAt:date,options});for(const h of hits)s=M.recordDart(s,h);return M.completeSession(s,date);
}
const fixed=(id,hits,darts=3,attempts=1)=>session(id,'finish-40',{darts,attempts},hits);
test('empty training diagnosis not fake zero percentages',()=>{const r=M.checkoutDiagnosis([],opts);assert.equal(r.total.successPct,null);assert.equal(r.plan,null);});
test('bust skips slots but counts only thrown darts, early finish counts one',()=>{const r=M.checkoutDiagnosis([fixed('a',['T20']),fixed('b',['D20'])],opts);assert.equal(r.total.darts,2);assert.equal(r.total.attempts,2);assert.equal(r.total.bustedAttempts,1);assert.equal(r.total.successPct,50);assert.equal(r.total.finishAtDoubleRestPct,50);});
test('replays regular and advanced modes, multi-visit bust resets',()=>{const p=session('a','checkout-random',{min:40,max:40,darts:6,attempts:1},['T20','D20']);const q=fixed('b',['T20','D20'],6);const r=M.checkoutDiagnosis([p,q],{...opts,budget:6});assert.equal(r.total.darts,4);assert.equal(r.total.successes,2);assert.equal(r.total.bustedVisits,2);});
test('recommends exact rest and budget after five attempts, no perfect rest suggestion',()=>{const s=fixed('a',['T20','T20','D20','T20','D20'],3,5);const r=M.checkoutDiagnosis([s],opts);assert.deepEqual(r.plan.options,{min:40,max:40,darts:3,attempts:10});assert.equal(M.checkoutDiagnosis([fixed('b',Array(5).fill('D20'),3,5)],opts).plan,null);});
test('budget, player, time and other mode isolation',()=>{const rows=[fixed('a',['D20']),fixed('b',['D20'],1),session('c','finish-40',{attempts:1},['D20'],'q'),session('d','finish-40',{attempts:1},['D20'],'p','2026-11-01T10:00:00Z'),session('e','segment',{target:'D20',limit:1},['D20'])];assert.equal(M.checkoutDiagnosis(rows,opts).total.attempts,1);assert.equal(M.checkoutDiagnosis(rows,{...opts,budget:1}).total.attempts,1);});
test('direct double rest is not aim inference; setup into double counted',()=>{const r=M.checkoutDiagnosis([session('a','checkout-random',{min:60,max:60,attempts:1,darts:3},['S20','D20'])],opts);assert.equal(r.total.atDoubleRest,1);assert.equal(r.total.finishedAtDoubleRest,1);assert.equal(r.groups[1].successes,1);});
test('duplicate sessions rejected and inputs immutable',()=>{const s=fixed('a',['D20']),before=JSON.stringify(s);assert.throws(()=>M.checkoutDiagnosis([s,s],opts));M.checkoutDiagnosis([s],opts);assert.equal(JSON.stringify(s),before);});
