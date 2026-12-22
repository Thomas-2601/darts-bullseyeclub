import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateSnapshots,beginReview,acceptVisit,acceptEmpty,finishReview} from '../src/autodarts-review.mjs';
const date=n=>new Date(Date.UTC(2026,0,1,0,0,n)).toISOString();
const mapping='data.throws|segment',snap=(seq,fields,epoch='stream')=>({mapping,seq,epoch,at:date(seq),fields});
const begin=()=>beginReview({snapshot:snap(1,[]),boardId:'board',equipmentId:'setup',sessionId:'session',target:'T20',at:date(1)});
const visit=(s=begin(),seq=2,fields=['T20','S20','D20'])=>acceptVisit(s,{snapshot:snap(seq,['T20','S20','D20']),fields,at:date(seq)});
test('only known snapshot paths and canonical dart fields, no arbitrary names or coordinates',()=>{
 const raw=JSON.stringify({data:{throws:[{segment:'t20',x:123,token:'secret'},{segment:'DB'}]},secret:'password'});
 assert.deepEqual(candidateSnapshots(raw),[{mapping,fields:['T20','DB']}]);
 assert.deepEqual(candidateSnapshots('{"unrelated":["T20"]}'),[]);
 assert.deepEqual(candidateSnapshots('{"throws":["180"]}'),[]);
 assert.deepEqual(candidateSnapshots('{"throws":["T20","S20","D20","S1"]}'),[]);
 assert.deepEqual(candidateSnapshots('{"throws":["T20","T21"]}'),[]);
 assert.deepEqual(candidateSnapshots('{"throws":["T20",null]}'),[]);
 assert.deepEqual(candidateSnapshots('x'.repeat(65537)),[]);
});
test('empty baseline is explicit and no dart is invented',()=>{
 const s=begin();assert.equal(s.visits.length,0);
 assert.throws(()=>beginReview({snapshot:snap(1,['S20']),boardId:'b',equipmentId:'e',sessionId:'s',at:date(1)}));
 assert.throws(()=>beginReview({snapshot:snap(1,[]),boardId:'b',equipmentId:'e',sessionId:'s',at:date(32)}));
 assert.throws(()=>acceptVisit(s,{snapshot:snap(2,[]),fields:['MISS'],at:date(2)}));
 assert.throws(()=>finishReview(s,date(2)));
});
test('manual corrections and actual misses preserved without coordinates',()=>{
 const s=acceptVisit(begin(),{snapshot:snap(2,['T20','S20']),fields:['T20','MISS','S20'],at:date(2)});
 const v=finishReview(s,date(3));
 assert.deepEqual(v.darts.map(d=>d.hit),['T20','MISS','S20']);
 assert(v.darts.every(d=>d.position===null&&d.targetPosition===null&&d.target==='T20'));

});
test('duplicates, correction after commit, nonempty removal, new stream and stale snapshots rejected',()=>{
 const s=visit();
 assert.throws(()=>visit(s,3));
 assert.throws(()=>acceptEmpty(s,{snapshot:snap(3,['T20']),at:date(3)}));
 assert.throws(()=>acceptEmpty(s,{snapshot:snap(2,[]),at:date(3)}));
 assert.throws(()=>acceptEmpty(s,{snapshot:snap(3,[],'other'),at:date(3)}));
 assert.throws(()=>acceptEmpty(s,{snapshot:snap(3,[]),at:date(34)}));
 const next=acceptEmpty(s,{snapshot:snap(3,[]),at:date(3)});
 assert.throws(()=>visit(next,2));
 const last=visit(next,4);
 assert.equal(finishReview(last,date(5)).darts.length,6);
});
test('no dropping recognized darts or skipping unrecognized field types',()=>{
 assert.throws(()=>acceptVisit(begin(),{snapshot:snap(2,['T20','S20']),fields:['S20'],at:date(2)}));
 assert.throws(()=>acceptVisit(begin(),{snapshot:snap(2,['T20']),fields:['T21'],at:date(2)}));
});
