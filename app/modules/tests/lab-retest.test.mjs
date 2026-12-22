import test from 'node:test';
import assert from 'node:assert/strict';
import {labRetest} from '../src/lab-retest.mjs';
import {normalizeLabSession,LAB_SCHEMA} from '../src/performance-lab.mjs';
const date=(day,t='12:00:00')=>'2026-12-'+String(day).padStart(2,'0')+'T'+t+'Z';
function make(id='a',day=10,n=30,miss=10,extra={}){
 const startedAt=date(day),endedAt=date(day,'12:05:00');
 const darts=Array.from({length:n},(_,i)=>({id:id+'-d'+i,visitId:'v'+Math.floor(i/3),dartNo:i%3+1,capturedAt:startedAt,hit:i<miss?'S20':'T20',target:'T20',position:{x:0,y:i<miss?-120:-103},targetPosition:{x:0,y:-103}}));
 return normalizeLabSession({schema:LAB_SCHEMA,source:'measurement',sessionId:id,revision:1,boardId:'b',calibrationId:'c',equipmentId:'e',coordinates:'board-mm-x-right-y-down',startedAt,endedAt,darts,...extra},{playerId:'p'});
}
const run=(h,reference=h[0],extra={})=>labRetest(h,{reference,target:'T20',asOf:date(20),...extra});
test('retest standard protocol and no fabricated result',()=>{const r=run([make()]);assert.equal(r.status,'waiting');assert.equal(r.plan.attempts,30);assert.equal(r.baseline.hits,20);assert.equal(r.retest,null);assert.ok(r.baseline.interval);});
test('retest earliest eligible later session and observed deltas',()=>{const a=make(),b=make('b',11,30,0),c=make('c',12,30,5),r=run([a,c,b]);assert.equal(r.status,'compared');assert.equal(r.retest.sessionId,'b');assert.ok(Math.abs(r.comparison.hitDelta-100/3)<1e-10);assert.equal(r.comparison.r90Delta,-17);assert.equal(r.comparison.ringDelta,-10);});
test('retest refuses mixed, incomplete, or nonstandard baseline',()=>{for(const n of [29,31,36])assert.equal(run([make('a',10,n)]).status,'baseline-required');const a=make();a.darts[0].target=null;assert.equal(run([a]).status,'baseline-required');});
test('retest 60 and 90 fixed-volume protocol',()=>{for(const n of [60,90]){const a=make('a',10,n),b=make('b',11,n,0);assert.equal(run([a,b]).retest.attempts,n);}});
test('retest skips wrong volume and mixed targets, picks first matching',()=>{const a=make(),b=make('b',11,60),c=make('c',12),d=make('d',13);c.darts[0].target='D20';const r=run([a,b,c,d]);assert.equal(r.retest.sessionId,'d');assert.equal(r.skipped,2);});
test('retest no same UTC day or future results',()=>{const a=make(),b=make('b',10),c=make('c',21);b.startedAt=date(10,'13:00:00');b.endedAt=date(10,'13:05:00');assert.equal(run([a,b,c]).status,'waiting');});
test('retest isolates board, calibration, source, equipment and player',()=>{const a=make(),other=['boardId','calibrationId','equipmentId'].map((k,i)=>make('b'+i,11+i,30,0,{[k]:'other'}));other.push({...make('c',14),playerId:'other'},{...make('d',15),source:'demo'});assert.equal(run([a,...other]).status,'waiting');});
test('retest latest revision used, even if reference stale',()=>{const a=make(),b=make('b',11),c={...b,revision:2,darts:b.darts.slice(0,27)};assert.equal(run([a,b,c]).status,'waiting');const a2={...a,revision:2,darts:a.darts.slice(0,27)};assert.equal(run([a,a2,b],a).status,'baseline-required');});
test('retest blocks overlapping sessions',()=>{assert.equal(run([make(),make('b')]).status,'blocked');});
test('retest blocks duplicate event identity',()=>{const a=make(),b=make('b',11);b.darts[0].id=a.darts[0].id;assert.equal(run([a,b]).status,'blocked');});
test('retest field statistics available without geometry but no distance',()=>{const a=make(),b=make('b',11);b.darts[0].geometryMatches=false;const r=run([a,b]);assert.equal(r.status,'compared');assert.equal(r.comparison.hitDelta,0);assert.equal(r.comparison.r90Delta,null);});
test('retest different aim point disables cross-session distance',()=>{const a=make(),b=make('b',11);for(const d of b.darts)d.targetPosition={x:1,y:-103};assert.equal(run([a,b]).comparison.spatialComparable,false);});
test('retest demo opt-in no production contamination',()=>{const a={...make(),source:'demo'};assert.equal(run([a]).status,'baseline-required');assert.equal(run([a],a,{allowDemo:true}).status,'waiting');});
test('retest invalid request rejected, input remains untouched',()=>{const a=make(),b=make('b',11),before=JSON.stringify([a,b]);run([a,b]);assert.equal(JSON.stringify([a,b]),before);assert.throws(()=>run([a],a,{target:'MISS'}));assert.throws(()=>run([a],a,{asOf:'bad'}));});
