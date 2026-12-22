import {performanceCenter,selectPerformanceLegs} from './performance.mjs';
import {calendarDay,shiftDay,completedTraining} from './player-history.mjs';
import {cameraReport,captureGroups} from './camera-analysis.mjs';
import {standings,divisionNames,seasonSummary} from './career.mjs';

export const DEFAULT_GOALS=Object.freeze({average:50,checkout:20,trainingDarts:300});
export function normalizeGoals(g=DEFAULT_GOALS){
 if(!g||typeof g!=='object'||Array.isArray(g))throw new TypeError('Ungültige Ziele');
 const limits={average:[1,180],checkout:[1,100],trainingDarts:[1,100000]};
 return Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>{
  const n=g[k];if(!Number.isInteger(n)||n<lo||n>hi)throw new RangeError('Ungültiges Ziel: '+k);return [k,n];
 }));
}
const windowOf=(day,days,offset=0)=>({fromDay:shiftDay(day,1-days-offset),toDay:shiftDay(day,-offset)});
const ratio=(a,b)=>b?100*a/b:null;
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:null;};
// Comparable 501 double-out cohort; new record metadata enables a strict straight-in filter.
export function levelCenter(data,{playerId,asOf,timeZone='Europe/Berlin',days=30,goals=DEFAULT_GOALS}={}){
 if(![7,30,90].includes(days))throw new RangeError('Zeitraum: 7, 30 oder 90 Tage');
 const g=normalizeGoals(goals),today=calendarDay(asOf,timeZone),opts={playerId,asOf,timeZone,mode:501,outRule:'double'};
 const all=selectPerformanceLegs(data.legs??[],opts);
 // Missing In-Rule is not assumed to be straight-in.
 const legs=all.filter(x=>x.leg.inRule==='straight').map(x=>x.leg);
 const window=windowOf(today,days),previousWindow=windowOf(today,days,days);
 const period=w=>{
  const p=performanceCenter(legs,{...opts,...w}),m=p.metrics;
  const rows=selectPerformanceLegs(legs,{...opts,...w});
  const perLeg=rows.filter(x=>x.visits.length&&x.visits.every(v=>v.dartsThrown!=null)).map(x=>3*x.visits.reduce((s,v)=>s+v.scoredPoints,0)/x.visits.reduce((s,v)=>s+v.dartsThrown,0));
  const training=completedTraining(data.training??[],opts).filter(x=>x.day>=w.fromDay&&x.day<=w.toDay);
  return {...w,legs:m.legs.value,darts:m.knownDarts.value,average:m.average3.value,first9:m.first9.value,first9Legs:m.first9Legs.value,checkout:m.checkoutPct.value,checkoutAttempts:m.checkoutAttempts.value,checkoutCoverage:m.checkoutCoverage.value,doublePct:m.doublePct.value,doubleAttempts:m.doubleAttempts.value,
   trainingDarts:training.reduce((s,x)=>s+x.result.darts,0),trainingSessions:training.length,trainingDays:new Set(training.map(x=>x.day)).size,legMedian:med(perLeg),legMin:perLeg.length?Math.min(...perLeg):null,legMax:perLeg.length?Math.max(...perLeg):null,scorableLegs:perLeg.length,
   fullVisitSD:m.fullVisitSD.value,fullVisits:m.fullVisits.value,finishablePct:m.finishableVisitPct.value,finishableVisits:m.finishableVisits.value};
 };
 const current=period(window),previous=period(previousWindow);
 // Thresholds are product heuristics, not statistical significance.
 const enough=(key,p)=>key==='average'?p.legs>=5&&p.darts>=90:key==='checkout'?p.checkoutAttempts>=20:true;
 const items=Object.keys(g).map(key=>({key,target:g[key],actual:current[key],sample:key==='average'?current.darts:key==='checkout'?current.checkoutAttempts:current.trainingSessions,
  state:current[key]==null||!enough(key,current)?'insufficient':current[key]>=g[key]?'achieved':'in-progress',
  delta:current[key]!=null&&previous[key]!=null&&enough(key,current)&&enough(key,previous)?current[key]-previous[key]:null}));
 return {playerId,days,rule:'501 straight-in / double-out',current,previous,goals:items,excludedUnknownInRule:all.filter(x=>x.leg.inRule==null).length,excludedOtherInRule:all.filter(x=>x.leg.inRule!=null&&x.leg.inRule!=='straight').length};
}
// Same player, board, calibration and target; no synthetic sample comparisons.
export function cameraProgress(records,{playerId,asOf,timeZone='Europe/Berlin',days=30}={}){
 if(![7,30,90].includes(days))throw new RangeError('Zeitraum');
 const today=calendarDay(asOf,timeZone),current=windowOf(today,days),previous=windowOf(today,days,days);
 const real=records.filter(r=>r.playerId===playerId&&r.source!=='demo'&&Date.parse(r.date)<=Date.parse(asOf));
 const filter=w=>real.filter(r=>{const day=calendarDay(r.date,timeZone);return day>=w.fromDay&&day<=w.toDay;});
 const a=filter(current),b=filter(previous),periodRecords=new Set([...a,...b]);
 return captureGroups(real,playerId).flatMap(group=>{
  const subset=real.filter(r=>JSON.stringify([r.source,r.boardId,r.calibrationId])===group.key);
  return [...new Set(subset.map(r=>r.target).filter(Boolean))].sort().map(target=>{
   const opts={playerId,group:group.key,target},c=cameraReport(a,opts),p=cameraReport(b,opts);
   const compact=r=>({count:r.count,knownTargets:r.knownTargets,targetHitPct:r.targetHitPct,positions:r.positions,knownTargetPoints:r.knownTargetPoints,meanErrorMm:r.meanErrorMm,dispersionRmsMm:r.dispersionRmsMm});
   // Distances additionally require identical explicit aim points across both periods.
   const targetPoints=new Set(subset.filter(r=>r.target===target&&r.geometryMatches&&r.targetPosition&&periodRecords.has(r)).map(r=>JSON.stringify(r.targetPosition)));
   const comparable=c.knownTargetPoints>=10&&p.knownTargetPoints>=10&&targetPoints.size===1;
   return {group,target,current:compact(c),previous:compact(p),hitDelta:c.knownTargets>=10&&p.knownTargets>=10?c.targetHitPct-p.targetHitPct:null,errorDeltaMm:comparable?c.meanErrorMm-p.meanErrorMm:null,dispersionDeltaMm:comparable?c.dispersionRmsMm-p.dispersionRmsMm:null};
  });
 });
}
export function careerCenter(competitions,{playerId,asOf}={}){
 if(typeof playerId!=='string'||!Number.isFinite(Date.parse(asOf)))throw new TypeError('playerId/asOf');
 const seen=new Set(),seasons=[],cups=[];
 for(const raw of competitions.filter(c=>c.playerId===playerId)){
  if(seen.has(raw.id))throw Error('Doppelter Wettbewerb');seen.add(raw.id);
  const c={...raw,fixtures:raw.fixtures.map(f=>f.result&&Date.parse(f.result.endedAt)>Date.parse(asOf)?{...f,result:null}:f)};
  const own=c.fixtures.filter(f=>f.home===playerId||f.away===playerId),played=own.filter(f=>f.result);
  const wins=played.filter(f=>f.result.winnerId===playerId).length,remaining=own.length-played.length;
  const base={id:c.id,played:played.length,wins,losses:played.length-wins,remaining,winPct:ratio(wins,played.length)};
  if(c.type==='league'){
   const s=seasonSummary(c),r=standings(c).find(x=>x.id===playerId);
   seasons.push({...base,seasonNo:c.seasonNo,division:c.division,divisionName:divisionNames(c)[c.division-1],complete:s.complete,rank:played.length||s.complete?s.rank:null,movement:s.movement,points:r.points,legDiff:r.legDiff,maximumPoints:r.points+2*remaining,title:s.complete&&s.rank===1});
  }else if(c.type==='cup'){
   const complete=c.champion!=null&&c.fixtures.every(f=>f.result);
   cups.push({...base,title:c.title??'Pokal',complete,won:complete&&c.champion===playerId});
  }
 }
 return {seasons:seasons.sort((a,b)=>b.seasonNo-a.seasonNo),cups,totals:{completedSeasons:seasons.filter(s=>s.complete).length,promotions:seasons.filter(s=>s.movement==='promoted').length,relegations:seasons.filter(s=>s.movement==='relegated').length,titles:seasons.filter(s=>s.title).length+cups.filter(c=>c.won).length,wins:[...seasons,...cups].reduce((s,c)=>s+c.wins,0),played:[...seasons,...cups].reduce((s,c)=>s+c.played,0)}};
}
