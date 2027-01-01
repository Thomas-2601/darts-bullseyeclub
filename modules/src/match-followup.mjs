import {matchReview,reviewMatches} from './match-review.mjs';
import {createSession,evaluate} from './training.mjs';
import {calendarDay,configKey,shiftDay} from './player-history.mjs';
import {summarizeLegs} from './statistics.mjs';
const DAY_ZONE='Europe/Berlin';
export const FOLLOWUP_STEPS=Object.freeze(['baseline','practice1','practice2','retest']);
const stamp=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return Date.parse(x);};
const id=x=>{if(typeof x!=='string'||!x||x.length>200)throw Error('Ungültige ID');return x;};
const equal=(a,b)=>JSON.stringify(a,sorter)===JSON.stringify(b,sorter);
function sorter(k,v){return v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v;}
export function createFollowup(matches,{matchId,playerId,createdAt}={}){
 id(matchId);id(playerId);const t=stamp(createdAt),r=matchReview(matches.filter(m=>m.match.matchId===matchId),{matchId,playerId});
 if(!r||stamp(r.match.date)>t)throw Error('Abgeschlossenes eigenes Match erforderlich');
 const {mode,options,reason}=r.drill;
 const config=createSession(mode,{id:'validation',playerId,startedAt:createdAt,options}).config;
 return {schemaVersion:1,matchId,playerId,createdAt:new Date(t).toISOString(),mode,options,config,reason,links:[]};
}
function canonical(plan,matches){
 const p=createFollowup(matches,plan);
 if(!Array.isArray(plan.links)||plan.links.length>4||!equal({...plan,links:[]},p))throw Error('Ungültiger Nachtrainingsplan');
 return {...p,links:[...plan.links]};
}
function value(p,r){
 if(p.mode==='high-score')return {value:3*r.score/r.darts,unit:'average',hits:null,total:r.darts};
 if(p.mode==='segment'){const a=r.targets[p.options.target];return {value:100*a.hits/a.attempts,unit:'pct',hits:a.hits,total:a.attempts};}
 return {value:100*r.successes/r.attempts,unit:'pct',hits:r.successes,total:r.attempts};
}
// Observational transfer comparison: fixed before window and first five after
// the retest, matching only X01 rules and own completed matches.
function transfer(p,matches,retestEnd,asOf){
 const source=matches.find(m=>m.match.matchId===p.matchId);
 const rules=m=>{
  const ins=new Set(m.legs.map(l=>l.inRule)),outs=new Set(m.legs.flatMap(l=>l.players.flatMap(x=>x.visits.map(v=>v.outRule))));
  return ins.size===1&&outs.size===1&&[...ins][0]&&[...outs][0]?JSON.stringify([m.match.mode,[...ins][0],[...outs][0]]):null;
 };
 const key=rules(source),t=m=>stamp(m.match.date);
 const list=key?reviewMatches(matches,p.playerId).filter(m=>rules(m)===key&&t(m)<=stamp(asOf)):[];
 const before=list.filter(m=>t(m)<=stamp(p.createdAt)).slice(0,5);
 const after=retestEnd==null?[]:list.filter(m=>t(m)>stamp(retestEnd)).sort((a,b)=>t(a)-t(b)||a.match.matchId.localeCompare(b.match.matchId)).slice(0,5);
 const result=ls=>{
  const r=summarizeLegs(ls.flatMap(m=>m.legs),{playerId:p.playerId})[0];
  const enough=ls.length>=3&&r?.knownDarts>=90&&r.average3!==null;
  return {matches:ls.length,darts:r?.knownDarts??0,average:enough?r.average3:null,finishableVisits:r?.finishableVisits??0,finishableSuccess:r?.finishableVisitWins??0,finishPct:ls.length>=3&&r?.finishableVisits>=10?r.checkoutVisitPct:null};
 };
 const b=result(before),a=result(after);
 return {before:b,after:a,averageDelta:b.average!=null&&a.average!=null?a.average-b.average:null,finishDelta:b.finishPct!=null&&a.finishPct!=null?a.finishPct-b.finishPct:null};
}
export function followupProgress(plan,matches,records,{asOf,playerId=plan.playerId}={}){
 const p=canonical(plan,matches),now=stamp(asOf);
 if(p.playerId!==playerId||stamp(p.createdAt)>now)throw Error('Falscher Spieler oder zukünftiger Plan');
 const byId=new Map();
 for(const s of records){if(!s||typeof s.id!=='string'||byId.has(s.id))throw Error('Doppelte oder fehlende Training-ID');byId.set(s.id,s);}
 const used=new Set(),steps=[];let day=null;
 for(const [i,sid] of p.links.entries()){
  id(sid);if(used.has(sid))throw Error('Training bereits zugeordnet');used.add(sid);
  const s=byId.get(sid);
  if(!s||s.playerId!==p.playerId||s.mode!==p.mode||configKey(s.mode,s.config)!==configKey(p.mode,p.config))throw Error('Training passt nicht zum Nachtraining');
  if(stamp(s.startedAt)<stamp(p.createdAt)||stamp(s.endedAt)<stamp(s.startedAt)||stamp(s.endedAt)>now)throw Error('Training zeitlich ungültig');
  const startDay=calendarDay(s.startedAt,DAY_ZONE),endDay=calendarDay(s.endedAt,DAY_ZONE);
  if(day!==null&&startDay<=day)throw Error('Nächste Einheit frühestens am nächsten Kalendertag');
  const r=evaluate(s);if(!r.done)throw Error('Training nicht abgeschlossen');
  steps.push({phase:FOLLOWUP_STEPS[i],sessionId:sid,day:endDay,endedAt:s.endedAt,darts:r.darts,...value(p,r)});day=endDay;
 }
 const today=calendarDay(asOf,DAY_ZONE),next=p.links.length===4?null:FOLLOWUP_STEPS[p.links.length];
 const available=!!next&&(!day||today>day);
 const first=steps[0],last=steps[3];
 return {plan:p,steps,next,available,availableDay:next?(day?shiftDay(day,1):calendarDay(p.createdAt,DAY_ZONE)):null,complete:!next,baseline:first??null,retest:last??null,delta:first&&last?last.value-first.value:null,transfer:transfer(p,matches,last?.endedAt,asOf),darts:steps.reduce((n,s)=>n+s.darts,0)};
}
export function linkFollowup(plan,matches,records,{sessionId,asOf,playerId}){
 const r=followupProgress(plan,matches,records,{asOf,playerId});
 if(r.complete)throw Error('Nachtraining bereits beendet');
 const next={...r.plan,links:[...r.plan.links,id(sessionId)]};
 followupProgress(next,matches,records,{asOf,playerId});
 return next;
}
// Validate canonical provenance and session ownership across all plans.
export function followupPortfolio(plans,matches,records,{asOf,playerId,claimed=[]}){
 if(!Array.isArray(plans)||plans.length>100)throw Error('Maximal 100 Nachtrainingspläne');
 const keys=new Set(),used=new Set(claimed),out=[];
 for(const p of plans){
  if(keys.has(p.matchId))throw Error('Match bereits mit Nachtraining verknüpft');keys.add(p.matchId);
  const r=followupProgress(p,matches,records,{asOf,playerId});
  for(const sid of p.links){if(used.has(sid))throw Error('Training mehrfach zugeordnet');used.add(sid);}
  out.push(r);
 }
 return out;
}
