// Fixed-volume retest. Derived from canonical lab history; no new storage format.
import {field} from './darts.mjs';
import {latestLabSessions,labTargetReport} from './performance-lab.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const keys=['playerId','source','boardId','calibrationId','equipmentId'];
const equal=(a,b)=>keys.every(k=>a[k]===b[k]);
const order=(a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId);
const id=s=>JSON.stringify([s.source,s.boardId,s.sessionId]);
const point=d=>d.targetPosition?JSON.stringify([d.targetPosition.x,d.targetPosition.y]):null;
const full=(s,target,n)=>s.darts.length===n&&s.darts.every((d,i)=>d.target===target&&d.dartNo===i%3+1)&&new Set(s.darts.map(d=>d.visitId)).size===n/3;
const result=(s,target)=>{
 const r=labTargetReport(s,target),hits=s.darts.filter(d=>d.hit===target).length,n=s.darts.length;
 const aim=new Set(s.darts.map(point));
 const measured=s.darts.every(d=>d.position&&d.geometryMatches===true&&d.targetPosition)&&aim.size===1;
 const radii=measured?s.darts.map(d=>Math.hypot(d.position.x-d.targetPosition.x,d.position.y-d.targetPosition.y)).sort((a,b)=>a-b):[];
 return {sessionId:s.sessionId,revision:s.revision,startedAt:s.startedAt,endedAt:s.endedAt,attempts:n,hits,hitPct:100*hits/n,interval:wilsonInterval(hits,n),
 neighborMisses:r.neighborMisses,wrongRing:r.wrongRing,aimPoint:measured?[...aim][0]:null,r50:measured?radii[Math.ceil(n*.5)-1]:null,r90:measured?radii[Math.ceil(n*.9)-1]:null};
};
export function labRetest(history,{reference,target,asOf,allowDemo=false}={}){
 target=field(target).field;
 if(!Array.isArray(history)||!reference?.playerId||target==='MISS'||!Number.isFinite(Date.parse(asOf)))throw Error('Ungültiger Wiederholungstest');
 const time=Date.parse(asOf);
 const sessions=latestLabSessions(history,reference.playerId).filter(s=>equal(s,reference)&&(allowDemo||s.source!=='demo')&&Date.parse(s.endedAt)<=time).sort(order);
 const baseline=sessions.find(s=>id(s)===id(reference));
 const n=baseline?.darts.length??0;
 const plan={target,attempts:[30,60,90].includes(n)?n:30,mode:'segment',options:{target,limit:30},
  instructions:['Gleiches Board, Setup, Kalibrierung und Datenquelle verwenden.','Nur auf dieses Feld zielen; alle Darts einschließlich Fehlwürfe erfassen.','Vollständige Drei-Dart-Aufnahmen; dieselbe Anzahl Darts am nächsten Kalendertag oder später messen.','Für räumliche Kennzahlen denselben expliziten Zielpunkt in Millimetern erfassen.']};
 const out={target,plan,baseline:null,retest:null,comparison:null,skipped:0};
 if(!baseline||![30,60,90].includes(n)||!full(baseline,target,n))return {...out,status:'baseline-required',reason:'Wähle oder importiere eine reine Zielsitzung mit genau 30, 60 oder 90 Darts in vollständigen Aufnahmen.'};
 const seen=new Set();let duplicates=false;
 for(const s of sessions)for(const d of s.darts){if(seen.has(d.id))duplicates=true;seen.add(d.id);}
 if(duplicates||sessions.some((s,i)=>i>0&&s.startedAt<sessions[i-1].endedAt))return {...out,status:'blocked',reason:'Überlappende Sitzungen oder doppelte Wurf-IDs; kein belastbarer Vergleich.'};
 out.baseline=result(baseline,target);
 // UTC calendar dates fixed for deterministic comparison independent of device.
 const later=sessions.filter(s=>id(s)!==id(baseline)&&s.startedAt>=baseline.endedAt&&s.startedAt.slice(0,10)>baseline.endedAt.slice(0,10));
 const candidate=later.find(s=>full(s,target,n));
 out.skipped=candidate?later.indexOf(candidate):later.length;
 if(!candidate)return {...out,status:'waiting',reason:'Noch kein passender Wiederholungstest. Importiere die nächste reine Zielsitzung mit '+n+' Darts.'};
 out.retest=result(candidate,target);
 const a=out.baseline,b=out.retest,spatial=a.aimPoint!==null&&a.aimPoint===b.aimPoint;
 out.comparison={hitDelta:b.hitPct-a.hitPct,neighborDelta:b.neighborMisses-a.neighborMisses,ringDelta:b.wrongRing-a.wrongRing,spatialComparable:spatial,r50Delta:spatial?b.r50-a.r50:null,r90Delta:spatial?b.r90-a.r90:null};
 return {...out,status:'compared',reason:'Erste passende spätere Sitzung, gleiche Anzahl und Rahmenbedingungen. Beobachtete Veränderung, kein Beweis einer Trainingswirkung.'};
}
