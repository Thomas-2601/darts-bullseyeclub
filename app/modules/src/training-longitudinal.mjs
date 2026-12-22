import {calendarDay,shiftDay,completedTraining,configKey} from './player-history.mjs';
import {createSession} from './training.mjs';
import {WEEK_PROTOCOLS} from './training-week.mjs';

const round=n=>Math.round(n*10)/10;
const monthAt=(day,offset)=>{
 const [year,month]=day.split('-').map(Number);
 const i=year*12+month-1+offset;
 return String(Math.floor(i/12)).padStart(4,'0')+'-'+String(i%12+1).padStart(2,'0');
};
function observation(x,p){
 const r=x.result,t=r.targets[p.options.target];
 const denominator=p.unit==='points'?1:p.mode==='segment'?t?.attempts??0:r.attempts;
 const numerator=p.unit==='points'?r.score:p.mode==='segment'?t?.hits??0:r.successes;
 return {id:x.session.id,day:x.day,date:x.session.endedAt,darts:r.darts,numerator,denominator,value:denominator?numerator/denominator*(p.unit==='percent'?100:1):null};
}
function aggregate(rows,p){
 const numerator=rows.reduce((n,x)=>n+x.numerator,0),denominator=rows.reduce((n,x)=>n+x.denominator,0);
 return {days:rows.length,from:rows[0]?.day??null,to:rows.at(-1)?.day??null,numerator,denominator,value:denominator?numerator/denominator*(p.unit==='percent'?100:1):null};
}
const dayDistance=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
// Independent of DOM/storage; volume uses every completed session, comparisons use one latest exact protocol per local day.
export function trainingLongitudinal(records,{playerId,asOf,timeZone='Europe/Berlin',months=12,retestDays=14}={}){
 if(![6,12].includes(months)||!Number.isInteger(retestDays)||retestDays<7||retestDays>90)throw new RangeError('Ungültiger Langzeitfilter');
 const today=calendarDay(asOf,timeZone),rows=completedTraining(records,{playerId,asOf,timeZone});
 const buckets=Array.from({length:months},(_,i)=>({month:monthAt(today,i-months+1),partial:i===months-1,darts:0,sessions:0,days:new Set()}));
 const monthIndex=new Map(buckets.map(b=>[b.month,b]));
 for(const x of rows){const b=monthIndex.get(x.day.slice(0,7));if(!b)continue;b.darts+=x.result.darts;b.sessions++;b.days.add(x.day);}
 const volume=buckets.map(({days,...b})=>({...b,activeDays:days.size}));
 const protocols=WEEK_PROTOCOLS.map(p=>{
  const canonical=createSession(p.mode,{id:'longitudinal-config',playerId,startedAt:asOf,options:p.options}).config;
  const key=configKey(p.mode,canonical),perDay=new Map();let totalTests=0;
  for(const x of rows){if(configKey(x.session.mode,x.session.config)!==key)continue;
   const o=observation(x,p);if(o.value==null)continue;totalTests++;perDay.set(x.day,o);
  }
  const tests=[...perDay.values()],latest=tests.at(-1)??null,recent=aggregate(tests.slice(-3),p),prior=aggregate(tests.slice(-6,-3),p);
  const comparable=prior.days===3&&recent.days===3;
  const delta=comparable?round(recent.value-prior.value):null;
  const ageDays=latest?dayDistance(latest.day,today):null;
  const status=!latest?'baseline':ageDays>=retestDays?'due':'current';
  return {...p,totalTests,testDays:tests.length,latest,prior,recent,delta,comparable,ageDays,status,nextDay:latest?shiftDay(latest.day,retestDays):today,tests:tests.slice(-12)};
 });
 const queue=protocols.filter(p=>p.status!=='current').sort((a,b)=>Number(b.status==='baseline')-Number(a.status==='baseline')||(a.latest?.day??'').localeCompare(b.latest?.day??'')||WEEK_PROTOCOLS.findIndex(p=>p.id===a.id)-WEEK_PROTOCOLS.findIndex(p=>p.id===b.id));
 const next=queue[0]??null;
 return {today,timeZone,months,retestDays,volume,totalDarts:volume.reduce((n,b)=>n+b.darts,0),totalSessions:volume.reduce((n,b)=>n+b.sessions,0),activeDays:volume.reduce((n,b)=>n+b.activeDays,0),protocols,queue:queue.map(p=>({id:p.id,title:p.title,status:p.status,nextDay:p.nextDay})),next:next?{id:next.id,title:next.title,mode:next.mode,options:next.options,status:next.status,nextDay:next.nextDay}:null,
 notice:'Monatsumfang: alle abgeschlossenen eigenen Trainings; laufender Monat unvollständig. Standardtests: identische Einstellungen, jeweils letzter Test je lokalem Kalendertag, höchstens drei Tage pro Vergleichsgruppe, mindestens sechs unterschiedliche Testtage für Δ. Ältere Tests außerhalb des Monatsfilters bleiben für Wiederholung fällig. Beobachtete Veränderungen, kein Nachweis einer Trainingswirkung.'};
}
