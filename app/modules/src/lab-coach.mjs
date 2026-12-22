import {latestLabSessions,labTargetReport} from './performance-lab.mjs';
import {labTrendSeries} from './lab-trends.mjs';
import {field} from './darts.mjs';
// Recommendations follow actual target attempts. No conclusion about body mechanics.
export function labCoach(history,{playerId,asOf,source,boardId,calibrationId,equipmentId,days=30}={}){
 if(![7,30,90].includes(days)||![playerId,source,boardId,calibrationId,equipmentId].every(v=>typeof v==='string'&&v)||!Number.isFinite(Date.parse(asOf)))throw Error('Ungültiger Coach-Filter');
 const end=Date.parse(asOf),start=end-days*86400000;
 const selected=latestLabSessions(history,playerId).filter(s=>s.source!=='demo'&&s.source===source&&s.boardId===boardId&&s.calibrationId===calibrationId&&s.equipmentId===equipmentId&&Date.parse(s.startedAt)>=start&&Date.parse(s.endedAt)<=end).sort((a,b)=>a.startedAt.localeCompare(b.startedAt));
 // Refuse ambiguous overlap, rather than double count a repeated or misgrouped session.
 if(selected.some((s,i)=>i>0&&selected[i-1].endedAt>s.startedAt))return {recommendations:[],sessions:selected.length,reason:'Überlappende Sitzungen; Vergleich nicht möglich.'};
 const targets=[...new Set(selected.flatMap(s=>s.darts.map(d=>d.target).filter(Boolean)))];
 const entries=targets.map(target=>{
  const reports=selected.filter(s=>s.darts.some(d=>d.target===target)).map(s=>labTargetReport(s,target));
  const attempts=reports.reduce((n,r)=>n+r.knownTargets,0),hits=reports.reduce((n,r)=>n+r.targets[target].hits,0),neighbor=reports.reduce((n,r)=>n+r.neighborMisses,0),ring=reports.reduce((n,r)=>n+r.wrongRing,0);
  const t=field(target),trend=labTrendSeries(selected,{playerId,source,boardId,calibrationId,equipmentId,target});
  const focus=ring>neighbor?'ring':neighbor>ring?'neighbor':'repeat';
  return {target,sessions:reports.length,attempts,hits,hitPct:attempts?100*hits/attempts:null,priority:(hits+2)/(attempts+4),neighbor,ring,trendDelta:trend.comparison.hitDelta,focus,mode:'segment',options:{target:t.field,limit:30},
  reason:focus==='ring'?'Häufiger falscher Ring: gezielt denselben Ring wiederholen und tatsächliche Treffer erfassen.':focus==='neighbor'?'Häufiger Nachbarfelder: Zielfeld wiederholen und Trefferverteilung beobachten.':'Zielfeld unter gleichen Bedingungen wiederholen.'};
 });
 return {sessions:selected.length,reason:'Mindestens 30 Zielwürfe aus zwei Sitzungen, identisches Board, Material und Kalibrierung.',recommendations:entries.filter(e=>e.attempts>=30&&e.sessions>=2).sort((a,b)=>a.priority-b.priority||b.attempts-a.attempts||a.target.localeCompare(b.target)).slice(0,3)};
}
