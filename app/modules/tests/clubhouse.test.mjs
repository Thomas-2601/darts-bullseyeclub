import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/clubhouse.mjs';
import * as M from '../src/index.mjs';
import * as E from '../../engine/src/engine/index.js';
const asOf='2026-12-20T12:00:00Z',people=[{id:'p',name:'P'},{id:'q',name:'Q'},{id:'r',name:'R'}];
function leg(id){
 const m=E.createMatch({mode:501,players:[{name:'P'},{name:'Q'}],seed:1,keepHistory:false});
 for(const h of ['T20','T20','T20','S20','S20','S20','T20','T20','T20','S20','S20','S20','T20','T19','D12']){
  const d=M.field(h);E.throwDart(m,E.dart(d.segment,d.multiplier),E.dart(d.segment,d.multiplier));
 }
 return M.adaptEngineMatch(E.toRecord(m),{matchId:id,date:asOf,playerIds:['p','q']}).legs[0];
}
test('friend ranking excludes small sample without hiding average',()=>{const r=C.friendLeaderboard([leg('a')],people,{asOf});assert.equal(r.rows.find(x=>x.id==='p').rank,null);assert.equal(r.rows.find(x=>x.id==='p').average,167);assert.equal(r.rows.find(x=>x.id==='r').average,null);});
test('friend ranking counts eligible direct matches and excludes bots and other rules',()=>{const a=Array.from({length:15},(_,i)=>leg('m'+i));const b=leg('bot');b.players[1].isBot=true;const c=leg('other');c.inRule='double';const r=C.friendLeaderboard([...a,b,c],people,{asOf});assert.equal(r.rows[0].id,'p');assert.equal(r.rows[0].rank,1);assert.equal(r.rows[0].legs,15);assert.equal(r.rows[1].rank,2);assert.equal(r.rows[1].legs,15);});
test('records use actual shortest won leg, high finish, 180s',()=>{const r=C.personalRecords([leg('a')],{asOf,playerId:'p'});assert.equal(r.shortestWonLeg,9);assert.equal(r.highestFinish,141);assert.equal(r.n180,2);});
const examOpts={examId:'e',playerId:'p',seed:42,startedAt:asOf};
test('deterministic 10 unique questions in all difficulty bands',()=>{for(const level of ['beginner','intermediate','advanced']){const a=C.createCheckoutExam({...examOpts,level}),b=C.createCheckoutExam({...examOpts,level});assert.deepEqual(a,b);assert.equal(new Set(a.questionIds).size,10);}});
test('valid alternate checkout routes accepted, pass at 8 of 10 only after completion',()=>{let a=C.createCheckoutExam(examOpts);for(let i=0;i<10;i++){const r=C.checkoutExamState(a);assert.equal(r.passed,false);const q=r.question;const route=i<8?E.routeLabel(E.bestRoute(q.rest,'double',3)).split(' → '):['MISS'];a=C.answerCheckoutExam(a,route);}const r=C.checkoutExamState(a);assert.equal(r.correct,8);assert.equal(r.passed,true);assert.throws(()=>C.answerCheckoutExam(a,['D20']));});
test('exam rejects changed questions and invalid answer length',()=>{const a=C.createCheckoutExam(examOpts);assert.throws(()=>C.checkoutExamState({...a,questionIds:a.questionIds.slice(1)}));assert.throws(()=>C.answerCheckoutExam(a,[]));});
