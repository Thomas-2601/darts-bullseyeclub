import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceToField,labFieldDistance} from '../src/lab-field-distance.mjs';
import {fieldAtPoint} from '../src/camera-analysis.mjs';
import {labDemo} from '../src/performance-lab.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const xy=(r,degrees=0)=>({x:r*Math.sin(degrees*Math.PI/180),y:-r*Math.cos(degrees*Math.PI/180)});
test('radial misses to triple and double edges',()=>{
 close(distanceToField(xy(95),'T20'),4);close(distanceToField(xy(112),'T20'),5);close(distanceToField(xy(103),'T20'),0);close(distanceToField(xy(174),'D20'),4);
});
test('single covers inner and outer regions, not triple or bull',()=>{
 close(distanceToField(xy(30),'S20'),0);close(distanceToField(xy(120),'S20'),0);close(distanceToField(xy(103),'S20'),4);close(distanceToField(xy(0),'S20'),15.9);
});
test('bull regions are circular, including inner edge of outer bull',()=>{
 close(distanceToField(xy(0),'SB'),6.35);close(distanceToField(xy(9,83),'SB'),0);close(distanceToField(xy(20),'DB'),13.65);close(distanceToField(xy(20),'SB'),4.1);
});
test('angular error projects to nearest ray rather than arc distance',()=>{
 close(distanceToField(xy(103,10),'T20'),103*Math.sin(Math.PI/180));
 close(distanceToField(xy(103,-10),'T20'),103*Math.sin(Math.PI/180));
 close(distanceToField(xy(103,180),'T20'),Math.hypot(103+99*Math.cos(Math.PI/20),99*Math.sin(Math.PI/20)));
});
test('projection clamps to band and rotates correctly across board',()=>{
 const r=110,angle=21,gap=(angle-9)*Math.PI/180;
 close(distanceToField(xy(r,angle),'T20'),Math.hypot(r-107*Math.cos(gap),107*Math.sin(gap)));
 close(distanceToField(xy(103,18),'T1'),0);close(distanceToField(xy(103,342),'T5'),0);
});
test('all fields classified by camera have zero distance across deterministic grid',()=>{
 for(let x=-175;x<=175;x+=3)for(let y=-175;y<=175;y+=3){
  const p={x,y},f=fieldAtPoint(p);if(f!=='MISS')assert.ok(distanceToField(p,f)<1e-8);
 }
});
test('reject invalid points, MISS target and unsupported zoom',()=>{
 for(const p of [null,{x:NaN,y:0},{x:501,y:0}])assert.throws(()=>distanceToField(p,'T20'));
 assert.throws(()=>distanceToField(xy(0),'MISS'));assert.throws(()=>labFieldDistance(labDemo('p'),'T20',{zoomMm:30}));
});
const throwAt=(r,target='T20',opts={})=>({target,hit:fieldAtPoint(xy(r)),position:xy(r),geometryMatches:true,targetPosition:xy(103),...opts});
test('disjoint miss bins and honest denominator even with missing/conflicting coordinates',()=>{
 const darts=[throwAt(103),throwAt(98),throwAt(94),throwAt(90),throwAt(80),throwAt(110),throwAt(95,'T20',{position:null}),throwAt(95,'T20',{geometryMatches:false}),throwAt(95,'T20',{hit:'S1'}),throwAt(100,'S20')];
 const r=labFieldDistance({darts},'T20');
 assert.equal(r.attempts,9);assert.equal(r.misses,8);assert.equal(r.measuredMisses,5);assert.equal(r.unmeasuredMisses,3);assert.deepEqual(r.bins.map(b=>b.count),[1,2,1,1]);assert.equal(r.nearMissPct,60);assert.equal(r.zoom.missing,3);
});
test('aim zoom uses actual target position and does not invent or discard offscreen darts',()=>{
 const darts=[throwAt(103),throwAt(125),throwAt(150),throwAt(95,'T20',{targetPosition:null})];
 const small=labFieldDistance({darts},'T20',{zoomMm:20}),large=labFieldDistance({darts},'T20',{zoomMm:80});
 assert.equal(small.zoom.points.length,3);assert.equal(small.zoom.visible.length,1);assert.equal(small.zoom.outside,2);assert.equal(small.zoom.missing,1);assert.equal(small.zoom.complete,false);assert.equal(large.zoom.visible.length,3);assert.equal(small.zoom.points[1].dy,-22);
});
test('different aim points block combined plot, but not field-distance analysis',()=>{
 const r=labFieldDistance({darts:[throwAt(95),throwAt(112,'T20',{targetPosition:xy(104)})]},'T20');
 assert.equal(r.zoom.multipleAims,true);assert.equal(r.zoom.aimPoint,null);assert.equal(r.zoom.points.length,0);assert.equal(r.measuredMisses,2);
});
test('empty samples have null metrics, canonical demo uses measured points',()=>{
 const empty=labFieldDistance({darts:[]},'D20');assert.equal(empty.meanMissDistanceMm,null);assert.equal(empty.nearMissPct,null);assert.equal(empty.zoom.aimPoint,null);
 const demo=labFieldDistance(labDemo('p'),'T20');assert.equal(demo.attempts,36);assert.ok(demo.zoom.visible.length>0);assert.equal(demo.source,'demo');
});
