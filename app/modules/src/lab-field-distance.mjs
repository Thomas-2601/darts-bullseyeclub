// Nominal geometry follows camera-analysis.mjs. No camera calibration is inferred.
import {field} from './darts.mjs';
import {fieldAtPoint} from './camera-analysis.mjs';
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=500&&Math.abs(p.y)<=500;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const pct=(n,d)=>d?100*n/d:null;
const bands={S:[[15.9,99],[107,162]],T:[[99,107]],D:[[162,170]],SB:[[6.35,15.9]],DB:[[0,6.35]]};
/** Abstand in mm zum nächsten Punkt des gültigen Zielfelds, y nach oben. Im Feld 0. Ohne Obergrenze, auch für weite Außenwürfe. */
export const abstandZumFeld=(pos,ziel)=>abstand({x:pos.x,y:-pos.y},field(ziel));
// Minimum Euclidean distance to the closure of an ideal scoring region, not to a wire.
export function distanceToField(position,target){
 const f=field(target);if(f.field==='MISS'||!point(position))throw Error('Ungültiger Zielbereich oder Punkt');
 return abstand(position,f);
}
function abstand(position,f){
 const r=Math.hypot(position.x,position.y);
 if(f.segment===25){const [lo,hi]=bands[f.field][0];return Math.abs(r-clamp(r,lo,hi));}
 const axis=order.indexOf(f.segment)*Math.PI/10,delta=wrap(Math.atan2(position.x,-position.y)-axis);
 const gap=Math.max(0,Math.abs(delta)-Math.PI/20);
 // nearest permitted angle; along that ray the closest radius is the orthogonal projection, clamped to band.
 return Math.min(...bands[f.field[0]].map(([lo,hi])=>{
  const u=clamp(r*Math.cos(gap),lo,hi);
  return Math.hypot(r-u*Math.cos(gap),u*Math.sin(gap));
 }));
}
export function labFieldDistance(session,target,{zoomMm=40}={}){
 target=field(target).field;
 if(target==='MISS'||![20,40,80].includes(zoomMm)||!Array.isArray(session?.darts))throw Error('Ungültige Zielfeldanalyse');
 const darts=session.darts.filter(d=>d.target===target);
 const misses=darts.filter(d=>d.hit!==target);
 const measured=darts.filter(d=>point(d.position)&&d.geometryMatches===true&&fieldAtPoint(d.position)===d.hit);
 const missDistances=measured.filter(d=>d.hit!==target).map(d=>distanceToField(d.position,target));
 const bins=[{label:'0–2 mm',max:2,count:0},{label:'>2–5 mm',max:5,count:0},{label:'>5–10 mm',max:10,count:0},{label:'>10 mm',max:null,count:0}];
 for(const d of missDistances)bins[Math.min(3,bins.findIndex(b=>b.max===null||d<=b.max+1e-9))].count++;
 // Never infer an aim from the scoring field. Show coordinates only from one explicit, valid common aim.
 const aimed=measured.filter(d=>point(d.targetPosition)&&fieldAtPoint(d.targetPosition)===target);
 const keys=new Set(aimed.map(d=>JSON.stringify([d.targetPosition.x,d.targetPosition.y])));
 const plot=keys.size===1?aimed.map(d=>({dx:d.position.x-d.targetPosition.x,dy:d.position.y-d.targetPosition.y,hit:d.hit===target})):[]; 
 const visible=plot.filter(p=>Math.abs(p.dx)<=zoomMm&&Math.abs(p.dy)<=zoomMm);
 const aimPoint=keys.size===1?{...aimed[0].targetPosition}:null;
 const completePlot=plot.length===darts.length&&plot.length>0;
 return {target,sessionId:session.sessionId,revision:session.revision,source:session.source,boardId:session.boardId,calibrationId:session.calibrationId,equipmentId:session.equipmentId,attempts:darts.length,misses:misses.length,
  measured:measured.length,measuredMisses:missDistances.length,unmeasuredMisses:misses.length-missDistances.length,
  meanMissDistanceMm:mean(missDistances),nearMisses:bins[0].count+bins[1].count,nearMissPct:pct(bins[0].count+bins[1].count,missDistances.length),bins,
  zoom:{rangeMm:zoomMm,aimPoint,points:plot,visible,outside:plot.length-visible.length,missing:darts.length-aimed.length,multipleAims:keys.size>1,complete:completePlot},
  note:'Abstand zum nächsten Punkt des idealisierten Zielfelds, nicht zum Draht oder Zielpunkt. Quoten nur für lokalisierte Fehlwürfe; fehlende oder widersprüchliche Positionen bleiben ausgeschlossen.'};
}
