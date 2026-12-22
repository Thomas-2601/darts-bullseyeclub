import test from 'node:test';
import assert from 'node:assert/strict';
import {createEvidenceSet,addEvidence,relabelEvidence,replayEvidence,evidenceCrop,previewEvidenceFrame,LIMITS} from '../src/evidence-set.mjs';
import {makeViews} from '../tools/synthetic.mjs';
import {assessScene} from '../src/scene-state.mjs';
const at='2026-12-21T08:00:00.000Z';
const fixture=()=>{const views=makeViews({x:0,y:-80}).map(v=>({...v,empty:v.before}));return {sessionId:'fixture',scanId:1,at,mode:'baseline',disposition:'accepted',actual:'S20',eventId:'fixture:d1',source:'synthetic-fixture',scene:assessScene(views),views};};
test('explicit evidence export has four cropped grayscale frames per camera and valid replay',()=>{
 const x=fixture(),before=x.views[0].before.data.slice(),empty=createEvidenceSet(),out=addEvidence(empty,x);
 assert.equal(empty.examples.length,0);assert.equal(out.examples.length,1);assert.deepEqual(x.views[0].before.data,before);
 const cam=out.examples[0].cameras[0],crop=evidenceCrop(x.views[0].calibration);
 assert.deepEqual(cam.crop,crop);assert.equal(cam.cameraId,'camera-1');assert.equal(Object.keys(cam.frames).length,4);assert.equal(atob(cam.frames.before).length,crop.width*crop.height);
 const r=replayEvidence(JSON.parse(JSON.stringify(out)));assert.equal(r.labeled,1);assert.equal(r.agrees,1);assert.equal(r.rows[0].source,'synthetic-fixture');assert.equal(r.method,'cropped-reanalysis');
});
test('discarded evidence is always unlabelled, even when detector has a proposed field',()=>{
 const x=fixture();assert.throws(()=>addEvidence(createEvidenceSet(),{...x,disposition:'discarded'}));
 const e=addEvidence(createEvidenceSet(),{...x,disposition:'discarded',actual:null,eventId:null});assert.equal(e.examples[0].actual,null);assert.equal(e.examples[0].original.field,'S20');assert.equal(replayEvidence(e).unlabeled,1);
});
test('manual correction changes training label without changing images, preserves history',()=>{
 const set=addEvidence(createEvidenceSet(),fixture()),next=relabelEvidence(set,{eventId:'fixture:d1',actual:'S5',at:'2026-12-21T08:01:00.000Z'});
 assert.equal(next.examples[0].actual,'S5');assert.equal(set.examples[0].actual,'S20');assert.equal(next.examples[0].cameras,set.examples[0].cameras);assert.equal(next.examples[0].labelHistory[0].previous,'S20');assert.equal(replayEvidence(next).disagrees,1);
});
test('camera IDs are anonymized and arbitrary view metadata excluded',()=>{
 const x=fixture();x.views.forEach((v,i)=>{v.cameraId='private-device-'+i;v.calibration.cameraId=v.cameraId;v.serial='private-serial';});
 const set=addEvidence(createEvidenceSet(),x);assert.doesNotMatch(JSON.stringify(set),/private-device|private-serial/);
});
test('duplicate, malformed field, oversized data budget and malformed frames rejected',()=>{
 const x=fixture(),set=addEvidence(createEvidenceSet(),x);
 assert.throws(()=>addEvidence(set,x),/bereits/);
 assert.throws(()=>addEvidence(createEvidenceSet(),{...x,actual:'T99'}));
 assert.throws(()=>addEvidence({...createEvidenceSet(),rawBytes:LIMITS.rawBytes},x),/voll/);
 assert.throws(()=>addEvidence(createEvidenceSet(),{...x,views:x.views.map(v=>({...v,before:{...v.before,data:v.before.data.slice(1)}}))}),/Evidenzbild/);
});
test('replay rejects manipulated dimensions, byte count and base64',()=>{
 const set=addEvidence(createEvidenceSet(),fixture()),clone=()=>JSON.parse(JSON.stringify(set));
 let e=clone();e.examples[0].cameras[0].crop.x++;assert.throws(()=>replayEvidence(e),/Bildausschnitt/);
 e=clone();e.rawBytes++;assert.throws(()=>replayEvidence(e),/Bildbytezahl/);
 e=clone();e.examples[0].cameras[0].frames.before='AA==';assert.throws(()=>replayEvidence(e),/Bildkodierung/);
});
test('stale example remains unknown, cannot acquire actual label through correction',()=>{
 const x=fixture(),set=addEvidence(createEvidenceSet(),{...x,disposition:'stale',actual:null,eventId:null});
 assert.equal(relabelEvidence(set,{eventId:'fixture:d1',actual:'S20',at}).examples[0].actual,null);
});
test('model override separates synthetic examples from operator-confirmed sources',()=>{
 const x=fixture(),set=addEvidence(createEvidenceSet(),x),result=replayEvidence(set,{modeOverride:'experimental-v1'});
 assert.equal(result.rows[0].replayMode,'experimental-v1');assert.equal(result.bySource['synthetic-fixture'].labeled,1);assert.equal(result.bySource['operator-camera'].labeled,0);assert.throws(()=>replayEvidence(set,{modeOverride:'fake'}));
});

test('preview decodes only requested stored frame and rejects invalid selection',()=>{const set=addEvidence(createEvidenceSet(),fixture()),p=previewEvidenceFrame(set,0,0,'settled');assert.equal(p.data.length,p.width*p.height);assert.equal(p.actual,'S20');assert.throws(()=>previewEvidenceFrame(set,0,3,'settled'));});
