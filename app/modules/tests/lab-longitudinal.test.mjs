import test from 'node:test';
import assert from 'node:assert/strict';
import {labLongitudinal} from '../src/lab-longitudinal.mjs';
import {normalizeLabSession,LAB_SCHEMA} from '../src/performance-lab.mjs';
const date=d=>d+'T12:00:00Z';
function make(id,day,{miss=()=>false,n=30,extra={},coords=true,anchor=0}={}){
 const startedAt=date(day),endedAt=day+'T12:05:00Z';
 const darts=Array.from({length:n},(_,i)=>({id:id+'-'+i,visitId:'v'+Math.floor(i/3),dartNo:i%3+1,capturedAt:startedAt,hit:miss(i)?'S20':'T20',target:'T20',position:coords?{x:0,y:miss(i)?-120:-103}:null,targetPosition:coords?{x:anchor,y:-103}:null}));
 return normalizeLabSession({schema:LAB_SCHEMA,source:'measurement',sessionId:id,revision:1,boardId:'b',calibrationId:'c',equipmentId:'e',coordinates:'board-mm-x-right-y-down',startedAt,endedAt,darts,...extra},{playerId:'p'});
}
const s=(id,day,opts)=>make(id,'2026-'+day,opts);
const full=()=>[s('a','11-27',{miss:()=>true}),s('b','12-01',{miss:()=>true}),s('c','12-10'),s('d','12-19')];
const run=(h,extra={})=>labLongitudinal(h,{reference:h[0],target:'T20',asOf:'2026-12-21T23:00:00+01:00',weeks:4,...extra});
test('equal halves weighted by actual darts, complete spatial improvement',()=>{const h=full(),before=JSON.stringify(h),r=run(h);assert.equal(r.from,'2026-11-24');assert.equal(r.summary.attempts,120);assert.equal(r.comparison.hitDelta,100);assert.equal(r.comparison.r90DeltaMm,-17);assert.equal(r.comparison.rmsDeltaMm,0);assert.equal(r.buckets.reduce((n,x)=>n+x.attempts,0),120);assert.equal(JSON.stringify(h),before);});
test('weeks with no data are null, comparison withheld',()=>{const r=run([s('a','12-19')],{weeks:8});assert.equal(r.buckets[0].hitPct,null);assert.equal(r.comparison.hitDelta,null);assert.equal(r.summary.spatial.r90,0);});
test('paired order and conditional transitions use full same-target visits only',()=>{const h=[s('a','12-10',{miss:i=>i%3===0}),s('b','12-19',{miss:i=>i%3===0})],r=run(h);assert.equal(r.order.visits,20);assert.deepEqual(r.order.rows.map(x=>x.hitPct),[0,100,100]);assert.deepEqual(r.order.rows.map(x=>x.spatial.r90),[17,0,0]);assert.equal(r.order.groupingMeanMm,17);assert.equal(r.order.transitions.find(x=>x.from===1&&!x.previousHit).hitPct,100);assert.equal(r.order.transitions.find(x=>x.from===1&&x.previousHit).hitPct,null);assert.equal(r.order.advice.options.limit,90);});
test('partial, mixed and conflicting visits are excluded from paired report',()=>{const a=s('a','12-10',{n:31});a.darts[0].target='D20';a.darts[3].geometryMatches=false;const r=run([a]);assert.deepEqual(r.order.excluded,{incomplete:1,mixed:1,conflict:1});assert.equal(r.order.visits,8);assert.equal(r.order.advice,null);});
test('field-only records do not produce spatial results',()=>{const r=run([s('a','12-10',{coords:false}),s('b','12-19',{coords:false})]);assert.equal(r.summary.hitPct,100);assert.equal(r.summary.spatial.r90,null);assert.equal(r.points.length,0);assert.equal(r.order.spatialComparable,false);});
test('different anchor prevents mm comparison but not hit comparison',()=>{const h=full();for(const d of h[3].darts)d.targetPosition.x=1;const r=run(h);assert.equal(r.comparison.hitDelta,100);assert.equal(r.comparison.r90DeltaMm,null);});
test('setup comparison isolates equipment and uses same time window',()=>{const h=full();h.push(s('e','12-11',{extra:{equipmentId:'other'}}),s('f','12-12',{extra:{equipmentId:'other'}}));const r=run(h);assert.equal(r.summary.attempts,120);assert.equal(r.setups.find(x=>x.equipmentId==='other').hitDelta,50);});
test('excludes different player, board, calibration, future and old days',()=>{const h=full();h.push({...s('e','12-11'),playerId:'other'},s('f','12-12',{extra:{boardId:'other'}}),s('g','12-13',{extra:{calibrationId:'other'}}),s('h','12-22'),s('i','11-23'));assert.equal(run(h).summary.attempts,120);});
test('latest revisions only; duplicated event IDs block',()=>{const h=full(),a={...h[0],revision:2,darts:h[0].darts.slice(0,27)};assert.equal(run([...h,a]).summary.attempts,117);h[1].darts[0].id=h[0].darts[0].id;assert.equal(run(h).blocked,true);});
test('overlapping sessions block comparison',()=>{assert.equal(run([s('a','12-10'),s('b','12-10')]).blocked,true);});
test('conflicts recorded, high conflict coverage suppresses trends',()=>{const h=full();for(let i=0;i<20;i++)h[0].darts[i].geometryMatches=false;const r=run(h);assert.equal(r.summary.conflicts,20);assert.equal(r.comparison.hitDelta,null);assert.equal(r.summary.spatial.r90,null);});
test('demo requires explicit opt-in',()=>{const h=[{...s('a','12-10'),source:'demo'}];assert.equal(run(h).summary.attempts,0);assert.equal(run(h,{allowDemo:true}).summary.attempts,30);});
test('invalid request rejected',()=>{const h=full();for(const x of [{weeks:6},{target:'MISS'},{asOf:'bad'}])assert.throws(()=>run(h,x));});
