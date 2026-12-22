import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {blank,width,height,boardToPixel,makeViews} from '../tools/synthetic.mjs';
// Browser wiring with a minimal simulated DOM/media stream; NOT actual browser or camera.
test('automatic 3-camera proposals, removal, next visit and restart recovery through simulated UI',async()=>{
 const images=new Map([['d1',blank()],['d2',blank()],['d3',blank()]]);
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
  async enumerateDevices(){return [{kind:'videoinput',deviceId:'d1',label:'Fixture 1'},{kind:'videoinput',deviceId:'d2',label:'Fixture 2'},{kind:'videoinput',deviceId:'d3',label:'Fixture 3'}];},
  async getUserMedia(o){return {id:o.video?.deviceId?.exact??'d1',getTracks:()=>[{stop(){}}],getVideoTracks:()=>[{addEventListener(){}}]};}
 }}});
 // Rewrite browser-relative module imports only for this simulated Node test.
 const source=(await fs.readFile(new URL('../web/app.mjs',import.meta.url),'utf8')).replace(/from '\/([^']+)'/g,(_m,p)=>"from '"+new URL('../'+p,import.meta.url).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(get('baseline').disabled,true);
 await get('demo').click();assert.match(get('result').textContent,/T20/);
 await get('permission').click();
 const cameraCards=get('cameras').children;
 for(let i=0;i<3;i++){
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
 const nativeSet=globalThis.setTimeout,nativeClear=globalThis.clearTimeout;
 let tick=null;
 globalThis.setTimeout=(fn,ms,...a)=>{if(ms===650){tick=fn;return 'auto-timer';}return nativeSet(fn,ms,...a);};
 globalThis.clearTimeout=id=>{if(id==='auto-timer')tick=null;else nativeClear(id);};
 const poll=async()=>{assert.equal(typeof tick,'function');const f=tick;tick=null;await f();};
 try{
  get('strict-three').checked=true;await get('baseline').click();
  await get('auto').click();await new Promise(r=>nativeSet(r,500));
  const points=[{x:0,y:-103},{x:0,y:103},{x:103,y:0}],hits=['T20','T3','T6'];
  for(let i=0;i<3;i++){
   const v=makeViews(points[i]);for(let j=0;j<3;j++){const f=images.get('d'+(j+1));const n={...f,data:f.data.slice()};for(let k=0;k<n.data.length;k++)n.data[k]=Math.max(n.data[k],v[j].after.data[k]);images.set('d'+(j+1),n);}
   await poll();assert.equal(get('actual').value,hits[i]);assert.match(get('metrics').textContent,new RegExp(i+' Darts'));
   await get('accept').click();assert.match(get('metrics').textContent,new RegExp((i+1)+' Darts'));
  }
  assert.match(get('visit-status').textContent,/Drei Darts/);
  // Only 2 of 3 cameras have seen an empty board: not enough.
  images.set('d1',blank());images.set('d2',blank());await poll();
  assert.match(get('visit-status').textContent,/Drei Darts/);assert.equal(get('recognize').disabled,true);
  images.set('d3',blank());await poll();assert.match(get('visit-status').textContent,/Board leer erkannt/);
  assert.match(get('metrics').textContent,/3 Darts/);
  await get('empty').click();assert.match(get('visit-status').textContent,/Aufnahme 2 · Dart 1/);
  const v=makeViews({x:0,y:-103});for(let j=0;j<3;j++)images.set('d'+(j+1),v[j].after);
  await poll();assert.equal(get('actual').value,'T20');await get('accept').click();
  assert.match(get('metrics').textContent,/4 Darts/);
  // Quota failure before fifth dart: no score or local session change.
  const key='darts-camera-confirmed-session-v1',before=stored.get(key),save=localStorage.setItem;
  localStorage.setItem=()=>{throw Error('QuotaExceeded');};
  await get('recognize').click();get('actual').value='MISS';get('actual').handlers.change();await get('accept').click();
  assert.match(get('status').textContent,/Sicherung fehlgeschlagen/);assert.equal(stored.get(key),before);assert.match(get('metrics').textContent,/4 Darts/);
  localStorage.setItem=save;
  await get('stop').click();const saved=stored.get(key);assert.equal(JSON.parse(saved).session.entries.length,4);
  // Reload in independent simulated document, same origin/local storage.
  nodes.clear();await import('data:text/javascript;base64,'+Buffer.from(source+'\n// reload').toString('base64'));
  assert.match(get('visit-status').textContent,/Wiederhergestellt/);assert.match(get('metrics').textContent,/4 Darts/);assert.equal(get('recognize').disabled,true);assert.equal(get('live-claim').disabled,true);
  await get('finish').click();assert.match(get('visit-status').textContent,/abgeschlossen/);assert.equal(JSON.parse(stored.get(key)).session.phase,'finished');
 }finally{globalThis.setTimeout=nativeSet;globalThis.clearTimeout=nativeClear;}
});
