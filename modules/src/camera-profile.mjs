// Descriptive field profile from own, comparable, latest-revision camera sessions.
// Does not infer targets, coordinates, mechanics or causal effects.
import {field} from './darts.mjs';
import {latestLabSessions} from './performance-lab.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const BOARD=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const cohort=['source','boardId','calibrationId','equipmentId'];
const percent=(n,d)=>d?100*n/d:null;
const avg=a=>a.length?a.reduce((n,x)=>n+x,0)/a.length:null;
const groupFor=t=>t==='DB'||t==='SB'?'bull':t[0]==='T'?'scoring':t[0]==='D'?'double':'single';
export function cameraProfile(history,{reference,asOf,days=30,allowDemo=false}={}){
 const end=Date.parse(asOf);
 if(!reference?.playerId||!Number.isFinite(end)||![7,30,90].includes(days)||!cohort.every(k=>typeof reference[k]==='string'&&reference[k]))throw Error('Ungültiger Profilfilter');
 const sessions=latestLabSessions(history,reference.playerId).filter(s=>(allowDemo||s.source!=='demo')&&cohort.every(k=>s[k]===reference[k])&&Date.parse(s.startedAt)>=end-days*864e5&&Date.parse(s.endedAt)<=end).sort((a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId));
 const seen=new Set(),duplicates=sessions.flatMap(s=>s.darts).filter(d=>{const id=d.id;if(seen.has(id))return true;seen.add(id);return false}).length;
 const overlap=sessions.some((s,i)=>i>0&&s.startedAt<sessions[i-1].endedAt);
 if(duplicates||overlap)return {blocked:true,reason:'Überlappende Sitzungen oder doppelte Wurf-IDs. Keine Zusammenfassung möglich.',duplicates,overlap,sessions:sessions.length};
 const all=sessions.flatMap(s=>s.darts.map(d=>({...d,sessionId:s.sessionId}))), known=all.filter(d=>d.target);
 const targets=[...new Set(known.map(d=>d.target))].sort();
 const rows=targets.map(target=>{
  const t=field(target),darts=known.filter(d=>d.target===target),hits=darts.filter(d=>d.hit===target).length;
  const miss={sameSegment:0,clockwise:0,counterClockwise:0,other:0,miss:0};let points=0;
  const idx=BOARD.indexOf(t.segment);
  const targetSessions=new Set(darts.map(d=>d.sessionId)).size;
  for(const d of darts){
   const f=field(d.hit);points+=f.points;if(f.field===target)continue;
   if(f.segment===0)miss.miss++;
   else if(f.segment===t.segment)miss.sameSegment++;
   else if(idx>=0&&f.segment===BOARD[(idx+1)%20])miss.clockwise++;
   else if(idx>=0&&f.segment===BOARD[(idx+19)%20])miss.counterClockwise++;
   else miss.other++;
  }
  const positioned=darts.filter(d=>d.geometryMatches===true&&d.position&&d.targetPosition),aims=new Set(positioned.map(d=>JSON.stringify([d.targetPosition.x,d.targetPosition.y])));
  const spatial=darts.length>=20&&positioned.length===darts.length&&aims.size===1;
  const bias=spatial?{x:avg(positioned.map(d=>d.position.x-d.targetPosition.x)),y:avg(positioned.map(d=>d.position.y-d.targetPosition.y))}:null;
  const eligible=darts.length>=30&&targetSessions>=2;
  const major=Object.entries(miss).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0];
  return {target,group:groupFor(target),attempts:darts.length,sessions:targetSessions,hits,hitPct:percent(hits,darts.length),interval:wilsonInterval(hits,darts.length),miss,commonMiss:major[1]?major[0]:null,average3:3*points/darts.length,positionCoveragePct:percent(positioned.length,darts.length),bias,eligible,priority:(hits+2)/(darts.length+4)};
 });
 // T20/T19/T18 benchmark. No comparison for small/unpaired samples.
 const scoring=['T20','T19','T18'].map(t=>rows.find(r=>r.target===t)??{target:t,attempts:0,sessions:0,average3:null,hitPct:null});
 const comparable=scoring.filter(r=>r.attempts>=60&&r.sessions>=2).sort((a,b)=>b.average3-a.average3||a.target.localeCompare(b.target));
 const common={sameSegment:'Falscher Ring desselben Segments',clockwise:'Nachbarsegment im Uhrzeigersinn',counterClockwise:'Nachbarsegment gegen den Uhrzeigersinn',other:'Andere Felder',miss:'Fehlwürfe'};
 const focus=[];
 for(const category of ['scoring','double','bull','single']){
  const r=rows.filter(x=>x.group===category&&x.eligible).sort((a,b)=>a.priority-b.priority||b.attempts-a.attempts||a.target.localeCompare(b.target))[0];
  if(r)focus.push({target:r.target,group:category,attempts:r.attempts,hitPct:r.hitPct,reason:r.commonMiss?common[r.commonMiss]:'Treffer stabilisieren',mode:'segment',options:{target:r.target,limit:30}});
 }
 // Prioritize one evidence-based scoring and one double block; if data is absent, measure rather than infer a weakness.
 const blocks=[];
 for(const category of ['scoring','double']){
  const item=focus.find(f=>f.group===category);
  if(item)blocks.push({...item,phase:'practice'});
  else blocks.push({target:category==='scoring'?'T20':'D20',group:category,attempts:0,hitPct:null,reason:'Referenz messen – noch keine ausreichend belegte Schwäche',mode:'segment',options:{target:category==='scoring'?'T20':'D20',limit:30},phase:'baseline'});
 }
 const extra=focus.find(f=>['bull','single'].includes(f.group));
 if(extra)blocks.push({...extra,phase:'practice'});
 else {
  const missing=scoring.find(s=>s.target!=='T20'&&s.attempts<60);
  if(missing)blocks.push({target:missing.target,group:'scoring',attempts:missing.attempts,hitPct:null,reason:'Vergleichswert aufbauen – zwei Sitzungen mit zusammen mindestens 60 Würfen',mode:'segment',options:{target:missing.target,limit:30},phase:'baseline'});
 }
 return {blocked:false,days,sessions:sessions.length,darts:all.length,knownTargets:known.length,unknownTargets:all.length-known.length,groups:cohort.map(k=>reference[k]),rows,scoring,scoringComparison:comparable.length>=2?{leader:comparable[0].target,second:comparable[1].target,delta:comparable[0].average3-comparable[1].average3}:null,blocks,
 note:'Punkte pro drei Zielwürfe: reine Trainingsbeobachtung, kein X01-Average. Feldvergleich benötigt je 60 bekannte Zielwürfe aus mindestens zwei Sitzungen; weder beste Match-Taktik noch Kausalität ableitbar.'};
}
// Persisted journal audit, not a network connection check.
export function cameraJournalStatus(journals,playerId){
 if(!Array.isArray(journals))throw Error('Ungültiger Journalspeicher');
 return journals.filter(j=>j.playerId===playerId&&j.source!=='demo').map(j=>{
  const events=j.events??[],last=events.at(-1),checkpoints=events.filter(e=>e.type==='checkpoint'),checkpoint=checkpoints.at(-1);
  return {sessionId:j.sessionId,source:j.source,boardId:j.boardId,calibrationId:j.calibrationId,cursor:last?.seq??0,lastAt:last?.at??null,lastCheckpoint:checkpoint?.at??null,checkpoints:checkpoints.length,unconfirmed:events.filter(e=>e.seq>(checkpoint?.seq??0)).length,corrections:events.filter(e=>e.type==='correct').length,retractions:events.filter(e=>e.type==='retract').length};
 }).sort((a,b)=>(b.lastAt??'').localeCompare(a.lastAt??'')||a.sessionId.localeCompare(b.sessionId));
}
