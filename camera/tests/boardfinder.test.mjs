import test from 'node:test';
import assert from 'node:assert/strict';
import {findBoard,fitEllipse,pixelFromEllipse,thetaFromPoint,estimateTheta,refineFromRing} from '../src/boardfinder.mjs';

const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
// Farbe des Boards an Position (mm, y nach unten, 20 oben)
function color(X,Y){
 const r=Math.hypot(X,Y);
 if(r>200)return [40,40,44];
 if(r>170)return [15,15,15];
 if(r<=6.35)return [200,30,30];
 if(r<=15.9)return [30,150,60];
 const a=((Math.atan2(X,-Y)*180/Math.PI)+360+9)%360,i=Math.floor(a/18)%20,even=i%2===0;
 if((r>=99&&r<=107)||r>=162)return even?[200,30,30]:[30,150,60];
 return even?[20,20,20]:[225,215,185];
}
// projektive Kamera Brett -> Pixel
const P={a:1.9,b:0.15,c:640,d:0.05,e:1.45,f:360,g:0.00012,h:-0.00025};
const toPix=(X,Y)=>{const w=P.g*X+P.h*Y+1;return {x:(P.a*X+P.b*Y+P.c)/w,y:(P.d*X+P.e*Y+P.f)/w};};
function render(W,H){
 const img=new Uint8ClampedArray(W*H*4);
 // Rückabbildung per Suche über Brett-Raster (Vorwärts-Splat dicht genug)
 for(let i=0;i<W*H;i++){img[i*4]=30;img[i*4+1]=45;img[i*4+2]=40;img[i*4+3]=255;}
 for(let Y=-205;Y<=205;Y+=0.15)for(let X=-205;X<=205;X+=0.15){
  const p=toPix(X,Y),x=Math.round(p.x),y=Math.round(p.y);
  if(x<0||y<0||x>=W||y>=H)continue;
  const c=color(X,Y),o=(y*W+x)*4;img[o]=c[0];img[o+1]=c[1];img[o+2]=c[2];
 }
 return img;
}

test('Ellipsen-Anpassung findet Mittelpunkt und Achsen',()=>{
 const pts=[];for(let i=0;i<60;i++){const t=i/60*2*Math.PI;pts.push({x:300+200*Math.cos(t)*Math.cos(.5)-120*Math.sin(t)*Math.sin(.5),y:200+200*Math.cos(t)*Math.sin(.5)+120*Math.sin(t)*Math.cos(.5)});}
 const f=fitEllipse(pts);
 assert.ok(Math.hypot(f.c.x-300,f.c.y-200)<0.01);
 assert.ok(Math.abs(Math.max(...f.axes)-200)<0.1&&Math.abs(Math.min(...f.axes)-120)<0.1);
 assert.equal(fitEllipse(pts.slice(0,5)),null);
});

test('Boardfinder: Mitte und Außenring im (projektiv verzerrten) Testbild nah an der Wahrheit',()=>{
 const W=1280,H=720,img=render(W,H),f=findBoard(img,W,H);
 assert.equal(f.status,'suggestion',f.reason);
 const truth=toPix(0,0);
 assert.ok(Math.hypot(f.center.x-truth.x,f.center.y-truth.y)<15,'Ellipsenmitte');
 assert.ok(f.bull&&Math.hypot(f.bull.x-truth.x,f.bull.y-truth.y)<3,'Bull '+JSON.stringify(f.bull));
 const th=thetaFromPoint(f,toPix(0,-170));
 // Vorschlag für 20 (oben), 6, 3, 11 am Außenring gegen echte Pixel
 for(const [X,Y] of [[0,-170],[170,0],[0,170],[-170,0]]){
  const s=pixelFromEllipse(f,th,X,Y),t=toPix(X,Y);
  assert.ok(Math.hypot(s.x-t.x,s.y-t.y)<25,`(${X},${Y}) ${JSON.stringify(s)} vs ${JSON.stringify(t)}`);
 }
 assert.ok(f.confidence>0.5);
});

test('Feine Drehung aus dem Doppelring: die 20 wird ohne Klick getroffen',()=>{
 const W=1280,H=720,img=render(W,H),f=findBoard(img,W,H);
 const up={x:f.center.x,y:f.center.y-100},e=estimateTheta(img,W,H,f,up);
 assert.equal(e.fine,true);
 for(const [X,Y] of [[0,-170],[170,0],[0,170],[-170,0],[100,-137],[-137,-100]]){
  const s=pixelFromEllipse(f,e.theta,X,Y),t=toPix(X,Y);
  assert.ok(Math.hypot(s.x-t.x,s.y-t.y)<16,'('+X+','+Y+') '+JSON.stringify(s)+' vs '+JSON.stringify(t));
 }
});

test('Ring-Feinanpassung: die sieben Referenzpunkte liegen bis auf wenige Pixel richtig',()=>{
 const W=1280,H=720,img=render(W,H),f=findBoard(img,W,H),e=estimateTheta(img,W,H,f,{x:f.center.x,y:f.center.y-100});
 const refs=[{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0},{x:170*Math.sin(36*Math.PI/180),y:-170*Math.cos(36*Math.PI/180)},{x:170*Math.sin(234*Math.PI/180),y:-170*Math.cos(234*Math.PI/180)}];
 const r=refineFromRing(img,W,H,f,e.theta,refs);
 assert.ok(r,'Feinanpassung');assert.ok(r.count>=14);
 refs.forEach((q,i)=>{const t=toPix(q.x,q.y);assert.ok(Math.hypot(r.pixels[i].x-t.x,r.pixels[i].y-t.y)<3.5,'Punkt '+i+' '+JSON.stringify(r.pixels[i])+' vs '+JSON.stringify(t));});
});

test('Boardfinder meldet leere und unplausible Bilder ehrlich',()=>{
 assert.equal(findBoard(new Uint8ClampedArray(640*480*4).fill(60),640,480).status,'none');
 assert.throws(()=>findBoard(new Uint8ClampedArray(10),640,480));
});
