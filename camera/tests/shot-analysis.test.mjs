import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeShots,nominalAim,compareShotAnalyses} from '../src/shot-analysis.mjs';
import {fieldAtPoint} from '../src/fusion.mjs';
const dart=(i,p,hit=null,target='T20',visitId='v1')=>({id:'s:d'+i,visitId,dartNo:i%3===0?3:i%3,hit:hit??fieldAtPoint(p),target,position:p,observation:{measured:p!==null,corrected:false}});
const fixture=entries=>({schema:'darts-tracker.camera-workbench.v1',sessionId:'s',boardId:'b',equipmentId:'e',calibrationId:'c',phase:'finished',entries});
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,JSON.stringify({x,y}));
test('nominal targets use canonical board orientation and no invented SB/single aim',()=>{
 assert.deepEqual(nominalAim('DB'),{x:0,y:0,definition:'double-bull-center'});close(nominalAim('T20').y,-103);close(nominalAim('D6').x,166);assert.equal(nominalAim('SB'),null);assert.equal(nominalAim('S20'),null);close(nominalAim('S20','inner').y,-57.45);close(nominalAim('S20','outer').y,-134.5);
});
test('confirmed fields without position stay in denominators, not point cloud',()=>{
 const a=analyzeShots(fixture([dart(1,{x:-1,y:-103}),dart(2,{x:1,y:-103}),dart(3,null,'S20')]));
 assert.equal(a.confirmed,3);assert.equal(a.measured,2);close(a.coverage,2/3);close(a.targetRate,2/3);close(a.group.rmsRadiusMm,1);close(a.targetStats.rmsErrorMm,1);close(a.targetStats.bias.distanceMm,0);assert.equal(a.completeMeasuredVisits,0);assert.equal(a.group.ellipse,null);
});
test('three measurements in visit compute population covariance and complete visit spread',()=>{
 const a=analyzeShots(fixture([dart(1,{x:-2,y:-103}),dart(2,{x:0,y:-103}),dart(3,{x:2,y:-103})]));
 close(a.group.center.x,0);close(a.group.rmsRadiusMm,Math.sqrt(8/3));close(a.group.ellipse.majorMm,Math.sqrt(8/3));close(a.group.ellipse.minorMm,0);close(a.group.r80Mm,2);assert.equal(a.completeMeasuredVisits,1);close(a.meanVisitRmsRadiusMm,Math.sqrt(8/3));
});
test('known bias is right and down in board millimetres',()=>{
 const a=analyzeShots(fixture([dart(1,{x:1,y:-102}),dart(2,{x:3,y:-102})]));
 close(a.targetStats.bias.xMm,2);close(a.targetStats.bias.yMm,1);close(a.targetStats.bias.distanceMm,Math.sqrt(5));close(a.targetStats.rmsErrorMm,Math.sqrt(6));
});
test('free and mixed targets cannot receive nominal bias metrics',()=>{
 const free=analyzeShots(fixture([dart(1,{x:1,y:-103},null,null)]));assert.equal(free.fixedTarget,null);assert.equal(free.targetStats,null);assert.match(free.hints.join(' '),/keine Aussage zur Zielpräzision/);
 const mix=analyzeShots(fixture([dart(1,{x:1,y:-103}),dart(2,{x:166,y:0},null,'D6')]));assert.equal(mix.fixedTarget,null);
});
test('measured MISS outside scoring surface included, unknown MISS never invented',()=>{
 const a=analyzeShots(fixture([dart(1,{x:0,y:-180}),dart(2,null,'MISS')]));assert.equal(a.measured,1);assert.equal(a.targetHits,0);close(a.targetStats.rmsErrorMm,77);
});
test('corrected or inconsistent positions are rejected, duplicate darts rejected',()=>{
 const d=dart(1,{x:0,y:-103});assert.throws(()=>analyzeShots(fixture([{...d,hit:'S20'}])));assert.throws(()=>analyzeShots(fixture([{...d,observation:{measured:true,corrected:true}}])));assert.throws(()=>analyzeShots(fixture([d,d])));assert.throws(()=>analyzeShots(fixture([d,{...d,id:'other'}])));
});
test('empty/no-coordinate sessions remain explicit, no NaN or fabricated grouping',()=>{
 for(const a of [analyzeShots(fixture([])),analyzeShots(fixture([dart(1,null,'T20')]))]){assert.equal(a.group,null);assert.equal(a.targetStats,null);assert.equal(a.measured,0);assert.doesNotMatch(JSON.stringify(a),/NaN|Infinity/);}
});
test('canonical exported session retains measurements; nonmeasurement source refused',()=>{
 const s={schema:'darts-tracker.capture-session.v2',source:'measurement',coordinates:'board-mm-x-right-y-down',sessionId:'s',boardId:'b',equipmentId:'e',calibrationId:'c',darts:[dart(1,{x:1,y:-103})]};assert.equal(analyzeShots(s).measured,1);assert.equal(analyzeShots(s).corrected,null);assert.throws(()=>analyzeShots({...s,source:'manual'}));
});
test('comparisons enforce setup and goal; changed calibration and sparse data warnings',()=>{
 const a=analyzeShots(fixture([dart(1,{x:-2,y:-103}),dart(2,{x:2,y:-103})])),b=analyzeShots({...fixture([dart(1,{x:-1,y:-103}),dart(2,{x:1,y:-103})]),calibrationId:'new',sessionId:'s2'});
 const c=compareShotAnalyses(a,b);close(c.deltaRmsRadiusMm,-1);assert.match(c.warnings.join(' '),/Andere Kalibrierung/);assert.throws(()=>compareShotAnalyses(a,{...b,equipmentId:'other'}));assert.throws(()=>compareShotAnalyses(a,a));assert.throws(()=>compareShotAnalyses(a,{...b,measured:1}));
});
