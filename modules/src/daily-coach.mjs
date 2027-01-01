import {calendarDay,shiftDay,completedTraining,configKey} from './player-history.mjs';
import {coachAssessment} from './coach.mjs';
import {createSession} from './training.mjs';
import {normalizeVisit,summarizeLegs} from './statistics.mjs';
// Derive a daily schedule from the previous 30 calendar days, not from today's throws.
export function dailyCoach(records,{playerId,asOf,timeZone='Europe/Berlin'}={}){
 const day=calendarDay(asOf,timeZone),from=shiftDay(day,-30);
 const all=completedTraining(records,{playerId,asOf,timeZone});
 const previous=all.filter(x=>x.day>=from&&x.day<day);
 const a=coachAssessment(previous.map(x=>x.session),{playerId,asOf,timeZone,windowDays:31,minAttempts:20});
 const d=a.groups.doubles[0],t=a.groups.triples[0];
 const blocks=[
  {id:'score',mode:'segment',options:{target:t?.target??'T20',limit:30},title:'Scoring · 30 Darts',evidence:t??null},
  {id:'double',mode:'segment',options:{target:d?.target??'D20',limit:30},title:'Doppel · 30 Darts',evidence:d??null},
  {id:'finish',mode:'finish-40',options:{darts:3,attempts:10},title:'Checkout · 10 Versuche',evidence:null}
 ];
 const today=all.filter(x=>x.day===day&&calendarDay(x.session.startedAt,timeZone)===day);
 const used=new Set();
 const work=blocks.map(b=>{
  const config=createSession(b.mode,{id:'validation',playerId,startedAt:asOf,options:b.options}).config;
  const found=today.find(x=>!used.has(x.session.id)&&configKey(x.session.mode,x.session.config)===configKey(b.mode,config));
  if(found)used.add(found.session.id);
  const hits=found?(b.id==='finish'?found.result.successes:found.result.targets[b.options.target]?.hits??0):null;
  const attempts=found?(b.id==='finish'?found.result.attempts:found.result.targets[b.options.target]?.attempts??0):0;
  return {...b,config,done:!!found,sessionId:found?.session.id??null,darts:found?.result.darts??0,hits,attempts};
 });
 return {day,timeZone,blocks:work,completed:work.filter(b=>b.done).length,total:work.length,darts:work.reduce((n,b)=>n+b.darts,0),evidenceSessions:previous.length,
  notice:'Zielwahl aus den 30 Kalendertagen vor heute (mindestens 20 Zielwürfe je Feld). Nur heute begonnene und beendete Übungen mit exakt passenden Einstellungen zählen. Nachträgliche historische Importe können die Zielwahl verändern.'};
}
const chronological=(a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id.localeCompare(b.id);
// Fixed protocols only; record ties keep earliest timestamp and stable ID.
export function personalBests({legs=[],training=[]},{playerId,asOf,timeZone='Europe/Berlin'}={}){
 if(typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(asOf)))throw Error('Ungültiger Rekordfilter');
 const seen=new Set(), candidates=[];
 const add=(metric,value,date,id,sample,direction='max')=>{if(Number.isFinite(value))candidates.push({metric,value,date,id,sample,direction});};
 for(const l of legs){
  if(typeof l.legId!=='string'||seen.has(l.legId))throw Error('Doppelte Leg-ID');seen.add(l.legId);
  if(!Number.isFinite(Date.parse(l.date)))throw Error('Ungültiges Leg-Datum');
  if(Date.parse(l.date)>Date.parse(asOf)||l.mode!==501||l.inRule!=='straight')continue;
  const p=l.players.find(p=>p.playerId===playerId&&!p.isBot);
  if(!p||!p.visits.length||p.visits.some(v=>v.outRule!=='double'))continue;
  const visits=p.visits.map(normalizeVisit),s=summarizeLegs([l],{playerId,excludeBots:true})[0];
  if(s.average3!=null&&s.knownDarts>=9)add('leg-average',s.average3,l.date,l.legId,s.knownDarts);
  if(s.first9Average!=null)add('first9',s.first9Average,l.date,l.legId,9);
  if(p.won&&s.shortestWonLeg!=null)add('shortest-leg',s.shortestWonLeg,l.date,l.legId,s.shortestWonLeg,'min');
  for(const [i,v] of visits.entries()){
   if(v.dartsThrown===3&&!v.bust)add('highest-visit',v.scoredPoints,l.date,l.legId+':'+i,3);
   if(p.won&&v.finish)add('highest-finish',v.scoredPoints,l.date,l.legId+':'+i,v.dartsThrown);
  }
 }
 for(const x of completedTraining(training,{playerId,asOf,timeZone})){
  const {session:s,result:r}=x;
  if(s.mode==='high-score'&&s.config.rounds===10)add('training-score',r.score,s.endedAt,s.id,r.darts);
  if(s.mode==='segment'&&s.config.limit===30&&['D20','D16','T20'].includes(s.config.target)){
   const t=r.targets[s.config.target];if(t?.attempts===30)add('training-'+s.config.target,t.hits,s.endedAt,s.id,30);
  }
  if(s.mode==='finish-40'&&s.config.darts===3&&s.config.attempts===10&&r.attempts===10)add('training-finish40',r.successes,s.endedAt,s.id,10);
 }
 const groups=new Map();
 for(const c of candidates.sort(chronological)){
  const g=groups.get(c.metric)??{metric:c.metric,best:null,previousBest:null,improvements:0,samples:0};g.samples++;
  if(!g.best||(c.direction==='min'?c.value<g.best.value:c.value>g.best.value)){g.previousBest=g.best;g.best=c;g.improvements++;}groups.set(c.metric,g);
 }
 return {records:[...groups.values()],notice:'X01: 501 Straight-In / Double-Out, abgeschlossene Legs. Leg-Average ab 9 bekannten Darts, kürzestes gewonnenes Leg nur mit vollständiger Dartanzahl. Training: feste 30-Dart- bzw. 10-Versuche-Protokolle. Gleiche Rekorde behalten den ersten Zeitpunkt.'};
}
