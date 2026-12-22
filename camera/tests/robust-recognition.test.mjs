import test from 'node:test';
import assert from 'node:assert/strict';
import {detectRobustLine,recognizeRobust,assessRobustScene} from '../src/robust-recognition.mjs';
import {recognize} from '../src/fusion.mjs';
import {blank,drawLine,makeViews} from '../tools/synthetic.mjs';
import {stressScene} from '../tools/stress-scenes.mjs';
const p={x:0,y:-80};
test('small exposure correction restores a weak shaft without mutating input',()=>{
 const v=stressScene('dim-shaft-exposure',p),b=v.map(x=>x.after.data.slice());
 assert.notEqual(recognize(v).status,'proposal');
 const r=recognizeRobust(v);assert.equal(r.status,'proposal');assert.equal(r.field,'S20');assert.equal(r.autoCommit,false);
 v.forEach((x,i)=>assert.deepEqual(x.after.data,b[i]));assert.deepEqual(r.details[0].exposureOffsets,[-10,-10]);
});
test('large exposure changes remain a veto',()=>{const r=recognizeRobust(stressScene('large-exposure',p));assert.equal(r.status,'review');assert.equal(r.details[0].reason,'exposure-shift');});
test('changing exposure between later frames vetoes',()=>{assert.equal(detectRobustLine(blank(),blank(113),blank(120)).reason,'exposure-drift');});
test('correcting saturated frames is rejected',()=>{assert.equal(detectRobustLine(blank(248),blank(255),blank(255)).reason,'exposure-clipping');});
test('opposite residual polarity is rejected',()=>{const r=recognizeRobust(stressScene('opposite-polarity',p));assert.equal(r.status,'review');assert.equal(r.details[0].reason,'opposite-polarity');});
test('collinear fragments are review only, never a coordinate proposal',()=>{const r=recognizeRobust(stressScene('fragmented',p));assert.equal(r.status,'review');assert.equal(r.reason,'fragmented-shaft');assert.equal(r.field,'S20');assert.equal(r.autoCommit,false);assert.ok(r.details.every(d=>d.fragmented));});
test('parallel separate components do not get joined',()=>{const r=recognizeRobust(stressScene('two-components',p));assert.equal(r.status,'review');assert.ok(r.details.every(d=>!d.fragmented));});
test('wide gaps, kinked or thick structures remain ambiguous',()=>{
 const a=blank();
 for(const parts of [[{x:95,y:110},{x:125,y:110}],[{x:75,y:110},{x:100,y:130}],[{x:75,y:122},{x:110,y:122}]]){
  const b=drawLine(drawLine(blank(),{x:40,y:110},{x:65,y:110}),...parts);
  const r=detectRobustLine(a,b,b);assert.equal(r.ok,false);assert.equal(r.diagnostics.fragmented,false);
 }
});
test('moving shaft and broad shadow not accepted',()=>{for(const kind of ['moving-shaft','broad-shadow'])assert.equal(recognizeRobust(stressScene(kind,p)).status,'review');});
test('pure small exposure shift is unchanged in scene workflow',()=>{const r=assessRobustScene(stressScene('empty-exposure',p));assert.equal(r.kind,'unchanged');assert.equal(r.report,null);});
test('removal and motion safeguards remain active',()=>{
 const v=makeViews(p).map(v=>({...v,empty:v.before,before:v.after,after:v.before,settled:v.before}));
 assert.equal(assessRobustScene(v).kind,'empty-board');assert.equal(assessRobustScene(stressScene('moving-shaft',p)).kind,'motion');
});
test('strict validation stays active and clean near-wire remains review',()=>{assert.throws(()=>detectRobustLine(blank(),{...blank(),width:100},blank()));assert.equal(recognizeRobust(makeViews({x:0,y:-99})).status,'review');});
