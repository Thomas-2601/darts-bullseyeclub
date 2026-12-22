import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectCamera} from '../src/camera-quality.mjs';
import {inspectCalibration} from '../src/calibration-assistant.mjs';
import {deviceReport,DEVICE_CHECKS} from '../src/device-test.mjs';
import {blank,reference,boardToPixel,width,height} from '../tools/synthetic.mjs';
const fixture=()=>{const rows=reference.map(board=>({board:{...board},pixel:boardToPixel(board)}));return {cameraId:'c',width,height,training:rows.slice(0,5),validation:rows.slice(5)};};
test('dark static image gives dark, clipping, low contrast and detail warnings',()=>{
 const f=blank(0),d=inspectCamera(f,f);assert.equal(d.stable,true);assert.equal(d.blackFraction,1);for(const w of ['dark','black-clipping','low-contrast','low-detail'])assert.ok(d.warnings.includes(w));
});
test('bright exposure and white clipping',()=>{const d=inspectCamera(blank(255),blank(255));assert.equal(d.whiteFraction,1);assert.ok(d.warnings.includes('bright'));});
test('pattern retains contrast and detail, motion reported independently',()=>{
 const f=blank();f.data.forEach((_,i)=>f.data[i]=(i%7===0?50:200));const d=inspectCamera(f,f);
 assert.equal(d.contrast,150);assert.ok(d.edgeMean>1.5);assert.doesNotMatch(JSON.stringify(d),/"data"/);
 assert.ok(inspectCamera(blank(),f).warnings.includes('unstable'));
});
test('quality rejects mismatched image shape and does not mutate frames',()=>{const f=blank();const before=f.data.slice();inspectCamera(f,f);assert.deepEqual(f.data,before);assert.throws(()=>inspectCamera(f,{...f,width:width-1}));});
test('ideal seven points retain independent residuals and no candidate',()=>{
 const x=fixture(),before=JSON.stringify(x),d=inspectCalibration(x);assert.ok(d.model.passed);assert.equal(d.points.length,7);assert.equal(d.points[5].role,'validation');assert.ok(d.points.every(p=>p.errorMm<1e-6));assert.equal(d.suggestedReclick,null);assert.equal(JSON.stringify(x),before);
});
test('misclicked bull can be flagged but calibration is not accepted',()=>{const x=fixture();x.training[0].pixel.x+=16;const d=inspectCalibration(x);assert.equal(d.model.passed,false);assert.equal(d.suggestedReclick,1);});
test('misclicked heldout point cannot be hidden by dropping training points',()=>{const x=fixture();x.validation[0].pixel.x+=16;const d=inspectCalibration(x);assert.equal(d.model.passed,false);assert.equal(d.suggestedReclick,null);});
test('device checklist starts open and never implies results without data',()=>{
 const d=deviceReport({});assert.equal(d.allManuallyPassed,false);assert.equal(d.checks.length,7);assert.equal(d.fieldAccuracy.agreement,null);assert.equal(d.fieldAccuracy.coverage,null);
 const all=Object.fromEntries(DEVICE_CHECKS.map(([id])=>[id,'pass']));assert.ok(deviceReport(all).allManuallyPassed);assert.throws(()=>deviceReport({static:'auto'}));
});
test('device report separates accepted correct and wrong proposals from review',()=>{
 const e=(status,proposed,hit,position=null)=>({observation:{status,proposed},hit,position});
 const d=deviceReport({throws:'fail'},{entries:[e('proposal','T20','T20',{x:0,y:-103}),e('proposal','T20','S20'),e('review','T20','T20'),e(null,null,'MISS')]});
 assert.deepEqual(d.fieldAccuracy,{confirmedDarts:4,proposals:2,correct:1,wrong:1,withoutProposal:2,measured:1,agreement:.5,coverage:.5});assert.equal(d.checks.find(c=>c.id==='throws').status,'fail');
});
