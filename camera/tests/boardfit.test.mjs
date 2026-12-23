import test from 'node:test';
import assert from 'node:assert/strict';
import {fitBoard,refPixels,pickRotation,classify,CLASS} from '../src/boardfit.mjs';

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
// schräge, gedrehte Kamera (Board um 40° gedreht, stark geneigt, Perspektive)
const ang=40*Math.PI/180;
const toPix=(X,Y)=>{
 const vx=Math.cos(ang)*X-Math.sin(ang)*Y,vy=Math.sin(ang)*X+Math.cos(ang)*Y;
 const w=1+0.0004*vy;return {x:700+1.7*vx/w,y:380+1.7*0.6*vy/w};
};
function render(W,H){
 const img=new Uint8ClampedArray(W*H*4);
 for(let i=0;i<W*H;i++){img[i*4]=120;img[i*4+1]=125;img[i*4+2]=118;img[i*4+3]=255;}
 for(let Y=-205;Y<=205;Y+=0.18)for(let X=-205;X<=205;X+=0.18){const p=toPix(X,Y),x=Math.round(p.x),y=Math.round(p.y);if(x<0||y<0||x>=W||y>=H)continue;const c=color(X,Y),o=(y*W+x)*4;img[o]=c[0];img[o+1]=c[1];img[o+2]=c[2];}
 return img;
}
const REFS=[{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0}];

test('Farbklassen: Rot, Grün, Schwarz, Creme',()=>{
 assert.equal(classify(200,30,30),CLASS.R);assert.equal(classify(254,155,121),CLASS.R);
 assert.equal(classify(30,150,60),CLASS.G);assert.equal(classify(95,187,126),CLASS.G);
 assert.equal(classify(20,20,20),CLASS.K);assert.equal(classify(255,254,237),CLASS.C);
});

test('Boardfit findet Lage und Perspektive eines gedrehten, geneigten Boards ohne Hilfe',()=>{
 const W=1280,H=720,img=render(W,H),fit=fitBoard(img,W,H);
 assert.equal(fit.status,'suggestion',fit.reason);
 const truth=toPix(0,-170),k=pickRotation(fit,truth),px=refPixels(fit,REFS,k);
 REFS.forEach((r,i)=>{const t=toPix(r.x,r.y);assert.ok(Math.hypot(px[i].x-t.x,px[i].y-t.y)<7,'Punkt '+i+' '+JSON.stringify(px[i])+' vs '+JSON.stringify(t));});
});

test('Boardfit meldet ein Bild ohne Board ehrlich als nicht gefunden',()=>{
 const W=640,H=360,img=new Uint8ClampedArray(W*H*4).fill(90);
 assert.equal(fitBoard(img,W,H).status,'none');
 assert.throws(()=>fitBoard(new Uint8ClampedArray(10),W,H));
});

test('Boardfit findet den Bull auch mit überbelichtetem, hellem Kern',()=>{
 const W=1280,H=720,img=render(W,H);
 // Kern des Bull (innerer Ring) hell/rosa statt rot, wie bei überbelichteten Kameras
 for(let Y=-8;Y<=8;Y+=0.1)for(let X=-8;X<=8;X+=0.1){if(Math.hypot(X,Y)>6.35)continue;const p=toPix(X,Y),x=Math.round(p.x),y=Math.round(p.y),o=(y*W+x)*4;img[o]=234;img[o+1]=191;img[o+2]=187;}
 const fit=fitBoard(img,W,H);
 assert.equal(fit.status,'suggestion',fit.reason);
 const t0=toPix(0,0);assert.ok(Math.hypot(fit.bull.x-t0.x,fit.bull.y-t0.y)<4);
});
