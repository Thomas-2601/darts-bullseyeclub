import {completedTraining,calendarDay,shiftDay} from './player-history.mjs';
import {field} from './darts.mjs';
import {createSession} from './training.mjs';
const goals=['balanced','scoring','doubles','checkout','precision'];
const targetPattern=/^(D|T)([1-9]|1\d|20)$|^DB$/;
function targetEvidence(rows,minAttempts){
  const targets=new Map();
  for(const {result:r} of rows)for(const [target,c] of Object.entries(r.targets)){
    if(!targetPattern.test(target))continue;
    const e=targets.get(target)??{target,attempts:0,hits:0};e.attempts+=c.attempts;e.hits+=c.hits;targets.set(target,e);
  }
  return [...targets.values()].filter(e=>e.attempts>=minAttempts).map(e=>({...e,rate:e.hits/e.attempts,smoothedRate:(e.hits+2)/(e.attempts+4)})).sort((a,b)=>a.smoothedRate-b.smoothedRate||b.attempts-a.attempts||a.target.localeCompare(b.target));
}
const sum=(list,fn)=>list.reduce((a,x)=>a+fn(x),0);
function checkoutEvidence(rows){
  const brackets=[[2,40],[41,80],[81,120],[121,170]];
  return brackets.map(([min,max])=>{
    const rounds=rows.filter(x=>['checkout-random','checkout-121','matchdart','finish-170','finish-40','finish-32','checkout-sudden','checkout-streak','pressure-9'].includes(x.session.mode)&&x.session.config.darts===3).flatMap(x=>x.result.history).filter(h=>h.target>=min&&h.target<=max);
    return {min,max,attempts:rounds.length,successes:sum(rounds,h=>Number(h.success)),rate:rounds.length?sum(rounds,h=>Number(h.success))/rounds.length:null};
  });
}
export function coachAssessment(records,{playerId,asOf,timeZone='Europe/Berlin',windowDays=30,minAttempts=10}={}){
  if(!Number.isInteger(windowDays)||windowDays<1||windowDays>365||!Number.isInteger(minAttempts)||minAttempts<1)throw new RangeError('Invalid evidence window');
  const today=calendarDay(asOf,timeZone),from=shiftDay(today,1-windowDays);
  const rows=completedTraining(records,{playerId,asOf,timeZone}).filter(x=>x.day>=from);
  const targets=targetEvidence(rows,minAttempts);
  const groups={doubles:targets.filter(x=>field(x.target).multiplier===2),triples:targets.filter(x=>field(x.target).multiplier===3)};
  const checkouts=checkoutEvidence(rows);
  return {playerId,from,to:today,sessions:rows.length,darts:sum(rows,r=>r.result.darts),targets,groups,checkouts,minAttempts,method:'Observed exact target hits; Laplace-style shrinkage (hits+2)/(attempts+4); checkout tasks use only 3-dart configs.'};
}
function budgetOptions(goal,minutes,pace,assessment){
  // Conservative finite slot estimates, no timed exercise enforcement. One minute overhead per block.
  const slots=Math.max(1,Math.floor((minutes-1)*pace));
  const weak=(arr,fallback)=>arr[0]?.target??fallback;
  if(goal==='checkout'){
    const known=assessment.checkouts.filter(x=>x.attempts>=assessment.minAttempts).sort((a,b)=>a.rate-b.rate||a.min-b.min);
    const chosen=known[0]??{min:2,max:40};
    // Difficulty ramp only with sufficient evidence; change task bracket, not historical comparisons.
    const advance=chosen.rate>=.8&&chosen.max<170;
    const min=advance?chosen.max+1:chosen.min;
    const max=advance?Math.min(170,min+39):chosen.max;
    return {mode:'checkout-random',options:{min,max,darts:3,attempts:Math.min(100,Math.max(1,Math.floor(slots/3)))},evidence:known[0]??null,reason:known.length?'Niedrigste beobachtete 3-Dart-Finishquote in einem ausreichend geübten Restbereich.':'Grundlagen: Finish-Reste bis 40.'};
  }
  if(goal==='doubles'||goal==='precision'){
    const list=goal==='doubles'?assessment.groups.doubles:assessment.targets;
    return {mode:'segment',options:{target:weak(list,goal==='doubles'?'D20':'S20'),limit:Math.min(1000,slots)},evidence:list[0]??null,reason:list.length?'Zielfeld mit schwächster geglätteter beobachteter Quote.':'Grundlagentraining – noch keine ausreichenden Zieldaten.'};
  }
  const t=assessment.groups.triples[0];
  return {mode:'segment',options:{target:t?.target??20,limit:Math.min(1000,slots)},evidence:t??null,reason:t?'Gezieltes Triple-Training auf Basis der beobachteten Quote.':'Scoring-Grundlage: alle Treffer auf Segment 20.'};
}
export function createTrainingPlan(records,{playerId,asOf,timeZone='Europe/Berlin',minutes=20,goal='balanced',dartsPerMinute=6,minAttempts=10}={}){
  if(!Number.isInteger(minutes)||minutes<5||minutes>60||!goals.includes(goal)||!Number.isInteger(dartsPerMinute)||dartsPerMinute<4||dartsPerMinute>12)throw new RangeError('Invalid training plan options');
  const assessment=coachAssessment(records,{playerId,asOf,timeZone,minAttempts});
  let types=goal==='balanced'?(minutes>=12?['scoring','doubles','checkout']:['doubles']):minutes>=20?[goal,goal==='checkout'?'doubles':'checkout']:[goal];
  const base=Math.floor(minutes/types.length),blocks=types.map((g,i)=>{
    const m=base+(i===0?minutes-base*types.length:0);
    const b={id:'block-'+(i+1),goal:g,estimatedMinutes:m,...budgetOptions(g,m,dartsPerMinute,assessment)};
    // Assert the plan really can be handed to the existing training engine.
    createSession(b.mode,{id:'validation',playerId,startedAt:asOf,options:b.options});
    return b;
  });
  return {schemaVersion:1,playerId,day:calendarDay(asOf,timeZone),timeZone,goal,estimatedMinutes:minutes,dartsPerMinute,blocks,assessment,estimateOnly:true};
}
export function createWeeklyPlan(records,{playerId,asOf,timeZone='Europe/Berlin',minutes=20,days=[1,3,5],goal='balanced'}={}){
  if(!Array.isArray(days)||!days.length||new Set(days).size!==days.length||days.some(d=>!Number.isInteger(d)||d<1||d>7))throw new RangeError('Unique weekdays Mon=1..Sun=7 required');
  const start=calendarDay(asOf,timeZone),p=createTrainingPlan(records,{playerId,asOf,timeZone,minutes,goal});
  const dayNum=new Date(start+'T00:00:00Z').getUTCDay()||7;
  const entries=[...days].sort((a,b)=>((a-dayNum+7)%7)-((b-dayNum+7)%7)).map(d=>({...p,day:shiftDay(start,(d-dayNum+7)%7)}));
  return {playerId,timeZone,asOf,entries,totalEstimatedMinutes:entries.length*minutes};
}
