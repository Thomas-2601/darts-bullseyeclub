// Laufende Dart-Erkennung aus mehreren kalibrierten Kameras (reine Logik, ohne Browser).
// Ablauf je Bildsatz: Bewegung abwarten, bis alle Kameras ruhig sind, dann das ruhige Bild mit dem
// Referenzbild vergleichen. Genau ein neues schmales Objekt je Kamera ergibt eine Linie, aus den Linien
// berechnet die bestehende Fusion die Position auf dem Board. Danach ist das ruhige Bild die neue Referenz.
// Eine Hand im Bild (großer Unterschied) wird als Entnehmen gewertet, nie als Wurf.
// Robust gegen echte Kameras: Nur die Boardfläche zählt (Lampenring, Umgebung und Flackern außerhalb werden ausgeblendet),
// Rauschen wird durch 2×2-Mittelung gedämpft, Belichtungsänderungen werden herausgerechnet, und das Warten auf Ruhe hat ein Ende.
import {detectNewLine,detectShafts} from './detect.mjs';
import {boardToPixel} from './board-geometry.mjs';
import {fieldAtPoint,classifyUncertainty} from './fusion.mjs';
import {pixelToBoard} from './calibration.mjs';

export const LIVE_DEFAULTS=Object.freeze({
 stableFrames:2,        // so viele ruhige Bildsätze nacheinander, bevor ausgewertet wird (2 ≈ 220 ms: schnelle Darts im Abstand von 320 ms bleiben getrennt)
 pixelDiff:14,          // Grauwertunterschied (gemittelt), ab dem ein Pixel als bewegt gilt
 moveFraction:.006,     // Anteil bewegter Pixel der Boardfläche, ab dem das Bild als unruhig gilt
 dirtyFraction:.0015,   // Mindestanteil veränderter Pixel gegenüber der Referenz, damit überhaupt ausgewertet wird
 handFraction:.03,      // so viel Veränderung gegenüber der Referenz heißt: Hand im Bild
 broadFraction:.5,      // ist in allen Kameras so viel anders, war es Beleuchtung, kein Wurf
 refDiff:22,
 maxWaitFrames:60,      // ist es so lange nie ruhig, wird trotzdem ausgewertet (mit Hinweis)
 boardRadiusMm:195
});

const copy=f=>({width:f.width,height:f.height,data:Uint8Array.from(f.data)});
// Boardfläche je Kamera: Pixel, die in der Boardebene höchstens boardRadiusMm von der Mitte liegen
function boardMask(cal,r){
 const {width:w,height:h}=cal,m=new Uint8Array(w*h);let n=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  try{const p=pixelToBoard(cal,{x,y});if(Math.hypot(p.x,p.y)<=r){m[y*w+x]=1;n++;}}catch(e){}
 }
 return {m,n};
}
function small(f,mask){ // 2×2-Mittelung, außerhalb der Boardfläche 0
 const w=f.width>>1,h=f.height>>1,out=new Uint8Array(w*h),W=f.width;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=2*y*W+2*x;
  if(!(mask[i]&&mask[i+1]&&mask[i+W]&&mask[i+W+1]))continue;
  out[y*w+x]=(f.data[i]+f.data[i+1]+f.data[i+W]+f.data[i+W+1])>>2;
 }
 return {w,h,data:out};
}
// Anteil der Boardpixel, die sich um mindestens thr unterscheiden; ein gemeinsamer Helligkeitsversatz wird vorher abgezogen
function changed(a,b,thr,area){
 let sum=0,n=0;
 for(let i=0;i<a.data.length;i++){if(a.data[i]===0&&b.data[i]===0)continue;sum+=a.data[i]-b.data[i];n++;}
 const bias=n?sum/n:0;let c=0;
 for(let i=0;i<a.data.length;i++){if(a.data[i]===0&&b.data[i]===0)continue;const d=a.data[i]-b.data[i]-bias;if(d>=thr||d<=-thr)c++;}
 return area?c/area:0;
}

