import test from 'node:test';
import assert from 'node:assert/strict';
import {calibrateCamera,pixelToBoard} from '../src/calibration.mjs';
import {invert3,boardToPixelFn,buildLookup,compose} from '../src/topview.mjs';

const refs=[{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0},{x:170*Math.sin(36*Math.PI/180),y:-170*Math.cos(36*Math.PI/180)},{x:170*Math.sin(234*Math.PI/180),y:-170*Math.cos(234*Math.PI/180)}];
// künstliche Kamera: Brett leicht schräg und verschoben im 1280x720-Bild
const cam=(X,Y)=>({x:640+X*1.9+Y*0.15,y:360+Y*1.45+X*0.05});
const model=calibrateCamera({cameraId:'t',width:1280,height:720,training:refs.slice(0,5).map(b=>({pixel:cam(b.x,b.y),board:b})),validation:refs.slice(5).map(b=>({pixel:cam(b.x,b.y),board:b}))});

test('Matrix-Umkehr und Rückrechnung Brett -> Pixel stimmen mit pixelToBoard überein',()=>{
 assert.equal(model.passed,true);
 const id=invert3([2,0,1,0,3,2,0,0,1]);
 assert.deepEqual(id.map(v=>Math.round(v*1e9)/1e9+0),[.5,0,-.5,0,1/3,-2/3,0,0,1].map(v=>Math.round(v*1e9)/1e9+0));
 const toPx=boardToPixelFn(model);
 for(const b of [...refs,{x:50,y:-100},{x:-120,y:60}]){
  const p=toPx(b.x,b.y),e=cam(b.x,b.y);
  assert.ok(Math.hypot(p.x-e.x,p.y-e.y)<0.5,JSON.stringify(b));
  const back=pixelToBoard(model,p);assert.ok(Math.hypot(back.x-b.x,back.y-b.y)<0.1);
 }
 assert.throws(()=>invert3([1,2,3,2,4,6,0,0,0]));
 assert.throws(()=>boardToPixelFn({}));
});

test('Draufsicht: die 20 liegt oben, Mitte und Randpunkte landen an der richtigen Stelle',()=>{
 const W=1280,H=720,lk=buildLookup(model,{size:200,radiusMm:200,width:W,height:H});
 // Kamerabild: rot am Pixel der 20-Seite (Brett 0,-130), grün im Bull
 const data=new Uint8ClampedArray(W*H*4);
 const mark=(b,c)=>{const p=cam(b.x,b.y);for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const o=((Math.round(p.y)+dy)*W+Math.round(p.x)+dx)*4;data[o]=c[0];data[o+1]=c[1];data[o+2]=c[2];}};
 mark({x:0,y:-130},[255,0,0]);mark({x:0,y:0},[0,255,0]);mark({x:130,y:0},[0,0,255]);
 const out=new Uint8ClampedArray(200*200*4);compose(out,[lk],[data]);
 const at=(X,Y)=>{const mm=400/200,u=Math.floor(X/mm+100),v=Math.floor(Y/mm+100),o=(v*200+u)*4;return [out[o],out[o+1],out[o+2]];};
 assert.deepEqual(at(0,-130),[255,0,0],'20 oben');
 assert.deepEqual(at(0,0),[0,255,0]);
 assert.deepEqual(at(130,0),[0,0,255],'6 rechts');
 assert.equal(at(190,190)[0],16,'außerhalb: Hintergrund');
});

test('Zwei Kameras werden gemittelt, falsche Anzahl wird abgelehnt',()=>{
 const lk=buildLookup(model,{size:64,radiusMm:200,width:1280,height:720});
 const a=new Uint8ClampedArray(1280*720*4).fill(100),b=new Uint8ClampedArray(1280*720*4).fill(200);
 const out=new Uint8ClampedArray(64*64*4);compose(out,[lk,lk],[a,b]);
 const mid=(32*64+32)*4;assert.equal(out[mid],150);
 assert.throws(()=>compose(out,[lk,lk],[a]));
});
