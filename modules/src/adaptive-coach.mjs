import {createSession} from './training.mjs';
import {coachAssessment,createTrainingPlan} from './coach.mjs';
import {performanceCenter,trainingPerformance} from './performance.mjs';
import {calendarDay,shiftDay,completedTraining,configKey} from './player-history.mjs';
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const SKILLS=Object.freeze(['Einsteiger','Freizeit','Verein','Ambitioniert']);
const levelForAverage=n=>n<35?0:n<55?1:n<80?2:3;
const goals=['balanced','scoring','doubles','checkout','precision'];
export function diagnosePlayer({legs=[],training=[]},opts){
 const {playerId,asOf,timeZone='Europe/Berlin'}=opts;
 const today=calendarDay(asOf,timeZone),from=shiftDay(today,-29);
 const x=performanceCenter(legs,{...opts,fromDay:from,mode:501,outRule:'double'}),m=x.metrics;
 const train=trainingPerformance(training,opts),coach=coachAssessment(training,opts);
 const sufficient=m.average3.value!=null&&m.average3.sample>=150&&m.legs.value>=5;
 const skill=sufficient?levelForAverage(m.average3.value):null;
 const evidence=[];
 if(coach.groups.doubles.length)evidence.push({goal:'doubles',kind:'training-exact',target:coach.groups.doubles[0].target,pct:100*coach.groups.doubles[0].rate,attempts:coach.groups.doubles[0].attempts,priority:coach.groups.doubles[0].smoothedRate/.4});
 if(coach.groups.triples.length)evidence.push({goal:'scoring',kind:'training-exact',target:coach.groups.triples[0].target,pct:100*coach.groups.triples[0].rate,attempts:coach.groups.triples[0].attempts,priority:coach.groups.triples[0].smoothedRate/.3});
 // Fall back to separately measured match targets only if training lacks that category.
 for(const [goal,prefix,benchmark] of [['doubles','D',.4],['scoring','T',.3]]){
  if(evidence.some(e=>e.goal===goal))continue;
  const candidates=x.heatmap.fields.filter(f=>f.field.startsWith(prefix)&&f.aimAttempts>=coach.minAttempts).map(f=>({...f,priority:(f.aimHits+2)/(f.aimAttempts+4)/benchmark})).sort((a,b)=>a.priority-b.priority||b.aimAttempts-a.aimAttempts);
  if(candidates.length){const f=candidates[0];evidence.push({goal,kind:'match-exact',target:f.field,pct:f.aimHitPct,attempts:f.aimAttempts,priority:f.priority});}
 }
 const weak=coach.checkouts.filter(b=>b.attempts>=coach.minAttempts).sort((a,b)=>a.rate-b.rate)[0];
 if(weak)evidence.push({goal:'checkout',kind:'training-3-slot',min:weak.min,max:weak.max,pct:100*weak.rate,attempts:weak.attempts,priority:weak.rate/.5});
 evidence.sort((a,b)=>a.priority-b.priority||b.attempts-a.attempts||a.goal.localeCompare(b.goal));
 return {playerId,asOf,skill:skill==null?'Noch nicht eingestuft':SKILLS[skill],skillIndex:skill,skillEvidence:{mode:501,outRule:'double',days:30,legs:m.legs.value,darts:m.knownDarts.value,average3:m.average3.value,sufficient},evidence,focus:evidence[0]?.goal??'balanced',coach,training:train,limits:'Orientierungswerte, keine offizielle Spielklasse. Ziele und Schwellen sind Produktheuristik.'};
}
export function adaptivePlan(data,opts){
 const {minutes=20,goal='auto',dartsPerMinute=6,phase='development'}=opts;
 if(!Number.isInteger(minutes)||minutes<5||minutes>60||!['auto',...goals].includes(goal)||!['development','warmup','matchprep','retest'].includes(phase))throw new RangeError('Plan configuration');
 if(!Number.isInteger(dartsPerMinute)||dartsPerMinute<4||dartsPerMinute>12)throw new RangeError('pace');
 const diagnosis=diagnosePlayer(data,opts),selected=goal==='auto'?diagnosis.focus:goal;
 if(phase==='development'){
  const p=createTrainingPlan(data.training??[],{...opts,minutes,goal:selected,dartsPerMinute});
  const blocks=p.blocks.map(block=>{
   const fallback=diagnosis.evidence.find(e=>e.goal===block.goal&&e.kind==='match-exact');
   if(!fallback||block.mode!=='segment')return block;
   const options={...block.options,target:fallback.target};
   createSession(block.mode,{id:'validation',playerId:opts.playerId,startedAt:opts.asOf,options});
   return {...block,options,evidence:fallback,reason:'Schwächstes ausreichend belegtes Match-Ziel dieser Kategorie (nicht mit Trainingsquoten vermischt).'};
  });
  return {...p,blocks,phase,diagnosis,autoFocus:goal==='auto'};
 }
 const pattern=phase==='warmup'?['scoring','doubles']:phase==='matchprep'?['scoring','doubles','checkout']:['scoring','doubles','checkout'];
 // Reserve at least one minute per block; estimated, never force pace or invent darts.
 const count=Math.min(pattern.length,Math.floor(minutes/2)),names=pattern.slice(0,count);
 const blocks=names.map((name,i)=>{
  const duration=Math.floor(minutes/count)+(i===0?minutes%count:0),slots=Math.max(1,(duration-1)*dartsPerMinute);
  const x=name==='scoring'?{mode:'high-score',options:{rounds:Math.max(1,Math.floor(slots/3))}}:name==='doubles'?{mode:'segment',options:{target:'D20',limit:slots}}:{mode:'checkout-random',options:{min:2,max:40,darts:3,attempts:Math.max(1,Math.floor(slots/3))}};
  createSession(x.mode,{id:'validation',playerId:opts.playerId,startedAt:opts.asOf,options:x.options});
  return {id:'block-'+(i+1),goal:name,...x,estimatedMinutes:duration,reason:phase==='retest'?'Standardisierter Vergleich mit identischer Konfiguration.':'Lockere Vorbereitung und gezielte Wiederholung.'};
 });
 return {schemaVersion:1,playerId:opts.playerId,day:calendarDay(opts.asOf,opts.timeZone),phase,goal:selected,estimatedMinutes:minutes,dartsPerMinute,blocks,diagnosis,estimateOnly:true};
}
export function fourWeekPlan(data,{days=[1,3,5],minutes=20,...opts}){
 if(!Array.isArray(days)||!days.length||new Set(days).size!==days.length||days.some(d=>!Number.isInteger(d)||d<1||d>7))throw new RangeError('weekdays');
 const today=calendarDay(opts.asOf,opts.timeZone),plans=[];
 for(let i=0;i<28;i++){
  const day=shiftDay(today,i),weekday=new Date(day+'T00:00:00Z').getUTCDay()||7;if(!days.includes(weekday))continue;
  const phase=plans.length===0||i>=21&&plans.filter(p=>p.phase==='retest').length<2?'retest':'development';
  const p=adaptivePlan(data,{...opts,minutes,phase});plans.push({...p,day,week:Math.floor(i/7)+1});
 }
 return {start:today,until:shiftDay(today,27),plans,estimatedMinutes:sum(plans,p=>p.estimatedMinutes),refreshAfterEachSession:true,notice:'Evidenzstand bei Erstellung; nach jedem Training neu planen. Keine automatische Zeitplanung.'};
}
export function diagnosticProtocol(){
 return Object.freeze([
  {mode:'high-score',options:{rounds:10},metric:'average3'},
  {mode:'segment',options:{target:'D20',limit:30},metric:'doublePct'},
  {mode:'segment',options:{target:'D16',limit:30},metric:'doublePct'},
  {mode:'finish-40',options:{darts:3,attempts:10},metric:'checkoutPct'}
 ]);
}
export function diagnosticComparison(records,opts){
 const rows=completedTraining(records,opts);
 return diagnosticProtocol().map(p=>{
  const canonical=createSession(p.mode,{id:'diagnostic-config',playerId:opts.playerId,startedAt:opts.asOf,options:p.options}).config;
  // Finish practice is fixed at 40, so seed differences cannot change difficulty.
  const tests=rows.filter(x=>configKey(x.session.mode,x.session.config)===configKey(p.mode,canonical)).map(x=>{
   const r=x.result,attempts=p.metric==='average3'?r.darts:p.metric==='doublePct'?r.targets[p.options.target]?.attempts??0:r.attempts;
   const numerator=p.metric==='average3'?r.score*3:p.metric==='doublePct'?(r.targets[p.options.target]?.hits??0)*100:r.successes*100;
   return {id:x.session.id,date:x.session.endedAt,value:attempts?numerator/attempts:null,attempts};
  });
  const a=tests.at(-1),b=tests.at(-2);
  return {...p,tests,latest:a??null,delta:a?.value!=null&&b?.value!=null?a.value-b.value:null};
 });
}
