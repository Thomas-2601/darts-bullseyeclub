import {latestLabSessions,labTargetReport} from './performance-lab.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
import {field} from './darts.mjs';
const key=(...x)=>JSON.stringify(x);
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const pct=(n,d)=>d?100*n/d:null;
// Latest revision only; never mix sources, setups, calibrations or different target fields.
export function labTrendSeries(history,{playerId,source,boardId,calibrationId,equipmentId,target,limit=20}={}){
 target=field(target).field;if(target==='MISS'||!Number.isInteger(limit)||limit<2||limit>100||![playerId,source,boardId,calibrationId,equipmentId].every(v=>typeof v==='string'&&v))throw Error('Ungültiger Trendfilter');
 const sessions=latestLabSessions(history,playerId).filter(s=>s.source!=='demo'&&s.source===source&&s.boardId===boardId&&s.calibrationId===calibrationId&&s.equipmentId===equipmentId&&s.darts.some(d=>d.target===target))
 .sort((a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId)).slice(-limit);
 const points=sessions.map(s=>{
  const r=labTargetReport(s,target),d=s.darts.filter(d=>d.target===target&&d.geometryMatches===true&&d.position&&d.targetPosition),aims=new Set(d.map(x=>key(target,x.targetPosition.x,x.targetPosition.y))),a=aims.size===1?[...aims][0]:null;
  return {sessionId:s.sessionId,revision:s.revision,startedAt:s.startedAt,endedAt:s.endedAt,attempts:r.knownTargets,hits:r.targets[target].hits,hitPct:r.targetHitPct,interval:wilsonInterval(r.targets[target].hits,r.knownTargets),positions:r.positions,aimSamples:d.length,aimPoint:a,errorMm:a?mean(d.map(x=>Math.hypot(x.position.x-x.targetPosition.x,x.position.y-x.targetPosition.y))):null};
 });
 // Compare non-overlapping three-session windows, at least 60 target attempts and 20 per session.
 const last=points.slice(-3),first=points.slice(-6,-3),nonOverlap=[...first,...last].every((p,i,a)=>i===0||a[i-1].endedAt<=p.startedAt);
 const enough=first.length===3&&last.length===3&&nonOverlap&&[...first,...last].every(p=>p.attempts>=20);
 const aggregate=a=>{
  const attempts=a.reduce((n,p)=>n+p.attempts,0),hits=a.reduce((n,p)=>n+p.hits,0),aimSamples=a.reduce((n,p)=>n+p.aimSamples,0),aims=new Set(a.map(p=>p.aimPoint));
  return {attempts,hits,hitPct:pct(hits,attempts),aimSamples,aimPoint:aims.size===1&&!aims.has(null)?[...aims][0]:null,errorMm:aims.size===1&&!aims.has(null)&&a.every(p=>p.aimSamples>=20)?a.reduce((n,p)=>n+p.errorMm*p.aimSamples,0)/aimSamples:null};
 };
 const earlier=aggregate(first),recent=aggregate(last),spatial=enough&&earlier.aimPoint&&earlier.aimPoint===recent.aimPoint&&earlier.errorMm!==null&&recent.errorMm!==null;
 return {points,comparison:{comparable:enough,earlier,recent,hitDelta:enough?recent.hitPct-earlier.hitPct:null,errorDeltaMm:spatial?recent.errorMm-earlier.errorMm:null},notice:'Vergleich der letzten sechs nicht überlappenden Sitzungen. Mindestens 20 Zielwürfe je Sitzung; Distanz zusätzlich 20 gemessene Darts je Sitzung mit demselben Zielpunkt.'};
}
