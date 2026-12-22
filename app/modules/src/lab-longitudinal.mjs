// Evidence-aware long-term measurement report. Never infer coordinates or target from hit labels.
import {field} from './darts.mjs';
import {latestLabSessions} from './performance-lab.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const COHORT=['source','boardId','calibrationId'];
const mean=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:null;
const pct=(n,d)=>d?100*n/d:null;
const anchorKey=d=>d.targetPosition?JSON.stringify([d.targetPosition.x,d.targetPosition.y]):null;
const positioned=d=>d.geometryMatches===true&&d.position!=null&&d.targetPosition!=null;
const fieldValid=d=>d.geometryMatches!==false;
const quantile=(a,q)=>a.length?a[Math.max(0,Math.ceil(q*a.length)-1)]:null;
const chronological=(a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId);
const sessionKey=s=>JSON.stringify([s.source,s.boardId,s.sessionId]);
function spatial(rows,min=20){
 const valid=rows.filter(positioned),anchors=new Set(valid.map(anchorKey)),sample=valid.length;
 const comparable=rows.length>=min&&sample===rows.length&&anchors.size===1;
 if(!comparable)return {sample,coverage:pct(sample,rows.length),comparable:false,anchor:null,meanErrorMm:null,r50:null,r90:null,biasX:null,biasY:null,centeredRms:null};
 const xy=valid.map(d=>[d.position.x-d.targetPosition.x,d.position.y-d.targetPosition.y]);
 const biasX=mean(xy.map(p=>p[0])),biasY=mean(xy.map(p=>p[1])),radii=xy.map(p=>Math.hypot(...p)).sort((a,b)=>a-b);
 return {sample,coverage:100,comparable:true,anchor:JSON.parse([...anchors][0]),meanErrorMm:mean(radii),r50:quantile(radii,.5),r90:quantile(radii,.9),biasX,biasY,centeredRms:Math.sqrt(mean(xy.map(([x,y])=>(x-biasX)**2+(y-biasY)**2)))};
}
const sameAnchor=(a,b)=>a.comparable&&b.comparable&&JSON.stringify(a.anchor)===JSON.stringify(b.anchor);
function stats(sessions,target,timeZone){
 const targetSessions=sessions.map(s=>({s,darts:s.darts.filter(d=>d.target===target)})).filter(s=>s.darts.length);
 const all=targetSessions.flatMap(s=>s.darts),valid=all.filter(fieldValid),hits=valid.filter(d=>d.hit===target).length;
 const knownDays=new Set(targetSessions.filter(s=>s.darts.some(fieldValid)).map(({s})=>calendarDay(s.endedAt,timeZone)));
 const measuredDays=knownDays.size,usedSessions=targetSessions.filter(s=>s.darts.some(fieldValid)).length;
 const conflicts=all.length-valid.length;
 // Spatial requires every target dart including conflicts to have a consistent measurement.
 return {sessions:usedSessions,days:measuredDays,attempts:valid.length,knownTargetDarts:all.length,conflicts,hits,hitPct:pct(hits,valid.length),interval:wilsonInterval(hits,valid.length),
  adequate:valid.length>=60&&usedSessions>=2&&measuredDays>=2&&valid.length/all.length>=.8,spatial:spatial(all),unknownTargets:sessions.reduce((n,s)=>n+s.darts.filter(d=>!d.target).length,0)};
}
function orderReport(sessions,target){
 const visits=[],excluded={incomplete:0,mixed:0,conflict:0};
 for(const s of sessions){
  const groups=new Map();
  for(const d of s.darts){const a=groups.get(d.visitId)??[];a.push(d);groups.set(d.visitId,a);}
  for(const a of groups.values()){
   if(!a.some(d=>d.target===target))continue;
   if(a.length!==3||!a.every((d,i)=>d.dartNo===i+1)){excluded.incomplete++;continue;}
   if(!a.every(d=>d.target===target)){excluded.mixed++;continue;}
   if(!a.every(fieldValid)){excluded.conflict++;continue;}
   visits.push({session:sessionKey(s),darts:a});
  }
 }
 const sessionCount=new Set(visits.map(v=>v.session)).size,adequate=visits.length>=20&&sessionCount>=2;
 const all=visits.flatMap(v=>v.darts),spatialCohort=adequate&&spatial(all,60).comparable;
 const rows=[0,1,2].map(i=>{
  const ds=visits.map(v=>v.darts[i]),hits=ds.filter(d=>d.hit===target).length;
  return {dartNo:i+1,sample:ds.length,hits,hitPct:pct(hits,ds.length),interval:wilsonInterval(hits,ds.length),spatial:spatialCohort?spatial(ds,20):{...spatial(ds,20),comparable:false,anchor:null,meanErrorMm:null,r50:null,r90:null,biasX:null,biasY:null,centeredRms:null}};
 });
 const transitions=[0,1].flatMap(i=>[true,false].map(previousHit=>{
  const relevant=visits.filter(v=>(v.darts[i].hit===target)===previousHit);
  const hits=relevant.filter(v=>v.darts[i+1].hit===target).length;
  return {from:i+1,to:i+2,previousHit,sample:relevant.length,hits,hitPct:relevant.length>=20&&new Set(relevant.map(v=>v.session)).size>=2?pct(hits,relevant.length):null};
 }));
 const spread=adequate?Math.max(...rows.map(r=>r.hitPct))-Math.min(...rows.map(r=>r.hitPct)):null;
 const min=rows.filter(r=>r.hitPct===Math.min(...rows.map(x=>x.hitPct)));
 const advice=adequate&&spread>=15&&min.length===1?{dartNo:min[0].dartNo,delta:spread,mode:'segment',options:{target,limit:90},note:'30 vollständige Aufnahmen auf dasselbe Zielfeld; den gleichen Messaufbau beibehalten. Schwächster Dart ist eine deskriptive Beobachtung, keine Diagnose.'}:null;
 const diameters=spatialCohort?visits.map(v=>{const [a,b,c]=v.darts.map(d=>d.position);return Math.max(Math.hypot(a.x-b.x,a.y-b.y),Math.hypot(a.x-c.x,a.y-c.y),Math.hypot(b.x-c.x,b.y-c.y));}):[];
 return {visits:visits.length,sessions:sessionCount,adequate,excluded,rows,transitions,spatialComparable:spatialCohort,groupingMeanMm:mean(diameters),advice};
}
export function labLongitudinal(history,{reference,target,asOf,weeks=8,timeZone='Europe/Berlin',allowDemo=false}={}){
 target=field(target).field;
 const end=Date.parse(asOf);
 if(target==='MISS'||!reference?.playerId||![4,8,12].includes(weeks)||!Number.isFinite(end)||![...COHORT,'equipmentId'].every(k=>typeof reference[k]==='string'&&reference[k]))throw Error('Ungültiger Langzeitfilter');
 const to=calendarDay(asOf,timeZone),from=shiftDay(to,1-weeks*7);
 const broad=latestLabSessions(history,reference.playerId).filter(s=>s.source===reference.source&&(allowDemo||s.source!=='demo')&&COHORT.every(k=>s[k]===reference[k])&&Date.parse(s.endedAt)<=end&&calendarDay(s.startedAt,timeZone)>=from).sort(chronological);
 const seen=new Set();let duplicates=0,overlap=false;
 for(let i=0;i<broad.length;i++){if(i&&broad[i].startedAt<broad[i-1].endedAt)overlap=true;for(const d of broad[i].darts){if(seen.has(d.id))duplicates++;seen.add(d.id);}}
 const base={target,weeks,from,to,timeZone,cohort:Object.fromEntries([...COHORT,'equipmentId'].map(k=>[k,reference[k]])),asOf};
 if(overlap||duplicates)return {...base,blocked:true,reason:'Überlappende Sitzungen oder doppelte Wurf-IDs im Vergleichsbestand',overlap,duplicates};
 const selected=broad.filter(s=>s.equipmentId===reference.equipmentId);
 const buckets=Array.from({length:weeks},(_,i)=>{const a=shiftDay(from,i*7),b=shiftDay(a,6);return {from:a,to:b,...stats(selected.filter(s=>{const day=calendarDay(s.endedAt,timeZone);return day>=a&&day<=b;}),target,timeZone)};});
 const split=shiftDay(from,weeks*7/2),earlier=stats(selected.filter(s=>calendarDay(s.endedAt,timeZone)<split),target,timeZone),recent=stats(selected.filter(s=>calendarDay(s.endedAt,timeZone)>=split),target,timeZone);
 const comparable=earlier.adequate&&recent.adequate;
 // Require complete coordinates in both windows and identical explicit target point; no trend through gaps.
 const spatialComparable=comparable&&sameAnchor(earlier.spatial,recent.spatial);
 const comparison={earlier,recent,comparable,spatialComparable,hitDelta:comparable?recent.hitPct-earlier.hitPct:null,r90DeltaMm:spatialComparable?recent.spatial.r90-earlier.spatial.r90:null,rmsDeltaMm:spatialComparable?recent.spatial.centeredRms-earlier.spatial.centeredRms:null};
 const setups=[...new Set(broad.map(s=>s.equipmentId))].map(equipmentId=>{
  const a=stats(broad.filter(s=>s.equipmentId===equipmentId),target,timeZone);
  return {equipmentId,...a,hitDelta: null,r90DeltaMm:null,comparisonAvailable:false};
 }).sort((a,b)=>a.equipmentId.localeCompare(b.equipmentId));
 const ref=setups.find(s=>s.equipmentId===reference.equipmentId);
 for(const a of setups)if(ref&&a!==ref&&ref.adequate&&a.adequate){a.comparisonAvailable=true;a.hitDelta=a.hitPct-ref.hitPct;if(sameAnchor(a.spatial,ref.spatial))a.r90DeltaMm=a.spatial.r90-ref.spatial.r90;}
 const points=selected.flatMap(s=>s.darts.filter(d=>d.target===target&&d.position&&d.geometryMatches===true).map(d=>({x:d.position.x,y:d.position.y,hit:d.hit,target:d.target,targetPosition:d.targetPosition})));
 return {...base,blocked:false,summary:stats(selected,target,timeZone),buckets,comparison,order:orderReport(selected,target),setups,points,outsidePlot:points.filter(p=>Math.abs(p.x)>195||Math.abs(p.y)>195).length,
 note:'7-Tage-Fenster enden am ausgewählten Stichtag; Sitzung dem Endtag zugeordnet, letzter Tag ggf. unvollständig. Trefferquote nur aus bekannten Zielfeldern ohne Geometriekonflikt. Vergleich je Zeitraum/Setup ab 60 Darts, 2 Sitzungen, 2 Tagen und 80 % konfliktfreien Zielwürfen. Millimetervergleich nur bei vollständig gültigen Koordinaten und identischem explizitem Zielpunkt. Kein Kausalnachweis, insbesondere kein Material- oder Ermüdungseffekt.'};
}