export function createEngine({cameras,settings={},detector={},fusion={}}){
 if(!Array.isArray(cameras)||cameras.length<2||cameras.length>4)throw Error('Zwei bis vier Kameras nötig');
 const o={...LIVE_DEFAULTS,...settings};
 const masks=cameras.map(c=>boardMask(c.calibration,o.boardRadiusMm));
 const areas=masks.map(x=>Math.max(1,Math.round(x.n/4)));
 let ref=null,refS=null,prevS=null,stable=0,handPeak=0,pending=false,waited=0,n=0,hist=[],noise=0;
 const stats={move:0,change:0,noise:0};
 const masked=(f,i)=>{const d=new Uint8Array(f.data.length),m=masks[i].m;for(let k=0;k<d.length;k++)d[k]=m[k]?f.data[k]:0;return {width:f.width,height:f.height,data:d};};
 const api={
  get state(){return !ref?'start':pending?(stable===0?'bewegt':'beruhigt sich'):'bereit';},
  get stats(){return {...stats};},
  reset(){ref=null;prevS=null;refS=null;stable=0;handPeak=0;pending=false;hist=[];waited=0;},
  // frames: je Kamera {width,height,data} in der Reihenfolge von cameras; liefert ein Ereignis oder null.
  push(frames){
   if(!Array.isArray(frames)||frames.length!==cameras.length)throw Error('Bildsatz passt nicht zu den Kameras');
   frames.forEach((f,i)=>{if(f.width!==cameras[i].calibration.width||f.height!==cameras[i].calibration.height)throw Error('Bildgröße anders als Kalibrierung ('+cameras[i].id+')');});
   const cur=frames.map((f,i)=>masked(f,i)),curS=cur.map((f,i)=>small(f,masks[i].m));
   if(!ref){ref=cur;hist=[ref];refS=curS;prevS=curS;stable=o.stableFrames;return null;}
   const move=Math.max(...curS.map((s,i)=>changed(s,prevS[i],o.pixelDiff,areas[i]))),
         vsRef=Math.max(...curS.map((s,i)=>changed(s,refS[i],o.refDiff,areas[i])));
   prevS=curS;stats.move=move;stats.change=vsRef;
   const limit=Math.max(o.moveFraction,noise*3+.002);
   if(move>=limit)stable=0;else{stable++;if(!pending)noise=noise*.9+move*.1;}
   stats.noise=noise;
   if(!pending){
    if(vsRef<o.dirtyFraction){handPeak=0;if(stable>=o.stableFrames){ref=cur;refS=curS;hist[hist.length-1]=ref;}return null;} // nichts passiert, Beleuchtungsdrift auffangen
    pending=true;stable=0;waited=0;handPeak=vsRef;return null;
   }
   handPeak=Math.max(handPeak,vsRef);waited++;
   if(stable<o.stableFrames&&waited<o.maxWaitFrames)return null;
   pending=false;
   return evaluate(cur,curS,vsRef,waited>=o.maxWaitFrames&&stable<o.stableFrames);
  }
 };
 function evaluate(cur,curS,vsRefNow,unruhig){
  const base=ref,hand=handPeak;handPeak=0;n++;
  const push=()=>{ref=cur;refS=curS;hist.push(cur);if(hist.length>6)hist.shift();};
  if(unruhig){ref=cur;refS=curS;hist=[cur];return {type:'review',n,reason:'unstable-or-ambiguous',perCam:cameras.map(c=>({id:c.id,reason:'unruhig'}))};}
  if(vsRefNow>=o.broadFraction*1.0&&hand>=o.broadFraction){ref=cur;refS=curS;hist=[cur];return null;} // ganzes Bild anders: Beleuchtung oder Belichtung, kein Wurf
  // Entspricht das Bild einem früheren Zustand, wurden Darts entnommen.
  for(let j=hist.length-2;j>=0;j--){
   const hs=hist[j].smallCache??(hist[j].smallCache=hist[j].map((f,i)=>small(f,masks[i].m)));
   if(Math.max(...curS.map((s,i)=>changed(s,hs[i],o.refDiff,areas[i])))<o.dirtyFraction*1.5){const count=hist.length-1-j;hist.length=j+1;hist[j]=cur;ref=cur;refS=curS;return {type:'removed',n,count};}
  }
  if(hand>=o.handFraction){ref=cur;refS=curS;hist=[cur];return {type:'removed',n,count:null};}
  const obs=cameras.map((c,i)=>{
   let detection;
   try{ // zuerst der Schaft (Flight und Schaft getrennt, Spitze = Schaftende am Board), sonst die alte Zusammenfassung
    detection=detectShafts(base[i],cur[i],cur[i],{...detector});
    if(!detection.ok&&detection.reason!=='motion'&&detection.reason!=='broad-change'&&detection.reason!=='no-change'){
     for(const R of [5,3,0]){detection=detectNewLine(base[i],cur[i],cur[i],{mergeRadius:R,dominance:.3,multi:true,...detector});if(detection.ok||detection.reason==='motion'||detection.reason==='broad-change'||detection.reason==='no-change')break;}
    }
   }catch(e){detection={ok:false,reason:'error',line:null};}
   return {cameraId:c.id,calibration:c.calibration,detection};
  });
  const perCam=obs.map(x=>({id:x.cameraId,reason:x.detection.ok?'linie':x.detection.reason}));
  // Alle Kameras sehen nur Beleuchtungswechsel oder nichts: kein Ereignis.
  if(perCam.every(p=>p.reason==='broad-change'||p.reason==='no-change')){ref=cur;refS=curS;hist[hist.length-1]=cur;return null;}
  push();
  const found=confirmDarts(obs,cameras,o);
  if(found.error)return {type:'review',n,reason:found.error,perCam};
  if(found.list.length===0)return {type:'review',n,reason:'no-confirmed-dart',perCam};
  const list=found.list.map(d=>({type:'dart',n,field:d.field,position:d.position,status:d.nearWire?'review':'proposal',nearWire:d.nearWire,cameras:d.support,guardMm:d.guardMm,residualMm:d.residualMm,spreadMm:0,perCam}));
  return list.length===1?list[0]:{type:'darts',n,list,perCam};
 }
 return api;
}


