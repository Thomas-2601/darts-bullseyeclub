import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
// Simulated DOM/media only: exercises control flow, not actual browser/hardware.
test('rig UI discovers, rejects duplicate cameras, measures concurrent streams and releases tracks',async()=>{
 const opened=[];let deferred=null;
 class El {
  constructor(tag){this.tag=tag;this.children=[];this.handlers={};this.value='';this.disabled=false;this.videoWidth=1280;this.videoHeight=720;}
  addEventListener(name,fn){this.handlers[name]=fn;}
  async click(){if(!this.disabled)return this.handlers.click?.();}
  append(...a){this.children.push(...a);}
  add(o){this.children.push(o);}
  replaceChildren(...a){this.children=a;}
  querySelector(tag){return this.children.find(x=>x.tag===tag);}
  async play(){}
  requestVideoFrameCallback(fn){return setTimeout(()=>fn(performance.now()),33);}
  cancelVideoFrameCallback(x){clearTimeout(x);}
 }
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new El(id));return nodes.get(id);};
 globalThis.document={getElementById:get,createElement:t=>new El(t)};
 globalThis.window={addEventListener(){}};
 globalThis.Option=class{constructor(t,v){this.text=t;this.value=v;}};
 const make=()=>{const t={readyState:'live',stop(){this.readyState='ended';},getSettings(){return {frameRate:30};}};opened.push(t);return {getTracks:()=>[t],getVideoTracks:()=>[t]};};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{
  async enumerateDevices(){return ['d1','d2'].map(deviceId=>({kind:'videoinput',deviceId,label:'private '+deviceId}));},
  async getUserMedia(){if(deferred)return deferred.promise;return make();}
 }}});
 const source=(await fs.readFile(new URL('../web/rig.mjs',import.meta.url),'utf8')).replace(/from '\/([^']+)'/g,(_m,p)=>"from '"+new URL('../'+p,import.meta.url).href+"'");
 await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 await get('discover').click();assert.match(get('status').textContent,/2 Videogeräte/);assert.equal(opened[0].readyState,'ended');
 const sels=get('choices').children.map(x=>x.children[0]);sels[1].value='d1';await get('run').click();assert.match(get('status').textContent,/unterschiedliche/);sels[1].value='d2';
 const run=get('run').click();await new Promise(r=>setTimeout(r,100));assert.equal(opened.filter(t=>t.readyState==='live').length,2);await run;
 assert.match(get('status').textContent,/Alle ausgewählten Streams/);assert.equal(get('save').disabled,false);assert.ok(opened.every(t=>t.readyState==='ended'));
 // User cancels while permission dialog pending; late resolution releases stream.
 let resolve;deferred={promise:new Promise(r=>{resolve=r;})};
 const discover=get('discover').click();await get('cancel').click();const late=make();resolve(late);await discover;assert.ok(opened.every(t=>t.readyState==='ended'));assert.match(get('status').textContent,/gestoppt/);
});
