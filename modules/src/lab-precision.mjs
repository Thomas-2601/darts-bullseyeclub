// Descriptive observed precision, not a diagnosis of mechanics or measured fatigue.
import {field} from './darts.mjs';
import {latestLabSessions} from './performance-lab.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const pct=(a,b)=>b?100*a/b:null;
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const key=(...v)=>JSON.stringify(v);
const valid=d=>!!d.position&&d.geometryMatches===true;
const pos=d=>valid(d)&&!!d.targetPosition;
const quantile=(a,q)=>a.length?a[Math.max(0,Math.ceil(q*a.length)-1)]:null;
const chronological=(a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId);
export function sessionQuality(s){
 const all=s.darts,known=all.filter(d=>d.target),withCoordinates=all.filter(d=>d.position),usable=all.filter(valid),aim=known.filter(pos);
 return {darts:all.length,knownTargets:known.length,unknownTargets:all.length-known.length,withCoordinates:withCoordinates.length,
 usableCoordinates:usable.length,missingCoordinates:all.length-withCoordinates.length,geometryConflicts:withCoordinates.length-usable.length,
 measuredAim:aim.length,coordinateCoveragePct:pct(usable.length,all.length),targetCoveragePct:pct(known.length,all.length),aimCoveragePct:pct(aim.length,known.length)};
}
function spatial(darts){
 const ds=darts.filter(pos),aims=new Set(ds.map(d=>key(d.targetPosition.x,d.targetPosition.y)));
 // Complete measured target cohort required; no cherry-picking only localized hits.
 const comparable=darts.length>=20&&ds.length===darts.length&&aims.size===1;
 if(!comparable)return {comparable:false,sample:ds.length,attempts:darts.length,r50:null,r80:null,r90:null,biasX:null,biasY:null,centeredRms:null,within10:null,within20:null};
 const offsets=ds.map(d=>[d.position.x-d.targetPosition.x,d.position.y-d.targetPosition.y]);
 const biasX=mean(offsets.map(p=>p[0])),biasY=mean(offsets.map(p=>p[1]));
 const radii=offsets.map(p=>Math.hypot(...p)).sort((a,b)=>a-b);
 return {comparable:true,sample:ds.length,attempts:darts.length,r50:quantile(radii,.5),r80:quantile(radii,.8),r90:quantile(radii,.9),biasX,biasY,
 centeredRms:Math.sqrt(mean(offsets.map(([x,y])=>(x-biasX)**2+(y-biasY)**2))),within10:pct(radii.filter(r=>r<=10).length,radii.length),within20:pct(radii.filter(r=>r<=20).length,radii.length)};
}
export function precisionReport(history,{reference,target,asOf,days=30,allowDemo=false}={}){
 target=field(target).field;
 if(target==='MISS'||!reference?.playerId||![7,30,90].includes(days)||!Number.isFinite(Date.parse(asOf)))throw Error('Ungültiger Präzisionsfilter');
 const end=Date.parse(asOf),start=end-days*864e5;
 const sessions=latestLabSessions(history,reference.playerId).filter(s=>(allowDemo||s.source!=='demo')&&['source','boardId','calibrationId','equipmentId'].every(k=>s[k]===reference[k])&&Date.parse(s.startedAt)>=start&&Date.parse(s.endedAt)<=end).sort(chronological);
 const overlaps=sessions.some((s,i)=>i>0&&s.startedAt<sessions[i-1].endedAt);
 const seen=new Set();let duplicates=0;
 for(const s of sessions)for(const d of s.darts){if(seen.has(d.id))duplicates++;seen.add(d.id);}
 const quality=sessions.map(s=>({sessionId:s.sessionId,revision:s.revision,...sessionQuality(s)}));
 if(overlaps||duplicates)return {target,days,sessions:sessions.length,quality,blocked:true,reason:'Überlappende Sitzungen oder doppelte Wurf-IDs; keine zusammengefasste Auswertung',overlaps,duplicates};
 const all=sessions.flatMap(s=>s.darts.filter(d=>d.target===target)),hits=all.filter(d=>d.hit===target).length;
 const visits=sessions.flatMap(s=>{
  const groups=new Map();for(const d of s.darts){const a=groups.get(d.visitId)??[];a.push(d);groups.set(d.visitId,a);}
  return [...groups.values()].filter(a=>a.length===3&&a.every((d,i)=>d.dartNo===i+1&&d.target===target));
 });
 // Compare indices only within complete same-target visits (no early-end bias).
 const rows=[1,2,3].map((n,i)=>{const darts=visits.map(v=>v[i]),ok=darts.filter(d=>d.hit===target).length;return {dartNo:n,attempts:darts.length,hits:ok,hitPct:darts.length>=20?pct(ok,darts.length):null,interval:darts.length>=20?wilsonInterval(ok,darts.length):null};});
 const ordered=rows.filter(r=>r.hitPct!==null).sort((a,b)=>a.hitPct-b.hitPct||a.dartNo-b.dartNo);
 const advice=ordered.length===3&&ordered[2].hitPct-ordered[0].hitPct>=15?{focus:'dart-order',dartNo:ordered[0].dartNo,delta:ordered[2].hitPct-ordered[0].hitPct,message:'In dieser Stichprobe ist Dart '+ordered[0].dartNo+' seltener im Ziel. Wiederhole 30 vollständige Aufnahmen auf dasselbe Feld unter gleichen Bedingungen. Kein Nachweis einer Ursache.'}:all.length>=30?{focus:'repeat',message:'Wiederhole das Zielfeld unter gleichen Bedingungen und vergleiche die nächste Messsitzung.'}:null;
 const patterns={zero:0,one:0,two:0,three:0};
 for(const a of visits)patterns[['zero','one','two','three'][a.filter(d=>d.hit===target).length]]++;
 const hitMap={};for(const d of all)hitMap[d.hit]=(hitMap[d.hit]??0)+1;
 const topMisses=Object.entries(hitMap).filter(([f])=>f!==target).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5).map(([field,count])=>({field,count,pct:pct(count,all.length)}));
 return {target,days,sessions:sessions.length,quality,blocked:false,attempts:all.length,hits,hitPct:pct(hits,all.length),interval:wilsonInterval(hits,all.length),spatial:spatial(all),completeVisits:visits.length,rows,patterns,topMisses,advice,
 note:'R50/R80/R90 = beobachteter Zielabstand, den mindestens 50/80/90 % der gemessenen Darts nicht überschreiten. Mindestens 20 vollständig gemessene Zielwürfe mit identischem Zielpunkt. Dartreihenfolge nur aus mindestens 20 vollständigen Drei-Dart-Aufnahmen.'};
}