// Jeder Dart wird aus einer Kamera abgeleitet, die anderen bestätigen ihn.
// Beide Enden jeder erkannten Linie sind mögliche Tipps. Der echte Tipp liegt auf dem Board und trifft in den anderen
// Kameras eine Linie. Das schwebende Flight-Ende verschiebt sich zwischen den Kameras (Parallaxe) und trifft dort nicht.
function segDist(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;
 let t=L>1e-9?((p.x-a.x)*dx+(p.y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));
 return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));
}
export function confirmDarts(obs,cameras,o={}){
 const tol=o.confirmPx??8,mergeMm=o.mergeMm??4;
 const usable=obs.filter(x=>x.detection?.ok&&x.detection.lines?.length);
 if(usable.length<2)return {error:'too-few-cameras',list:[]};
 const cands=[];
 for(const c of usable){
  for(const line of c.detection.lines){
   let best=null;
   for(const tip of (line.tips??[line.a,line.b])){
    let B;try{B=pixelToBoard(c.calibration,tip);}catch(err){continue;}
    let support=1;
    for(const j of usable){
     if(j===c)continue;
     let P;try{P=boardToPixel(j.calibration,B);}catch(err){continue;}
     if(!Number.isFinite(P.x)||!Number.isFinite(P.y))continue;
     if(j.detection.lines.some(l2=>segDist(P,l2.a,l2.b)<=tol))support++;
    }
    if(!best||support>best.support||(support===best.support&&tip.y>best.tip.y))best={support,B,tip};
   }
   if(best&&best.support>=2)cands.push(best);
  }
 }
 // Gleiche Stelle von mehreren Linien: die mit der meisten Bestätigung behalten
 cands.sort((p,q)=>q.support-p.support);
 const chosen=[];
 for(const cd of cands){
  if(chosen.some(x=>Math.hypot(x.B.x-cd.B.x,x.B.y-cd.B.y)<mergeMm))continue;
  chosen.push(cd);
 }
 const calError=Math.max(...usable.map(x=>x.calibration.validation?.max??3));
 const list=chosen.map(cd=>{
  // Stimmen alle Kameras überein (mindestens drei), ist die Position genau genug für eine enge Drahtgrenze von 2 mm.
  // Sonst gilt die breitere Grenze aus der Kalibrierung. So wird ein gut bestätigter Dart nicht unnötig zur Prüfung.
  const full=usable.length>=3&&cd.support>=usable.length;
  const guard=full?2:Math.min(30,Math.max(3,calError+1));
  const {field,nearWire}=classifyUncertainty(cd.B,guard);
  return {field,position:cd.B,nearWire,support:cd.support,guardMm:guard,residualMm:0};
 });
 return {list};
}
