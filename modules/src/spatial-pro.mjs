// Spatial diagnostics only from measured coordinates, distinct from scores.
import {labTargetReport} from './performance-lab.mjs';
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const key=(...v)=>JSON.stringify(v);
const valid=d=>d.geometryMatches===true&&d.position!=null;
const aim=d=>d.targetPosition?key(d.target,d.targetPosition.x,d.targetPosition.y):null;
export function spatialDensity(session,target,{binMm=10}={}){
 if(![5,10,20].includes(binMm))throw Error('Raster 5/10/20 mm');
 const r=labTargetReport(session,target),bins=new Map();
 for(const p of r.points){
  const x=Math.floor(p.x/binMm)*binMm,y=Math.floor(p.y/binMm)*binMm,k=key(x,y),b=bins.get(k)??{x,y,count:0};
  b.count++;bins.set(k,b);
 }
 const cells=[...bins.values()].sort((a,b)=>a.y-b.y||a.x-b.x);
 return {binMm,total:r.positions,cells,maxCount:Math.max(0,...cells.map(c=>c.count)),outsidePlot:r.outsidePlot};
}
export function spatialSpread(session,target){
 const points=session.darts.filter(d=>d.target===target&&valid(d)&&d.targetPosition);
 const keys=new Set(points.map(aim));
 if(points.length<10||keys.size!==1)return {sample:points.length,comparable:false,majorRmsMm:null,minorRmsMm:null,angleDeg:null,biasXmm:null,biasYmm:null};
 const residual=points.map(d=>({x:d.position.x-d.targetPosition.x,y:d.position.y-d.targetPosition.y}));
 const x=mean(residual.map(p=>p.x)),y=mean(residual.map(p=>p.y));
 const xx=mean(residual.map(p=>(p.x-x)**2)),yy=mean(residual.map(p=>(p.y-y)**2)),xy=mean(residual.map(p=>(p.x-x)*(p.y-y)));
 const discriminant=Math.hypot(xx-yy,2*xy),major=Math.sqrt(Math.max(0,(xx+yy+discriminant)/2)),minor=Math.sqrt(Math.max(0,(xx+yy-discriminant)/2));
 return {sample:points.length,comparable:true,majorRmsMm:major,minorRmsMm:minor,angleDeg:discriminant>1e-10?Math.atan2(2*xy,xx-yy)*90/Math.PI:null,biasXmm:x,biasYmm:y,aimPoint:points[0].targetPosition};
}
// Wilson intervals are descriptive under independent Bernoulli assumptions;
// serial dependence (throws in visits) may make these too narrow.
export function wilsonInterval(hits,n){
 if(!Number.isInteger(hits)||!Number.isInteger(n)||hits<0||hits>n)throw Error('Ungültige Stichprobe');
 if(!n)return null;
 const z=1.959963984540054,p=hits/n,den=1+z*z/n,mid=(p+z*z/(2*n))/den,half=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/den;
 return {low:100*Math.max(0,mid-half),high:100*Math.min(1,mid+half)};
}
export function compareLabSessions(previous,current,target){
 if(!previous||!current||previous.playerId!==current.playerId||previous.source!==current.source||previous.boardId!==current.boardId||previous.calibrationId!==current.calibrationId||previous.equipmentId!==current.equipmentId||previous.sessionId===current.sessionId||previous.endedAt>current.startedAt)throw Error('Vergleich benötigt zwei nicht überlappende Sitzungen desselben Spielers, Boards, Kalibrierung und Setups');
 const a=labTargetReport(previous,target),b=labTargetReport(current,target);
 const spatial=s=>s.darts.filter(d=>d.target===target&&valid(d)&&d.targetPosition);
 const pa=spatial(previous),pb=spatial(current),aims=new Set([...pa,...pb].map(aim));
 const hitComparable=a.knownTargets>=20&&b.knownTargets>=20,spatialComparable=pa.length>=20&&pb.length>=20&&aims.size===1;
 const compact=r=>({count:r.knownTargets,hitPct:r.targetHitPct,interval:wilsonInterval(r.targets[target]?.hits??0,r.knownTargets),meanErrorMm:r.meanErrorMm,groupingMm:r.grouping.meanDiameterMm,groups:r.grouping.visits});
 return {previous:compact(a),current:compact(b),target,hitDelta:hitComparable?b.targetHitPct-a.targetHitPct:null,errorDeltaMm:spatialComparable?b.meanErrorMm-a.meanErrorMm:null,
  groupingDeltaMm:spatialComparable&&a.grouping.visits>=5&&b.grouping.visits>=5?b.grouping.meanDiameterMm-a.grouping.meanDiameterMm:null};
}
