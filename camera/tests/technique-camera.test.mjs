import test from 'node:test';
import assert from 'node:assert/strict';
import {createTechniqueCamera} from '../src/technique-camera.mjs';
test('auxiliary camera selects only free device, no audio, releases late grants',async()=>{
 class El {constructor(){this.children=[];this.handlers={};this.value='';this.disabled=false;this.textContent='';}replaceChildren(...a){this.children=a;}add(x){this.children.push(x);}addEventListener(k,f){this.handlers[k]=f;}async click(){if(!this.disabled)return this.handlers.click?.();}async play(){}}
 const nodes=new Map(),get=k=>{if(!nodes.has(k))nodes.set(k,new El());return nodes.get(k);};
 globalThis.document={getElementById:get};globalThis.Option=class{constructor(t,v){this.value=v;}};globalThis.window={confirm:()=>true};
 const devices=['a','b','c'].map(deviceId=>({deviceId}));let used=['a','b'],lost=0,stops=0,options,resolve,late=false;
 const track={stop(){stops++;},addEventListener(){}};const stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
 const api=createTechniqueCamera({getDevices:()=>devices,getScoringDevices:()=>used,onLost:()=>lost++,media:()=>({getUserMedia(o){options=o;return late?new Promise(r=>resolve=r):Promise.resolve(stream);}})});
 assert.deepEqual(get('tech-device').children.map(x=>x.value),['','c']);
 get('tech-device').value='c';get('tech-device').handlers.change();await get('tech-connect').click();
 assert.equal(options.audio,false);assert.equal(options.video.deviceId.exact,'c');assert.equal(api.source().i,3);assert.equal(api.source().stream,stream);
 await get('tech-stop').click();assert.equal(stops,1);assert.equal(lost,1);assert.equal(api.device(),'');
 late=true;get('tech-device').value='c';get('tech-device').handlers.change();const running=get('tech-connect').click();await get('tech-stop').click();resolve(stream);await running;assert.equal(stops,2);assert.equal(api.source().stream,null);
});
