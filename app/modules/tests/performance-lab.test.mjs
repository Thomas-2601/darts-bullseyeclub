import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/performance-lab.mjs';
function raw({revision=1,sessionId='s',equipmentId='setup',source='measurement'}={}){
 const demo=L.labDemo('p');
 return {schema:L.LAB_SCHEMA,source,sessionId,equipmentId,revision,boardId:'b',calibrationId:'c',coordinates:'board-mm-x-right-y-down',startedAt:demo.startedAt,endedAt:demo.endedAt,darts:demo.darts.map(d=>({id:d.eventId,capturedAt:d.date,visitId:d.visitId,dartNo:d.dartNo,hit:d.hit,target:d.target,position:d.position,targetPosition:d.targetPosition}))};
}
const norm=x=>L.normalizeLabSession(x,{playerId:'p'});
test('session has explicit visit membership 36 darts 12 visits',()=>{const r=norm(raw());assert.equal(r.darts.length,36);assert.equal(L.labTargetReport(r,'T20').grouping.visits,12);});
test('demo remains separate and cannot be saved',()=>{assert.throws(()=>L.labHistory([],L.labDemo('p')));assert.throws(()=>norm(raw({source:'demo'})));});
test('revision snapshots are immutable, duplicate idempotent and latest only',()=>{const a=norm(raw()),b=raw({revision:2});b.darts[0].hit='S20';const h=L.labHistory([],a).history;assert.equal(L.labHistory(h,a).added,false);const next=L.labHistory(h,norm(b)).history;assert.equal(h.length,1);assert.equal(next.length,2);assert.equal(L.latestLabSessions(next,'p')[0].revision,2);assert.equal(next[0].darts[0].hit,'T20');});
test('revision gaps, same revision conflicting data, changed equipment cannot save',()=>{const a=norm(raw()),h=L.labHistory([],a).history;assert.throws(()=>L.labHistory(h,norm(raw({revision:3}))));const b=raw();b.darts[0].hit='S20';assert.throws(()=>L.labHistory(h,norm(b)));assert.throws(()=>L.labHistory(h,norm(raw({revision:2,equipmentId:'new'}))));});
test('cross-session duplicate event ID rejected',()=>{const h=L.labHistory([],norm(raw())).history;assert.throws(()=>L.labHistory(h,norm(raw({sessionId:'different'}))));});
test('chronological visit and time validation',()=>{const b=raw();b.darts[0].dartNo=2;assert.throws(()=>norm(b));const c=raw();c.darts[3].capturedAt=c.darts[0].capturedAt;assert.throws(()=>norm(c));const d=raw();d.darts[0].capturedAt='2026-01-01T12:00:00';assert.throws(()=>norm(d));const e=raw();e.darts[3].visitId=e.darts[0].visitId;assert.throws(()=>norm(e));});
test('known geometric conflicts excluded without erasing reported field',()=>{const b=raw();b.darts[0].hit='S20';const r=L.labTargetReport(norm(b),'T20');assert.equal(r.geometryConflicts,1);assert.equal(r.positions,35);assert.equal(r.grouping.visits,11);});
test('three darts with same known point only; not fabricated across incomplete visits',()=>{const b=raw();b.darts[0].targetPosition=null;const r=L.labTargetReport(norm(b),'T20');assert.equal(r.grouping.visits,11);assert.ok(r.grouping.meanDiameterMm>0);});
test('phase comparison requires >=10 per section and identical target positions for distance',()=>{const b=raw();b.darts=b.darts.slice(0,27);assert.equal(L.labTargetReport(norm(b),'T20').phase.firstPct,null);const c=raw();c.darts[0].targetPosition={x:1,y:-103};const p=L.labTargetReport(norm(c),'T20').phase;assert.equal(p.samplePerPhase,12);assert.ok(p.firstPct!=null);assert.equal(p.firstErrorMm,null);});
test('material comparisons isolate calibration and suppress small sample results',()=>{const a=norm(raw()),b=raw({equipmentId:'other',sessionId:'b'});b.darts=b.darts.slice(0,12).map(d=>({...d,id:'b'+d.id}));const c=norm(b);const result=L.equipmentComparison([a,c],'T20');assert.equal(result.length,2);assert.equal(result.find(x=>x.equipmentId==='other').hitPct,null);assert.ok(result.find(x=>x.equipmentId==='setup').hitPct>0);});
test('recommendation uses actual target and 30 darts',()=>{const r=L.labRecommendations(norm(raw()))[0];assert.equal(r.target,'T20');assert.equal(r.options.limit,30);});
test('latest sessions are isolated by player',()=>{assert.equal(L.latestLabSessions([norm(raw())],'q').length,0);});

test('impossible date and forged canonical geometry rejected',()=>{const b=raw();b.startedAt='2026-02-30T12:00:00Z';assert.throws(()=>norm(b));const a=norm(raw());a.darts[0].geometryMatches=false;assert.throws(()=>L.labHistory([],a));});
