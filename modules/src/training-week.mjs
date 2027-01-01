import {calendarDay, shiftDay, completedTraining, configKey} from './player-history.mjs';
import {createSession} from './training.mjs';

export const WEEK_PROTOCOLS=Object.freeze([
 {id:'score',mode:'high-score',options:{rounds:10},title:'High Score · 30 Darts',unit:'points'},
 ...['T20','T19','D20','D16'].map(target=>({id:target,mode:'segment',options:{target,limit:30},title:target+' · 30 Darts',unit:'percent'})),
 {id:'finish40',mode:'finish-40',options:{darts:3,attempts:10},title:'Rest 40 · 10 Versuche',unit:'percent'}
].map(p=>Object.freeze({...p,options:Object.freeze(p.options)})));
const round=n=>Math.round(n*10)/10;
const metric=(rows,p,key)=>{
 const selected=rows.filter(x=>configKey(x.session.mode,x.session.config)===key);
 let numerator=0,denominator=0;
 for(const {result:r} of selected){
  if(p.unit==='points'){numerator+=r.score;denominator++;}
  else if(p.mode==='segment'){const t=r.targets[p.options.target];numerator+=t?.hits??0;denominator+=t?.attempts??0;}
  else {numerator+=r.successes;denominator+=r.attempts;}
 }
 const value=denominator?numerator/denominator*(p.unit==='percent'?100:1):null;
 return {sessions:selected.length,numerator,denominator,value:value==null?null:round(value)};
};
function period(rows,from,to){
 const days=Array.from({length:7},(_,i)=>({day:shiftDay(from,i),sessions:0,darts:0}));
 for(const x of rows){const d=days.find(d=>d.day===x.day);d.sessions++;d.darts+=x.result.darts;}
 return {from,to,days,sessions:rows.length,darts:days.reduce((s,d)=>s+d.darts,0),activeDays:days.filter(d=>d.sessions).length};
}
// Last two fully completed local calendar weeks (Monday–Sunday). Current week excluded.
export function trainingWeek(records,{playerId,asOf,timeZone='Europe/Berlin'}={}){
 const today=calendarDay(asOf,timeZone),dow=new Date(today+'T00:00:00Z').getUTCDay();
 const monday=shiftDay(today,-((dow+6)%7)),last=shiftDay(monday,-7),previous=shiftDay(monday,-14);
 const rows=completedTraining(records,{playerId,asOf,timeZone});
 const a=rows.filter(x=>x.day>=last&&x.day<monday),b=rows.filter(x=>x.day>=previous&&x.day<last);
 const protocols=WEEK_PROTOCOLS.map(p=>{
  const config=createSession(p.mode,{id:'weekly-protocol',playerId,startedAt:asOf,options:p.options}).config;
  const key=configKey(p.mode,config),current=metric(a,p,key),prior=metric(b,p,key);
  return {...p,current,prior,delta:current.value==null||prior.value==null?null:round((current.numerator/current.denominator-prior.numerator/prior.denominator)*(p.unit==='percent'?100:1))};
 });
 return {timeZone,current:period(a,last,shiftDay(monday,-1)),previous:period(b,previous,shiftDay(last,-1)),protocols,
 notice:'Zwei abgeschlossene Kalenderwochen (Mo–So). Zuordnung nach Trainingsende; nur abgeschlossene eigene Einheiten. Leistungswerte nur bei identischen Standardprotokollen, fehlende Werte bleiben leer. Differenzen in Prozentpunkten bzw. Punkten je 30 Darts; kleine Stichproben sind keine Prognose.'};
}
