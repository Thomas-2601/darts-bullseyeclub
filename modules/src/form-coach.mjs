// Evidence-aware form comparison and next practice recommendation.
// No engine or storage dependency; all measurements from completed records.
import {selectPerformanceLegs,performanceCenter} from './performance.mjs';
import {calendarDay,shiftDay,completedTraining,configKey} from './player-history.mjs';
import {normalizeGoals,DEFAULT_GOALS} from './level-center.mjs';
import {createSession} from './training.mjs';
const definitions={
 average:{key:'average3',min:90,dayMin:15,minLegs:5,delta:3,unit:'points'},
 first9:{key:'first9',min:10,dayMin:2,minLegs:10,delta:3,unit:'points'},
 checkout:{key:'checkoutPct',min:20,dayMin:5,minLegs:0,delta:5,unit:'pp'}
};
const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:null;};
const gap=(actual,target)=>Math.max(0,(target-actual)/target);
const adequate=(m,def,day=false)=>m.value!=null&&m.sample>=(day?def.dayMin:def.min)&&m.coverage>=(def.key==='average3'?100:80);
function compact(m,def,legs,days){
 const x=m[def.key];return {value:x.value,sample:x.sample??0,coverage:x.coverage,legs,days,adequate:adequate(x,def)&&legs>=def.minLegs&&days>=3};
}
export function formReport(data,{playerId,asOf,timeZone='Europe/Berlin',days=30,goals=DEFAULT_GOALS}={}){
 if(![7,30,90].includes(days))throw Error('Zeitraum: 7, 30, 90 Tage');
 const g=normalizeGoals(goals),today=calendarDay(asOf,timeZone),opts={playerId,asOf,timeZone,mode:501,outRule:'double'};
 const selected=selectPerformanceLegs(data.legs??[],{...opts,fromDay:shiftDay(today,1-2*days)}).filter(x=>x.leg.inRule==='straight');
 const periods=[{from:shiftDay(today,1-days),to:today},{from:shiftDay(today,1-2*days),to:shiftDay(today,-days)}];
 const summaries=periods.map(w=>{
  const rows=selected.filter(x=>x.day>=w.from&&x.day<=w.to);
  const groups=new Map();for(const x of rows){const a=groups.get(x.day)??[];a.push(x.leg);groups.set(x.day,a);}
  const metrics=performanceCenter(rows.map(x=>x.leg),opts).metrics;
  const daily=[...groups].map(([day,legs])=>({day,metrics:performanceCenter(legs,opts).metrics}));
  const values=Object.fromEntries(Object.entries(definitions).map(([k,def])=>{
   const samples=daily.filter(x=>adequate(x.metrics[def.key],def,true)).map(x=>({day:x.day,value:x.metrics[def.key].value,sample:x.metrics[def.key].sample}));
   const m=compact(metrics,def,rows.length,samples.length);return [k,{...m,medianDay:med(samples.map(x=>x.value)),daily:samples}];
  }));
  return {...w,legs:rows.length,activeDays:groups.size,values};
 });
 const [current,previous]=summaries;
 const metrics=Object.fromEntries(Object.entries(definitions).map(([k,d])=>{
  const a=current.values[k],b=previous.values[k],both=a.adequate&&b.adequate;
  const delta=both?a.value-b.value:null,dayDelta=both?a.medianDay-b.medianDay:null;
  // A trend is only descriptive: pooled change and typical active day must agree.
  let status='insufficient';
  if(both){if(Math.abs(delta)<d.delta&&Math.abs(dayDelta)<d.delta)status='stable';
   else if(delta>=d.delta&&dayDelta>=d.delta)status='up';
   else if(delta<=-d.delta&&dayDelta<=-d.delta)status='down';
   else status='mixed';}
  return [k,{current:a,previous:b,delta,dayDelta,status,unit:d.unit,threshold:d.delta,goal:g[k]??null}];
 }));
 return {playerId,days,rule:'501 Straight-In / Double-Out',current,previous,metrics,goals:g,note:'Beobachtete Form, keine statistische Signifikanz. Drei ausreichend erfasste Spieltage pro Zeitraum; gepoolte und typische Tageswerte müssen dieselbe Richtung zeigen. Keine Gegnerstärke-Korrektur.'};
}
// Exact 30-dart segment exercises only, latest on each local day, no mixed game targets.
function targetHistory(rows,asOf,timeZone){
 const from=shiftDay(calendarDay(asOf,timeZone),-89),byTarget=new Map();
 for(const x of rows){
  const t=x.session.config.target;
  if(x.day<from||x.session.mode!=='segment'||x.session.config.limit!==30||typeof t!=='string'||! /^(?:[DT](?:[1-9]|1\d|20)|DB)$/.test(t))continue;
  const c=x.result.targets[t];if(!c||c.attempts!==30)continue;
  const days=byTarget.get(t)??new Map();days.set(x.day,{day:x.day,hits:c.hits,attempts:c.attempts});byTarget.set(t,days);
 }
 return [...byTarget].map(([target,days])=>{
  const a=[...days.values()].slice(-6),hits=a.reduce((n,x)=>n+x.hits,0),attempts=a.length*30;
  return {target,days:a.length,attempts,hits,pct:100*hits/attempts,lastDay:a.at(-1).day};
 }).sort((a,b)=>a.pct-b.pct||b.attempts-a.attempts||a.target.localeCompare(b.target));
}
export function coachNext(data,options){
 const report=formReport(data,options),{playerId,asOf,timeZone='Europe/Berlin'}=options;
 const today=calendarDay(asOf,timeZone),rows=completedTraining(data.training??[],{playerId,asOf,timeZone});
 const measured=targetHistory(rows,asOf,timeZone);
 const candidates=['average','checkout'].filter(k=>report.metrics[k].current.adequate&&report.metrics[k].current.value<report.goals[k]).map(k=>({key:k,gap:gap(report.metrics[k].current.value,report.goals[k])})).sort((a,b)=>b.gap-a.gap||a.key.localeCompare(b.key));
 let focus,reason,mode,config,kind;
 if(candidates.length){
  focus=candidates[0].key;kind='practice';
  reason='Größte relative Lücke zu deinem ausreichend gemessenen Match-Ziel.';
  const pool=measured.filter(x=>x.days>=2&&(focus==='average'?x.target.startsWith('T'):x.target.startsWith('D')));
  if(pool.length){mode='segment';config={target:pool[0].target,limit:30};reason+=' Niedrigste beobachtete Quote in separaten, festen Zielübungen.';}
  else{mode=focus==='average'?'high-score':'finish-40';config=focus==='average'?{rounds:10}:{darts:3,attempts:10};kind='baseline';reason+=' Noch keine ausreichend wiederholte Zielfeldmessung; zunächst Referenztest.';}
 }else{
  // Missing match data is not a weakness. Standard tests build a separate baseline.
  const tests=[{mode:'high-score',config:{rounds:10},focus:'average'},{mode:'segment',config:{target:'D20',limit:30},focus:'checkout'},{mode:'finish-40',config:{darts:3,attempts:10},focus:'checkout'}].map(t=>{
   const canonical=createSession(t.mode,{id:'validation',playerId,startedAt:asOf,options:t.config}).config;
   const last=rows.filter(x=>x.session.mode===t.mode&&configKey(x.session.mode,x.session.config)===configKey(x.session.mode,canonical)).at(-1);
   return {...t,lastDay:last?.day??null};
  }).sort((a,b)=>(a.lastDay??'').localeCompare(b.lastDay??''));
  const r=tests[0];focus=r.focus;mode=r.mode;config=r.config;kind=r.lastDay?'retest':'baseline';
  reason=(!report.metrics.average.current.adequate||!report.metrics.checkout.current.adequate)?'Match-Stichprobe noch nicht ausreichend. Nicht als Schwäche gewertet.':'Beide gemessenen Match-Ziele erreicht. Standardtest zur Kontrolle.';
 }
 // Do not encourage repeating the exact recommended drill on the same day.
 const canonical=createSession(mode,{id:'validation',playerId,startedAt:asOf,options:config}).config;
 const completedToday=rows.some(x=>x.day===today&&x.session.mode===mode&&configKey(x.session.mode,x.session.config)===configKey(x.session.mode,canonical));
 return {focus,kind,reason,mode,options:config,completedToday,nextDay:completedToday?shiftDay(today,1):today,evidence:report.metrics[focus],targetEvidence:config.target?measured.find(x=>x.target===config.target)??null:null,report,notice:'Match-Ziele und feste Trainingstests bleiben getrennt. Empfehlung ist eine Heuristik; weder Trainingswirkung noch Siegchance wird versprochen.'};
}
