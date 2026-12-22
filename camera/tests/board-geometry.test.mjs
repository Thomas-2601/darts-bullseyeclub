import test from 'node:test';
import assert from 'node:assert/strict';
import {boardToPixel,boardOverlay,suggestOuterEdge,inspectGeometry,GEOMETRY_REFS} from '../src/board-geometry.mjs';
import {calibrateCamera,pixelToBoard} from '../src/calibration.mjs';
import {camera,blank,width,height,boardToPixel as affine} from '../tools/synthetic.mjs';
const close=(p,q,tol=.001)=>assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<tol,JSON.stringify({p,q}));
function disk(mode='normal'){
 const f=blank(30);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const r=Math.hypot(x-160,y-130);
  if(mode==='normal')f.data[y*width+x]=r<=100?180:30;
  if(mode==='ambiguous')f.data[y*width+x]=r<=94?180:r<=100?30:180;
 }
 return f;
}
test('inverse projection roundtrips affine and perspective coordinates',()=>{
 const forward=p=>({x:(160+.63*p.x+.13*p.y)/(1+.00065*p.x-.00025*p.y),y:(130-.05*p.x+.62*p.y)/(1+.00065*p.x-.00025*p.y)});
 for(const [cal,f] of [[camera(),affine],[camera('p',forward),forward]])for(const p of [{x:43,y:-51},{x:-90,y:100},{x:0,y:0}]){
  close(boardToPixel(cal,p),f(p));close(pixelToBoard(cal,boardToPixel(cal,p)),p);
 }
});
test('overlay includes six rings and twenty sector boundaries',()=>{
 const c=camera(),o=boardOverlay(c);assert.equal(o.rings.length,6);assert.equal(o.spokes.length,20);assert.ok(o.fullyVisible);assert.ok(o.marginPx>0);
 assert.equal(o.rings.at(-1).radius,170);for(const r of o.rings)for(const p of r.points)assert.ok(Math.abs(Math.hypot(pixelToBoard(c,p).x,pixelToBoard(c,p).y)-r.radius)<.001);
});
test('cropped outline warns, unpassed calibration refuses',()=>{
 const c=camera();assert.equal(boardOverlay({...c,width:200}).fullyVisible,false);assert.throws(()=>boardOverlay({...c,passed:false}));
});
test('inverse projection pole inside board is rejected',()=>{
 const c=camera();assert.throws(()=>boardOverlay({...c,h:[1,0,0,0,1,0,2,0,1]}),/instabil|Projektion/);
});
test('single local edge suggestion follows actual edge within two pixels',()=>{
 const f=disk(),before=f.data.slice(),r=suggestOuterEdge(f,{x:160,y:130},{x:256,y:130});
 assert.equal(r.status,'suggestion');assert.ok(Math.abs(r.pixel.x-260)<2);assert.ok(r.shiftPx>0);assert.deepEqual(f.data,before);
});
test('weak and competing edges produce no suggestion',()=>{
 const b={x:160,y:130};assert.equal(suggestOuterEdge(blank(),b,{x:258,y:130}).status,'none');
 assert.equal(suggestOuterEdge(disk('ambiguous'),b,{x:257,y:130}).reason,'ambiguous-edge');
});
test('edge near frame border or outside rejects safely',()=>{
 const f=disk();assert.equal(suggestOuterEdge(f,{x:160,y:130},{x:317,y:130}).reason,'image-border');
 assert.throws(()=>suggestOuterEdge(f,{x:160,y:130},{x:320,y:130}));
});
test('fresh four independent interior points validate held-out geometry without mutating calibration',()=>{
 const c=camera(),before=JSON.stringify(c),r=inspectGeometry(c,GEOMETRY_REFS.map(x=>affine(x.board)));
 assert.ok(r.passed);assert.ok(r.maxMm<.001);assert.equal(JSON.stringify(c),before);
});
test('camera displacement rejected by interior geometry',()=>{
 const c=camera(),r=inspectGeometry(c,GEOMETRY_REFS.map(x=>{const p=affine(x.board);return {...p,x:p.x+4};}));
 assert.equal(r.passed,false);assert.ok(r.maxMm>5);assert.ok(r.points[0].dxMm>5);
});
test('outer ring fit can appear accurate even with unmodeled radial distortion',()=>{
 const forward=p=>{const k=.65*(1+.12*(Math.hypot(p.x,p.y)/170)**2);return {x:160+k*p.x,y:130+k*p.y};};
 const rows=[{x:0,y:0},...Array.from({length:6},(_,i)=>({x:170*Math.sin(i*Math.PI/2),y:-170*Math.cos(i*Math.PI/2)}))];
 rows[5]={x:170*Math.sin(.63),y:-170*Math.cos(.63)};rows[6]={x:170*Math.sin(4.1),y:-170*Math.cos(4.1)};
 const data=rows.map(board=>({board,pixel:forward(board)}));
 const c=calibrateCamera({cameraId:'distorted',width,height,training:data.slice(0,5),validation:data.slice(5)});
 assert.ok(c.passed);assert.ok(c.validation.max<.001);
 const check=inspectGeometry(c,GEOMETRY_REFS.map(x=>forward(x.board)));assert.equal(check.passed,false);assert.ok(check.maxMm>5);
});
test('interior verification requires four fresh in-frame points',()=>{
 const c=camera();assert.throws(()=>inspectGeometry(c,[]));assert.throws(()=>inspectGeometry(c,[{x:-1,y:0},...GEOMETRY_REFS.slice(1).map(x=>affine(x.board))]));
});
