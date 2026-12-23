// Darts kommen schnell hintereinander (etwa 320 ms = drei Bilder bei 110 ms): jeder muss einzeln erkannt werden.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createEngine} from '../src/livedetect.mjs';
import {makeViews,blank,width,height} from '../tools/synthetic.mjs';
const merge=(a,b)=>({width,height,data:a.data.map((x,i)=>Math.max(x,b.data[i]))});
const feed=(eng,frames,times)=>{const out=[];for(let i=0;i<times;i++){const e=eng.push(frames);if(e)out.push(e);}return out;};
test('Drei Darts im Abstand von drei Bildern werden einzeln erkannt',()=>{
 const darts=[{x:0,y:-103},{x:60,y:-60},{x:-70,y:40}];
 const views=darts.map(p=>makeViews(p));
 const eng=createEngine({cameras:views[0].map(x=>({id:x.cameraId,calibration:x.calibration})),settings:{stableFrames:2}});
 const blanks=[blank(),blank(),blank()];
 feed(eng,blanks,4);
 let acc=blanks;
 const events=[];
 darts.forEach((_,k)=>{
  const shown=views[k].map((v,i)=>k===0?v.after:merge(acc[i],v.after));
  acc=shown;
  events.push(...feed(eng,shown,3+2)); // Dart landet, danach drei Bilder Abstand bis zum nächsten
 });
 const darts_=events.filter(e=>e.type==='dart');
 assert.equal(darts_.length,3,'alle drei Darts müssen einzeln kommen: '+JSON.stringify(events.map(e=>e.type)));
 darts_.forEach((e,k)=>assert.ok(Math.hypot(e.position.x-darts[k].x,e.position.y-darts[k].y)<3,"Dart "+k+": "+JSON.stringify(e.position)));
});
