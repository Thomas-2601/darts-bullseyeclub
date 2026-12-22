// Deterministic adaptive training ladder; no persistent state or engine changes.
// Each accepted observation is the first matching completed test on its local day.
import {calendarDay,shiftDay,completedTraining,configKey} from './player-history.mjs';
import {createSession} from './training.mjs';
const stages=(list)=>Object.freeze(list.map(x=>Object.freeze({...x,options:Object.freeze(x.options)})));
const scoring=stages([30,45,60,80,100,120].map(n=>({label:n+'+ Punkte je Aufnahme',mode:'ton-hunt',options:{threshold:n,rounds:10},pass:70,fail:30,metric:'successes'})));
const doubles=t=>stages([10,20,30,40,50,60].map(n=>({label:t+' · '+n+' % Zielquote',mode:'segment',options:{target:t,limit:30},pass:n,fail:Math.max(0,n-10),metric:'target'})));
const checkout=stages([40,60,80,100,121,170].map(n=>({label:'Rest '+n+' · 3 Darts',mode:'checkout-random',options:{min:n,max:n,darts:3,attempts:10},pass:50,fail:20,metric:'successes'})));
export const TRAINING_LADDERS=Object.freeze([
 {id:'scoring',title:'Scoring',stages:scoring},
 {id:'D20',title:'D20',stages:doubles('D20')},
 {id:'D16',title:'D16',stages:doubles('D16')},
 {id:'checkout',title:'Checkout',stages:checkout}
].map(Object.freeze));
const distance=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
function rate(row,stage){
 const r=row.result;
 if(stage.metric==='target'){
  const t=r.targets[stage.options.target];if(t?.attempts!==30)return null;return {hits:t.hits,attempts:t.attempts,pct:100*t.hits/t.attempts};
 }
 const n=stage.mode==='ton-hunt'?r.round:r.attempts;
 const hits=stage.mode==='ton-hunt'?r.score:r.successes;
 return n===10?{hits,attempts:n,pct:100*hits/n}:null;
}
function replay(track,rows,opts,today){
 const configs=track.stages.map(s=>configKey(s.mode,createSession(s.mode,{id:'validation',playerId:opts.playerId,startedAt:opts.asOf,options:s.options}).config));
 let level=0,streak=0,low=0,lastDay=null;const observations=[],transitions=[];
 for(const row of rows){
  const stage=track.stages[level];
  if(row.day===lastDay||configKey(row.session.mode,row.session.config)!==configs[level])continue;
  const r=rate(row,stage);if(!r)continue;
  if(lastDay&&distance(lastDay,row.day)>28){streak=0;low=0;}
  lastDay=row.day;
  const pass=r.pct>=stage.pass,fail=!pass&&r.pct<=stage.fail;
  streak=pass?streak+1:0;low=fail?low+1:0;
  observations.push({id:row.session.id,day:row.day,level:level+1,...r,classification:pass?'pass':fail?'low':'middle'});
  let next=level;
  if(streak>=3&&level<track.stages.length-1)next=level+1;
  else if(low>=3&&level>0)next=level-1;
  if(next!==level){transitions.push({day:row.day,from:level+1,to:next+1,reason:next>level?'promotion':'step-back'});level=next;streak=0;low=0;}
  else{streak=Math.min(3,streak);low=Math.min(3,low);}
 }
 const expired=lastDay&&distance(lastDay,today)>28;
 if(expired){streak=0;low=0;}
 const stage=track.stages[level];
 // Three adjacent four-week windows, latest can include the current partial day.
 const milestones=Array.from({length:3},(_,i)=>{
  const to=shiftDay(today,-(2-i)*28),from=shiftDay(to,-27);
  const x=observations.filter(o=>o.day>=from&&o.day<=to),changes=transitions.filter(t=>t.day>=from&&t.day<=to);
  const startLevel=transitions.filter(t=>t.day<from).at(-1)?.to??1,endLevel=transitions.filter(t=>t.day<=to).at(-1)?.to??1;
  return {from,to,tests:x.length,passes:x.filter(o=>o.classification==='pass').length,low:x.filter(o=>o.classification==='low').length,startLevel,endLevel,changes:changes.length};
 });
 return {id:track.id,title:track.title,level:level+1,totalLevels:track.stages.length,stage,passStreak:streak,lowStreak:low,lastDay,available:lastDay!==today,nextDay:lastDay===today?shiftDay(today,1):today,expired:Boolean(expired),mastered:level===track.stages.length-1&&streak>=3,observations:observations.slice(-12),totalTests:observations.length,transitions,milestones};
}
export function trainingLadders(records,{playerId,asOf,timeZone='Europe/Berlin'}={}){
 const today=calendarDay(asOf,timeZone),opts={playerId,asOf,timeZone},rows=completedTraining(records,opts);
 const tracks=TRAINING_LADDERS.map(t=>replay(t,rows,opts,today));
 const next=tracks.filter(t=>t.available).sort((a,b)=>(a.lastDay??'').localeCompare(b.lastDay??'')||TRAINING_LADDERS.findIndex(t=>t.id===a.id)-TRAINING_LADDERS.findIndex(t=>t.id===b.id))[0]??null;
 return {playerId,today,timeZone,tracks,next:next?.id??null,note:'Drei bestandene Tests an verschiedenen Tagen: eine Stufe höher. Drei niedrige Tests: eine Stufe zurück (außer Stufe 1). Dazwischen bleibt die Stufe gleich. Nach mehr als 28 Tagen Pause werden Serien zurückgesetzt. Pro Bereich zählt der erste passende abgeschlossene Test je Tag. Ausbildungsstufen sind keine offiziellen Leistungsstufen oder gemessenen Gegnerstärken.'};
}
