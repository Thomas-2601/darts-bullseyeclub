import {performanceCenter,performancePeriods,trainingPerformance,matchOutcomes,performanceTimeline} from './performance.mjs';
import {diagnosePlayer,adaptivePlan} from './adaptive-coach.mjs';
import {calendarDay,shiftDay,completedTraining} from './player-history.mjs';
import {evaluate} from './training.mjs';
import {careerHistory} from './career-extended.mjs';
// AP06: Abweichung zum eigenen Referenzzeitraum (die 90 Tage vor dem Berichtszeitraum).
// Keine feste Zielvorgabe: Jede Kennzahl wird gegen das eigene Niveau davor gemessen.
export const REFERENCE_RULES={average3:{threshold:3,unit:'points',label:'3-Dart-Average'},first9:{threshold:3,unit:'points',label:'First 9'},checkoutPct:{threshold:5,unit:'pct',label:'Checkout-Quote'}};
export const MIN_REFERENCE_SAMPLE=30;
export function classifyDeviation(key,current,reference){
 const rule=REFERENCE_RULES[key];
 if(!rule)throw new RangeError('Unbekannte Kennzahl');
 const a=current.value,b=reference.value;
 if(a==null||b==null||(current.sample??0)<MIN_REFERENCE_SAMPLE||(reference.sample??0)<MIN_REFERENCE_SAMPLE)return {key,label:rule.label,status:'zu wenig Daten',current:a,reference:b,delta:null};
 const delta=a-b;
 const status=Math.abs(delta)<rule.threshold?'im Rahmen':delta>0?'besser':'schlechter';
 return {key,label:rule.label,status,current:a,reference:b,delta};
}
export function referenceComparison(legs,options,days){
 const today=calendarDay(options.asOf,options.timeZone);
 const current=performanceCenter(legs,{...options,fromDay:shiftDay(today,1-days),toDay:today});
 const reference=performanceCenter(legs,{...options,fromDay:shiftDay(today,-(89+days)),toDay:shiftDay(today,-days)});
 return {referenceDays:90,rows:Object.keys(REFERENCE_RULES).map(k=>classifyDeviation(k,current.metrics[k],reference.metrics[k]))};
}
export function playerReport(data,{days=7,...opts}){
 if(![7,30,90,365].includes(days))throw new RangeError('report period');
 const p=performancePeriods(data.legs??[],opts,[days])[0],today=calendarDay(opts.asOf,opts.timeZone),from=shiftDay(today,1-days);
 const rows=completedTraining(data.training??[],opts).filter(x=>x.day>=from),t=trainingPerformance(rows.map(x=>x.session),opts);
 const diagnosis=diagnosePlayer(data,opts),plan=adaptivePlan(data,{...opts,minutes:20,goal:'auto'});
 return {type:'period',days,reference:referenceComparison(data.legs??[],opts,days),from,to:today,playerId:opts.playerId,performance:p.current,previous:p.previous,delta:p.delta,timeline:performanceTimeline(data.legs??[],{...opts,fromDay:from,toDay:today,bucket:days<=30?'day':days<=90?'week':'month'}),matchOutcomes:Array.isArray(data.matches)?matchOutcomes(data.matches,{...opts,fromDay:from,toDay:today}):null,training:t,diagnosis:{skill:diagnosis.skill,evidence:diagnosis.evidence},recommendations:plan.blocks.map(b=>({mode:b.mode,options:b.options,reason:b.reason,estimatedMinutes:b.estimatedMinutes})),notes:['Gleiche Zeitfenster und Filter; Zeiträume inklusive Kalendertag.','Differenzen sind keine Prognosen; kleine Stichproben können stark schwanken.','Coach nutzt die letzten 30 Tage, nicht nur den Berichtszeitraum.']};
}
export function matchReport(legs,{matchId,...opts}){
 if(typeof matchId!=='string'||!matchId)throw new TypeError('matchId required');
 const selected=legs.filter(l=>l.matchId===matchId);
 if(!selected.length)throw new Error('Match fehlt');
 const players=[...new Set(selected.flatMap(l=>l.players.filter(p=>!p.isBot).map(p=>p.playerId)))];
 return {type:'match',matchId,players:players.map(playerId=>performanceCenter(selected,{...opts,playerId})),note:'Leg-Ergebnisse aus abgeschlossenen Legs. Kein Match-Sieger aus Leg-Summen abgeleitet.'};
}
export function trainingReport(session){
 const r=evaluate(session);if(!r.done)throw new Error('Training noch offen');
 return {type:'training',sessionId:session.id,mode:session.mode,config:session.config,darts:r.darts,score:r.score,scoreUnit:r.scoreUnit??'Modusabhängiger Score',reason:r.reason,targets:Object.entries(r.targets).map(([field,t])=>({field,...t,pct:t.attempts?100*t.hits/t.attempts:null})),checkout:{attempts:r.attempts,successes:r.successes,pct:r.attempts?100*r.successes/r.attempts:null},history:r.history};
}
export function seasonReport(competitions,opts){return {type:'season-history',...careerHistory(competitions,opts)};}
