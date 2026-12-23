// Laufende Dart-Erkennung aus mehreren kalibrierten Kameras (reine Logik, ohne Browser).
// Ablauf je Bildsatz: Bewegung abwarten, bis alle Kameras ruhig sind, dann das ruhige Bild mit dem
// Referenzbild vergleichen. Genau ein neues schmales Objekt je Kamera ergibt eine Linie, aus den Linien
// berechnet die bestehende Fusion die Position auf dem Board. Danach ist das ruhige Bild die neue Referenz.
// Eine Hand im Bild (großer Unterschied) wird als Entnehmen gewertet, nie als Wurf.
import {detectNewLine} from './detect.mjs';
import {fuseObservations} from './fusion.mjs';

export const LIVE_DEFAULTS=Object.freeze({
 stableFrames:4,        // so viele ruhige Bildsätze nacheinander, bevor ausgewertet wird
 pixelDiff:12,          // Grauwertunterschied, ab dem ein Pixel als bewegt gilt
 moveFraction:.004,     // Anteil bewegter Pixel (zum Vorbild), ab dem das Bild als unruhig gilt
 dirtyFraction:.0004,   // Mindestanteil veränderter Pixel gegenüber der Referenz, damit überhaupt ausgewertet wird
 broadFraction:.5,     // Ist in allen Kameras so viel anders, war es Beleuchtung, kein Wurf
 handFraction:.03,      // so viel Veränderung gegenüber der Referenz heißt: Hand im Bild
 refDiff:24
});

function fraction(a,b,thr){
 const n=a.length;let c=0;
 for(let i=0;i<n;i++){const d=a[i]-b[i];if(d>=thr||d<=-thr)c++;}
 return c/n;
}
const copy=f=>({width:f.width,height:f.height,data:Uint8Array.from(f.data)});

export function createEngine({cameras,settings={},detector={},fusion={}}){
 if(!Array.isArray(cameras)||cameras.length<2||cameras.length>4)throw Error('Zwei bis vier Kameras nötig');
 const o={...LIVE_DEFAULTS,...settings};
 let ref=null,prev=null,stable=0,handPeak=0,pending=false,n=0,hist=[]; // hist: frühere Zustände des Boards (0, 1, 2 … Darts), der letzte ist ref
 const api={
  get state(){return !ref?'start':pending?(stable===0?'bewegt':'beruhigt sich'):'bereit';},
  reset(){ref=null;prev=null;stable=0;handPeak=0;pending=false;hist=[];},
  // frames: je Kamera {width,height,data} in der Reihenfolge von cameras; liefert ein Ereignis oder null.
  push(frames){
   if(!Array.isArray(frames)||frames.length!==cameras.length)throw Error('Bildsatz passt nicht zu den Kameras');
   frames.forEach((f,i)=>{if(f.width!==cameras[i].calibration.width||f.height!==cameras[i].calibration.height)throw Error('Bildgröße anders als Kalibrierung ('+cameras[i].id+')');});
   if(!ref){ref=frames.map(copy);hist=[ref];prev=frames.map(copy);stable=o.stableFrames;return null;}
   const move=Math.max(...frames.map((f,i)=>fraction(f.data,prev[i].data,o.pixelDiff)));
   prev=frames.map(copy);
   const vs=frames.map((f,i)=>fraction(f.data,ref[i].data,o.refDiff)),vsRef=Math.max(...vs);
   if(move>=o.moveFraction)stable=0;else stable++;
   if(!pending){
    if(vsRef<o.dirtyFraction){handPeak=0;if(stable>=o.stableFrames){ref=frames.map(copy);hist[hist.length-1]=ref;}return null;} // nichts passiert, Beleuchtungsdrift auffangen
    pending=true;stable=0;handPeak=vsRef;return null;
   }
   handPeak=Math.max(handPeak,vsRef);
   if(stable<o.stableFrames)return null;
   pending=false;
   return evaluate(frames,vs);
  }
 };
 function evaluate(cur,vs){
  const base=ref,hand=handPeak;handPeak=0;n++;
  const now=cur.map(copy);
  const push=()=>{ref=now;hist.push(now);if(hist.length>6)hist.shift();};
  if(vs.every(x=>x>=o.broadFraction)){ref=now;hist=[now];return null;} // ganzes Bild anders: Beleuchtung oder Belichtung, kein Wurf
  // Entspricht das Bild einem früheren Zustand, wurden Darts entnommen.
  for(let j=hist.length-2;j>=0;j--){
   if(Math.max(...cur.map((f,i)=>fraction(f.data,hist[j][i].data,o.refDiff)))<o.dirtyFraction*2){const removedCount=hist.length-1-j;hist.length=j+1;hist[j]=now;ref=now;return {type:'removed',n,count:removedCount};}
  }
  if(hand>=o.handFraction){ref=now;hist=[now];return {type:'removed',n,count:null};}
  const obs=cameras.map((c,i)=>{
   let detection;
   try{detection=detectNewLine(base[i],cur[i],cur[i],detector);}catch(e){detection={ok:false,reason:'error',line:null};}
   return {cameraId:c.id,calibration:c.calibration,detection};
  });
  const perCam=obs.map(x=>({id:x.cameraId,reason:x.detection.ok?'linie':x.detection.reason}));
  // Alle Kameras sehen nur Beleuchtungswechsel oder nichts: kein Ereignis.
  if(perCam.every(p=>p.reason==='broad-change'||p.reason==='no-change')){ref=now;hist[hist.length-1]=now;return null;}
  push();
  let r;
  try{r=fuseObservations(obs,fusion);}catch(e){return {type:'review',n,reason:'error',perCam};}
  if(r.position)return {type:'dart',n,field:r.field,position:r.position,status:r.status,nearWire:!!r.nearWire,cameras:r.cameras,guardMm:r.guardMm,residualMm:r.residualMm,spreadMm:r.spreadMm,perCam};
  return {type:'review',n,reason:r.reason,perCam};
 }
 return api;
}
