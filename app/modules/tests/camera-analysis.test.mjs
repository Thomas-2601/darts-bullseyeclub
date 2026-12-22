import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_SCHEMA,normalizeCapture,mergeCapture,cameraReport,captureGroups,fieldAtPoint,demoCapture} from '../src/index.mjs';
const date='2026-12-20T08:00:00Z',pid='thomas';
const dart=(id,hit='T20',position={x:0,y:-103},target='T20',targetPosition={x:0,y:-103})=>({id,hit,position,target,targetPosition,capturedAt:date});
const batch=(darts,overrides={})=>({schema:CAMERA_SCHEMA,source:'autodarts',boardId:'board-1',calibrationId:'cal-1',coordinates:'board-mm-x-right-y-down',darts,...overrides});
const norm=(darts,overrides)=>normalizeCapture(batch(darts,overrides),{playerId:pid});
test('coordinate orientation maps T20, T6, T3, T11 and bull correctly',()=>{
 assert.deepEqual([[0,-103],[103,0],[0,103],[-103,0],[0,0],[0,10],[0,-171]].map(([x,y])=>fieldAtPoint({x,y})),['T20','T6','T3','T11','DB','SB','MISS']);
});
test('valid camera batch with explicit coordinates and player binding',()=>{
 const rows=norm([dart('a')]);assert.equal(rows[0].playerId,pid);assert.equal(rows[0].geometryMatches,true);assert.equal(rows[0].hit,'T20');assert.equal(rows[0].date,'2026-12-20T08:00:00.000Z');
});
test('field-only imports never gain a fabricated location',()=>{
 const rows=norm([dart('a','T20',null,null,null)]),r=cameraReport(rows,{playerId:pid});assert.equal(r.positions,0);assert.equal(r.targetHitPct,null);assert.equal(r.meanErrorMm,null);assert.equal(r.missingPositions,1);
});
test('coordinate without target point does not invent precise aim',()=>{
 const r=cameraReport(norm([dart('a','T20',{x:0,y:-103},'T20',null)]),{playerId:pid});assert.equal(r.targetHitPct,100);assert.equal(r.knownTargetPoints,0);assert.equal(r.biasYmm,null);
});
test('position disagreement tracked and excluded from spatial analysis',()=>{
 const r=cameraReport(norm([dart('a','D20')]),{playerId:pid});assert.equal(r.geometryConflicts,1);assert.equal(r.positions,0);assert.equal(r.knownTargetPoints,0);assert.equal(r.targetHitPct,0);
});
test('explicit target error, directional bias and RMS grouping arithmetic',()=>{
 const rows=norm([dart('a','T20',{x:3,y:-103}),dart('b','T20',{x:0,y:-99})]);const r=cameraReport(rows,{playerId:pid});assert.equal(r.positions,2);assert.equal(r.meanErrorMm,3.5);assert.equal(r.biasXmm,1.5);assert.equal(r.biasYmm,2);assert.equal(r.dispersionRmsMm,2.5);
});
test('unknown coordinate convention, raw exports, demo persistence refused',()=>{
 assert.throws(()=>norm([dart('a')],{coordinates:'pixels'}));assert.throws(()=>normalizeCapture({darts:[]},{playerId:pid}));assert.throws(()=>mergeCapture([],demoCapture(pid)));assert.throws(()=>norm([dart('a')],{source:'demo'}));
});
test('malformed field, target, target position, coordinates, timestamp rejected',()=>{
 for(const bad of [{hit:'D25'},{target:'MISS'},{targetPosition:{x:0,y:0}},{position:{x:Infinity,y:0}},{position:{x:501,y:0}},{capturedAt:'no-date'}])assert.throws(()=>norm([{...dart('a'),...bad}]));
});
test('duplicate event in batch forbidden; exact re-import idempotent',()=>{
 assert.throws(()=>norm([dart('a'),dart('a')]));const original=norm([dart('a')]);const r=mergeCapture(original,norm([dart('a'),dart('b')]));assert.equal(r.added,1);assert.equal(r.duplicates,1);assert.equal(r.records.length,2);assert.equal(original.length,1);
});
test('conflicting duplicate rejected without modifying input',()=>{
 const original=norm([dart('a')]);assert.throws(()=>mergeCapture(original,norm([dart('b'),dart('a','S20')])));assert.equal(original.length,1);
});
test('same id across boards allowed, report requires calibration partition',()=>{
 const records=mergeCapture(norm([dart('a')]),norm([dart('a')],{boardId:'b2'})).records;assert.equal(records.length,2);const gs=captureGroups(records,pid);assert.equal(gs.length,2);assert.throws(()=>cameraReport(records,{playerId:pid}));assert.equal(cameraReport(records,{playerId:pid,group:gs[0].key}).count,1);
});
test('target filter and player filter isolate measurements',()=>{
 const rows=norm([dart('a'),dart('b','DB',{x:0,y:0},'DB',{x:0,y:0})]);assert.equal(cameraReport(rows,{playerId:pid,target:'DB'}).count,1);assert.equal(cameraReport(rows,{playerId:'other'}).count,0);
});
test('reported outside plot remains counted, no fake point clipped into board',()=>{
 const r=cameraReport(norm([dart('a','MISS',{x:300,y:0},'T20',{x:0,y:-103})]),{playerId:pid});assert.equal(r.outsidePlot,1);assert.equal(r.positions,1);
});
