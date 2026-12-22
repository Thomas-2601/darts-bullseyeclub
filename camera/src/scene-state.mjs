// Local image evidence for the visit workflow; similarity thresholds are experimental.
import {recognize} from './fusion.mjs';
function compatible(frames){
 const f=frames[0];if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<32||f.height<32||f.width>1920||f.height>1080)throw Error('Ungültige Bildgröße');
 if(frames.some(x=>x?.width!==f.width||x.height!==f.height||!(x.data instanceof Uint8Array||x.data instanceof Uint8ClampedArray)||x.data.length!==f.width*f.height))throw Error('Bildformate stimmen nicht überein');
 return f.data.length;
}
export function frameDifference(a,b,threshold=18){
 const n=compatible([a,b]);if(!Number.isFinite(threshold)||threshold<1||threshold>255)throw Error('Ungültiger Schwellwert');
 let changed=0,abs=0;for(let i=0;i<n;i++){const d=Math.abs(a.data[i]-b.data[i]);if(d>=threshold)changed++;abs+=d;}
 return {pixels:n,changed,fraction:changed/n,meanAbs:abs/n};
}
const near=(d)=>d.changed<=Math.max(10,d.pixels*.00015)&&d.meanAbs<=2.5;
export function stablePair(a,b){return near(frameDifference(a,b,12));}
function towardEmpty(empty,before,current){
 const n=compatible([empty,before,current]);let removed=0,added=0;
 for(let i=0;i<n;i++){
  const e=empty.data[i],b=before.data[i],c=current.data[i];
  if(Math.abs(b-c)<24)continue;
  if(Math.abs(e-b)>=24&&Math.abs(e-c)<=12)removed++;
  else if(Math.abs(e-b)<=12&&Math.abs(e-c)>=24)added++;
 }
 return {removed,added};
}
export function assessScene(views,{awaitingRemoval=false,requireThree=false}={}){
 if(!Array.isArray(views)||views.length<2||views.length>4||new Set(views.map(v=>v.cameraId)).size!==views.length)throw Error('Mindestens zwei unterschiedliche Kameras nötig');
 const diagnostics=views.map(v=>{
  compatible([v.empty,v.before,v.after,v.settled]);
  const motion=frameDifference(v.after,v.settled,12),toEmpty=frameDifference(v.empty,v.settled),toBefore=frameDifference(v.before,v.settled);
  const changes=towardEmpty(v.empty,v.before,v.settled);
  return {cameraId:v.cameraId,stable:near(motion),empty:near(toEmpty),unchanged:near(toBefore),motion,toEmpty,toBefore,...changes};
 });
 const result=(kind,report=null)=>({kind,report,diagnostics,autoCommit:false});
 if(diagnostics.some(d=>!d.stable))return result('motion');
 if(diagnostics.every(d=>d.empty)){
  if(awaitingRemoval||diagnostics.some(d=>!d.unchanged))return result('empty-board');
  return result('unchanged');
 }
 if(awaitingRemoval)return result('not-empty');
 if(diagnostics.every(d=>d.unchanged))return result('unchanged');
 // A meaningful change toward the empty reference in any camera may be partial removal.
 // This is a conservative heuristic, not a way to prove a dart was removed.
 if(diagnostics.some(d=>d.removed>=20&&d.removed>=.25*d.added))return result('possible-removal');
 return result('candidate',recognize(views,{fusion:{minCameras:requireThree?3:2}}));
}
