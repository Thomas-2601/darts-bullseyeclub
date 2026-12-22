import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {blank,width,height,boardToPixel,makeViews} from '../tools/synthetic.mjs';
// Browser wiring with a minimal simulated DOM/media stream; NOT actual browser or camera.
test('UI starts a 2-camera test session, detects and confirms a synthetic first dart, exports',async()=>{
 const images=new Map([['d1',blank()],['d2',blank()]]);
 class El{
  constructor(tag='div'){this.tag=tag;this.children=[];this.handlers={};this.value='';this.disabled=false;this.hidden=false;this.textContent='';this.width=380;this.height=380;this.readyState=4;this.videoWidth=width;this.videoHeight=height;this.parts=new Map();}
  addEventListener(k,f){this.handlers[k]=f;} async click(){if(!this.disabled)return this.handlers.click?.({clientX:0,clientY:0});}
  replaceChildren(...xs){this.children=xs;}append(...xs){this.children.push(...xs);}add(x,i){if(i===0)this.children.unshift(x);else this.children.push(x);}setAttribute(){}
  querySelector(k){if(!this.parts.has(k))this.parts.set(k,new El(k));return this.parts.get(k);}
  getBoundingClientRect(){return {left:0,top:0,width:this.width,height:this.height};}
  async play(){}
  getContext(){const self=this;return {setTransform(){},clearRect(){},setLineDash(){},moveTo(){},lineTo(){},beginPath(){},arc(){},closePath(){},fill(){},stroke(){},fillText(){},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){},drawImage(v){self.frame=images.get(v.srcObject?.id);},getImageData(){const frame=self.frame;if(!frame)throw Error('missing test frame');const rgba=new Uint8ClampedArray(frame.data.length*4);for(let i=0;i<frame.data.length;i++){rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=frame.data[i];rgba[i*4+3]=255;}return {data:rgba};}};}
 }
 const nodes=new Map();const get=id=>{if(!nodes.has(id))nodes.set(id,new El(id));return nodes.get(id);};get('board-id').value='fixture-board';get('equipment-id').value='fixture-setup';get('board').width=get('board').height=380;
 globalThis.document={getElementById:get,createElement:t=>new El(t)};
 globalThis.Option=class{constructor(t,v){this.text=t;this.value=v;}};
 globalThis.window={addEventListener(){},confirm:()=>true};
 const stored=new Map();globalThis.localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{
  async enumerateDevices(){return [{kind:'videoinput',deviceId:'d1',label:'Fixture 1'},{kind:'videoinput',deviceId:'d2',label:'Fixture 2'}];},
  async getUserMedia(o){return {id:o.video?.deviceId?.exact??'d1',getTracks:()=>[{stop(){}}],getVideoTracks:()=>[{addEventListener(){}}]};}
 }}});
 // Rewrite browser-relative module imports only for this simulated Node test.
 const source=(await fs.readFile(new URL('../web/app.mjs',import.meta.url),'utf8')).replace(/from '\/([^']+)'/g,(_m,p)=>"from '"+new URL('../'+p,import.meta.url).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(get('baseline').disabled,true);
 await get('demo').click();assert.match(get('result').textContent,/T20/);
 await get('permission').click();
 const cameraCards=get('cameras').children;
 for(let i=0;i<2;i++){
  const c=cameraCards[i];await c.querySelector('.connect').click();await c.querySelector('.quality').click();assert.match(c.querySelector('.quality-note').textContent,/Helligkeit/);await c.querySelector('.cal').click();
  const cv=c.querySelector('canvas'),points=[{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0},{x:170*Math.sin(36*Math.PI/180),y:-170*Math.cos(36*Math.PI/180)},{x:170*Math.sin(234*Math.PI/180),y:-170*Math.cos(234*Math.PI/180)}];
  for(const p of points){const q=boardToPixel(p);cv.handlers.click({clientX:q.x,clientY:q.y});}
  assert.match(c.querySelector('.note').textContent,/Kalibrierung bestanden/);await c.querySelector('.back').click();assert.match(c.querySelector('.note').textContent,/Punkt 7/);const q=boardToPixel(points[6]);cv.handlers.click({clientX:q.x,clientY:q.y});assert.match(c.querySelector('.note').textContent,/Kalibrierung bestanden/);
  await c.querySelector('.outline').click();await c.querySelector('.geometry').click();assert.equal(get('baseline').disabled,true);
  const inner=[{x:0,y:-107},{x:107,y:0},{x:0,y:107},{x:-107,y:0}];
  for(const p of inner){const q=boardToPixel(p);cv.handlers.click({clientX:q.x+10,clientY:q.y});}
  assert.match(c.querySelector('.note').textContent,/Innenprüfung fehlgeschlagen/);assert.equal(get('baseline').disabled,true);
  await c.querySelector('.geometry').click();
  for(const p of inner){const q=boardToPixel(p);cv.handlers.click({clientX:q.x,clientY:q.y});}
  assert.match(c.querySelector('.note').textContent,/Innenprüfung bestanden/);
 }
 assert.equal(get('baseline').disabled,false);
 for(const c of cameraCards.slice(0,2)){await c.querySelector('.profile-save').click();assert.match(c.querySelector('.note').textContent,/lokal gespeichert/);}
 await get('stop').click();assert.equal(get('baseline').disabled,true);
 const checkPoints=[{x:0,y:-107},{x:107,y:0},{x:0,y:107},{x:-107,y:0}];
 for(const c of cameraCards.slice(0,2)){
  await c.querySelector('.connect').click();await c.querySelector('.quality').click();await c.querySelector('.profile-load').click();assert.match(c.querySelector('.note').textContent,/NICHT freigegeben/);assert.equal(get('baseline').disabled,true);
  const cv=c.querySelector('canvas');for(const p of checkPoints){const q=boardToPixel(p);cv.handlers.click({clientX:q.x+10,clientY:q.y});}
  assert.match(c.querySelector('.note').textContent,/fehlgeschlagen/);assert.equal(get('baseline').disabled,true);
  await c.querySelector('.profile-load').click();for(const p of checkPoints){const q=boardToPixel(p);cv.handlers.click({clientX:q.x,clientY:q.y});}
  assert.match(c.querySelector('.note').textContent,/bestanden/);
 }
 assert.equal(get('baseline').disabled,false);
 get('board-id').value='changed';get('board-id').handlers.input();assert.equal(get('baseline').disabled,true);
 get('board-id').value='fixture-board';get('board-id').handlers.input();assert.equal(get('baseline').disabled,false);
 get('robust').checked=true;get('target').value='T20';await get('baseline').click();assert.match(get('visit-status').textContent,/Dart 1\/3/);await get('recognize').click();assert.equal(get('evidence-mark').disabled,true);await get('new-session').click();assert.match(get('visit-status').textContent,/Keine Sitzung/);get('evidence-opt-in').checked=true;await get('baseline').click();
 const frames=makeViews({x:0,y:-103},[0,60]);images.set('d1',frames[0].after);images.set('d2',frames[1].after);
 await get('recognize').click();assert.match(get('result').textContent,/T20/);assert.equal(get('actual').value,'T20');assert.equal(get('evidence-mark').disabled,false);get('evidence-mark').checked=true;await get('discard').click();await get('recognize').click();assert.equal(get('evidence-mark').checked,false);get('evidence-mark').checked=true;await get('accept').click();
 assert.match(get('visit-status').textContent,/Dart 2\/3/);assert.match(get('metrics').textContent,/1 Darts/);
 await get('finish').click();assert.match(get('visit-status').textContent,/abgeschlossen/);assert.equal(get('lab-export').disabled,false);
 let blob;const make=URL.createObjectURL,revoke=URL.revokeObjectURL;URL.createObjectURL=b=>{blob=b;return 'blob:fixture';};URL.revokeObjectURL=()=>{};try{await get('lab-export').click();const json=JSON.parse(await blob.text());assert.equal(json.schema,'darts-tracker.capture-session.v2');assert.equal(json.darts[0].hit,'T20');assert.equal(json.darts[0].target,'T20');await get('download').click();const diag=JSON.parse(await blob.text());assert.equal(diag.schema,'darts-tracker.workbench-diagnostic.v4');assert.equal(diag.deviceTest.fieldAccuracy.correct,1);assert.equal(diag.detectorMode,'experimental-v1');assert.equal(diag.scanSummary.discarded,1);assert.equal(diag.scanSummary.accepted,1);assert.equal(diag.scanJournal.entries[0].actual,null);assert.equal(diag.cameras[0].calibration.points.length,7);assert.equal(diag.cameras[0].quality.width,width);assert.equal(diag.cameras[0].geometry.passed,true);assert.equal(diag.cameras[0].outline.fullyVisible,true);assert.doesNotMatch(JSON.stringify(diag),/deviceId|"data"|"frames"/);await get('evidence-export').click();const learn=JSON.parse(await blob.text());assert.equal(learn.schema,'darts-tracker.learning-evidence.v1');assert.equal(learn.examples.length,2);assert.equal(learn.examples[0].actual,null);assert.equal(learn.examples[1].actual,'T20');assert.equal(learn.examples[1].cameras.length,2);assert.ok(learn.examples[1].cameras[0].frames.before.length>0);get('evidence-example').value='2';get('evidence-camera').value='1';get('evidence-role').value='settled';await get('evidence-preview').click();assert.match(get('evidence-preview-note').textContent,/T20/);await get('analysis-export').click();const analysis=JSON.parse(await blob.text());assert.equal(analysis.schema,'darts-tracker.shot-analysis.v1');assert.equal(analysis.measured,1);assert.equal(analysis.fixedTarget,'T20');assert.equal(analysis.targetHits,1);assert.equal(analysis.points.length,1);
 const compareFixture=(id,spread)=>({...json,sessionId:id,darts:[{...json.darts[0],id:id+':d1',position:{x:-spread,y:-103},dartNo:1},{...json.darts[0],id:id+':d2',position:{x:spread,y:-103},dartNo:2}]});
 const file=data=>{const str=JSON.stringify(data);return {size:str.length,text:async()=>str};};
 get('compare-a').files=[file(compareFixture('earlier',2))];get('compare-b').files=[file(compareFixture('later',1))];await get('compare-run').click();assert.match(get('compare-status').textContent,/Verglichen: T20/);await get('compare-export').click();const compar=JSON.parse(await blob.text());assert.equal(compar.comparison.deltaRmsRadiusMm,-1);
 get('compare-b').files=[file(compareFixture('earlier',1))];await get('compare-run').click();assert.match(get('compare-status').textContent,/Zwei unterschiedliche/);assert.equal(get('compare-export').disabled,true);
 await get('evidence-clear').click();assert.equal(get('evidence-image').hidden,true);assert.equal(get('evidence-export').disabled,true);}finally{URL.createObjectURL=make;URL.revokeObjectURL=revoke;}await get('stop').click();
});
