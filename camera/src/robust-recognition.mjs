// Experimental detection: compensate only small global exposure shifts; never auto-score.
import {detectNewLine,pca} from './detect.mjs';
import {fuseObservations} from './fusion.mjs';
import {assessScene,frameDifference} from './scene-state.mjs';
const clamp=v=>Math.max(0,Math.min(255,v));
const MAX_OFFSET=12, MAX_DRIFT=3;
function medianDelta(a,b){
 const h=new Uint32Array(511);
 for(let i=0;i<a.length;i++)h[b[i]-a[i]+255]++;
 let n=0;for(let i=0;i<h.length;i++){n+=h[i];if(n>=a.length/2)return i-255;}return 0;
}
function segments(mask,w,h){
 const q=new Int32Array(mask.length),out=[];
 for(let i=0;i<mask.length;i++)if(mask[i]){
  let tail=1,head=0;q[0]=i;mask[i]=0;const points=[];
  while(head<tail){
   const v=q[head++],x=v%w,y=Math.floor(v/w);points.push({x,y});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w||Y>=h)continue;const k=Y*w+X;if(mask[k]){mask[k]=0;q[tail++]=k;}}
  }
  if(points.length>=20)out.push(points);
 }return out;
}
function joinFragments(mask,w,h){
 const parts=segments(mask,w,h);if(parts.length!==2)return null;
 const lines=parts.map(pca);
 if(lines.some(l=>l.length<12||l.elongation<4||l.widthRms>1.8))return null;
 const combined=pca(parts.flat());if(combined.length<18||combined.elongation<7||combined.widthRms>1.6)return null;
 const dx=(combined.b.x-combined.a.x)/combined.length,dy=(combined.b.y-combined.a.y)/combined.length;
 const intervals=lines.map(l=>{
  const ux=(l.b.x-l.a.x)/l.length,uy=(l.b.y-l.a.y)/l.length;
  if(Math.abs(ux*dx+uy*dy)<Math.cos(6*Math.PI/180))return null;
  const a=l.a.x*dx+l.a.y*dy,b=l.b.x*dx+l.b.y*dy;
  return [Math.min(a,b),Math.max(a,b)];
 }).sort((a,b)=>(a?.[0]??0)-(b?.[0]??0));
 if(intervals.some(x=>x===null))return null;
 const gap=intervals[1][0]-intervals[0][1];
 if(gap<0||gap>12)return null;
 return {...combined,gapPx:gap,fragments:2};
}
export function detectRobustLine(before,after,settled){
 // Validation with the shared frame checks, including range and compatible sizes.
 frameDifference(before,after);frameDifference(before,settled);
 const a=before.data,b=after.data,c=settled.data,n=a.length,w=before.width,h=before.height;
 const d1=medianDelta(a,b),d2=medianDelta(a,c);
 const diagnostics={exposureOffsets:[d1,d2],oppositePolarityPixels:0,fragmented:false};
 const fail=reason=>({ok:false,reason,line:null,diagnostics});
 if(Math.abs(d1)>MAX_OFFSET||Math.abs(d2)>MAX_OFFSET)return fail('exposure-shift');
 if(Math.abs(d1-d2)>MAX_DRIFT)return fail('exposure-drift');
 const nb=new Uint8Array(n),nc=new Uint8Array(n),mask=new Uint8Array(n);
 let clipped=0,opposite=0,changed=0;
 for(let i=0;i<n;i++){
  // Correction would be ambiguous in newly saturated pixels.
  if((d1!==0&&((b[i]===255&&d1>0)||(b[i]===0&&d1<0)))||(d2!==0&&((c[i]===255&&d2>0)||(c[i]===0&&d2<0))))clipped++;
  nb[i]=clamp(b[i]-d1);nc[i]=clamp(c[i]-d2);
  const x=nb[i]-a[i],y=nc[i]-a[i];
  if(Math.abs(x)>=24&&Math.abs(y)>=24){
   if(Math.sign(x)!==Math.sign(y))opposite++;
   else{mask[i]=1;changed++;}
  }
 }
 diagnostics.oppositePolarityPixels=opposite;diagnostics.clippedFraction=clipped/n;
 if(clipped/n>.02)return fail('exposure-clipping');
 if(opposite>Math.max(3,changed*.02))return fail('opposite-polarity');
 const r=detectNewLine(before,{width:w,height:h,data:nb},{width:w,height:h,data:nc});
 if(r.reason==='multiple-components'){
  const joined=joinFragments(mask,w,h);
  if(joined)return {...r,ok:true,reason:null,line:joined,diagnostics:{...diagnostics,fragmented:true}};
 }
 return {...r,diagnostics};
}
export function recognizeRobust(views,{requireThree=false}={}){
 const obs=views.map(v=>{
  if(v.before?.width!==v.calibration?.width||v.before?.height!==v.calibration?.height)throw Error('Bildgröße anders als Kalibrierung');
  return {cameraId:v.cameraId,calibration:v.calibration,detection:detectRobustLine(v.before,v.after,v.settled)};
 });
 const r=fuseObservations(obs,{minCameras:requireThree?3:2}),details=obs.map(o=>({cameraId:o.cameraId,ok:o.detection.ok,reason:o.detection.reason,...o.detection.diagnostics}));
 // A potentially occluded shaft is useful for review, not for confirmed coordinate measurement.
 const fragmented=details.some(d=>d.fragmented);
 return {...r,...(fragmented&&r.status==='proposal'?{status:'review',reason:'fragmented-shaft'}:{}),detector:'experimental-v1',details};
}
export function assessRobustScene(views,options={}){
 const scene=assessScene(views,options);
 // Preserve original motion/removal/empty vetoes. No exposure compensation in empty-board decisions.
 if(scene.kind!=='candidate')return scene;
 const report=recognizeRobust(views,options);
 const onlyUnchanged=report.details.every(d=>d.reason==='no-change');
 return {...scene,kind:onlyUnchanged?'unchanged':'candidate',report:onlyUnchanged?null:report};
}
