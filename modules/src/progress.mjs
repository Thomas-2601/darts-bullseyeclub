import {completedTraining,calendarDay,shiftDay,streak,configKey} from './player-history.mjs';
import {academyProgress,recordAnswer} from './academy.mjs';
import {summarizeLegs} from './statistics.mjs';
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export const RANKS=Object.freeze(['Einsteiger','Rookie','Hobbyspieler','Fortgeschritten','Vereinsspieler','Ligaspieler','Experte','Meister','Champion']);
const badge=(id,title,actual,target)=>({id,title,actual,target,unlocked:actual>=target});
function personalRecords(rows){
  const best=new Map();
  for(const x of rows){
    const {session:s,result:r}=x,key=configKey(s.mode,s.config);
    const clock=s.mode.endsWith('-clock')||s.mode==='score-race';
    if(clock&&r.reason!==(s.mode==='score-race'?'goal':'complete'))continue;
    const value=clock?r.darts:r.score,prev=best.get(key);
    if(!prev||(clock?value<prev.value:value>prev.value))best.set(key,{mode:s.mode,config:s.config,sessionId:s.id,date:s.endedAt,value,metric:clock?'darts':'score',reason:r.reason});
  }
  return [...best.values()];
}
export function playerProgress({training=[],academy=[],legs=[]},{playerId,asOf,timeZone='Europe/Berlin'}={}){
  const today=calendarDay(asOf,timeZone),rows=completedTraining(training,{playerId,asOf,timeZone});
  if(legs.some(l=>!Number.isFinite(Date.parse(l.date))))throw new RangeError('Invalid leg timestamp');
  const validLegs=legs.filter(l=>Date.parse(l.date)<=Date.parse(asOf));
  const stats=summarizeLegs(validLegs,{playerId,excludeBots:true})[0]??null;
  const acad=academyProgress(academy,{playerId,asOf,timeZone});
  const dayXP=new Map();
  for(const x of rows){
    const p=dayXP.get(x.day)??{training:0,academy:0};
    p.training=Math.min(200,p.training+Math.min(60,x.result.darts));dayXP.set(x.day,p);
  }
  const seen=new Set();
  const correctAnswers=academy.filter(x=>x?.playerId===playerId&&Date.parse(x.answeredAt)<=Date.parse(asOf)).map(recordAnswer).sort((a,b)=>Date.parse(a.answeredAt)-Date.parse(b.answeredAt)||a.id.localeCompare(b.id));
  for(const a of correctAnswers){
    if(!a.correct||seen.has(a.questionId))continue;
    seen.add(a.questionId);
    const day=calendarDay(a.answeredAt,timeZone),p=dayXP.get(day)??{training:0,academy:0};
    p.academy=Math.min(50,p.academy+5);dayXP.set(day,p);
  }
  const xp=sum([...dayXP.values()],p=>p.training+p.academy),level=Math.floor(Math.sqrt(xp/100))+1;
  const levelStart=100*(level-1)**2,nextLevelXP=100*level**2;
  const dayDarts=new Map();for(const x of rows)dayDarts.set(x.day,(dayDarts.get(x.day)??0)+x.result.darts);
  const days=[...dayDarts].filter(([,n])=>n>=5).map(([d])=>d),series=streak(days,today);
  const darts=sum(rows,x=>x.result.darts),finishes=sum(rows,x=>x.result.successes),completedLessons=acad.lessons.filter(l=>l.complete).length;
  const achievements=[
    badge('first-training','Erstes Training',rows.length,1),badge('training-10','10 Trainingseinheiten',rows.length,10),badge('training-50','50 Trainingseinheiten',rows.length,50),
    badge('darts-100','100 Trainingsdarts',darts,100),badge('darts-1000','1.000 Trainingsdarts',darts,1000),badge('darts-5000','5.000 Trainingsdarts',darts,5000),
    badge('checkout-10','10 Trainingsfinishes',finishes,10),badge('checkout-100','100 Trainingsfinishes',finishes,100),
    badge('streak-3','3 Tage am Stück',series.longest,3),badge('streak-7','7 Tage am Stück',series.longest,7),
    badge('lesson-1','Erste Lektion bestanden',completedLessons,1),badge('academy','Akademie-Grundlagen',completedLessons,acad.lessons.length),
    badge('first-180','Erste 180 in X01',stats?.n180??0,1),badge('finish-100','100+ Finish in X01',stats?.highFinish??0,100),
    badge('leg-10','10 X01-Legs gewonnen',stats?.wins??0,10)
  ];
  return {playerId,asOf,timeZone,xp,level,rank:RANKS[Math.min(RANKS.length-1,Math.floor((level-1)/2))],levelStart,nextLevelXP,levelProgress:(xp-levelStart)/(nextLevelXP-levelStart),trainingSessions:rows.length,trainingDarts:darts,trainingFinishes:finishes,streak:series,achievements,records:personalRecords(rows),academy:acad,x01:stats,xpByDay:[...dayXP].sort(([a],[b])=>a.localeCompare(b)).map(([day,p])=>({day,...p,total:p.training+p.academy}))};
}
export function challenges(training,{playerId,asOf,timeZone='Europe/Berlin'}={}){
  const today=calendarDay(asOf,timeZone),weekday=new Date(today+'T00:00:00Z').getUTCDay()||7,weekStart=shiftDay(today,1-weekday);
  const rows=completedTraining(training,{playerId,asOf,timeZone}),daily=rows.filter(x=>x.day===today),weekly=rows.filter(x=>x.day>=weekStart);
  const countDarts=rs=>sum(rs,x=>x.result.darts);
  const doubleAttempts=rs=>sum(rs,x=>sum(Object.entries(x.result.targets).filter(([k])=>/^D(?:[1-9]|1\d|20|B)$/.test(k)),([,v])=>v.attempts));
  const dailyGoals=[{id:'daily-darts',name:'30 Darts trainieren',target:30,actual:countDarts(daily)},{id:'daily-doubles',name:'15 gezielte Doppelwürfe',target:15,actual:doubleAttempts(daily)}];
  const dayDarts=new Map();for(const x of weekly)dayDarts.set(x.day,(dayDarts.get(x.day)??0)+x.result.darts);
  const weeklyGoals=[{id:'weekly-days',name:'An 3 Tagen mindestens 5 Darts trainieren',target:3,actual:[...dayDarts.values()].filter(n=>n>=5).length},{id:'weekly-darts',name:'150 Trainingsdarts',target:150,actual:countDarts(weekly)}];
  return {today,weekStart,daily:dailyGoals.map(g=>({...g,id:g.id+':'+today,done:g.actual>=g.target})),weekly:weeklyGoals.map(g=>({...g,id:g.id+':'+weekStart,done:g.actual>=g.target}))};
}
export function dashboardModel(data,opts){
  const p=playerProgress(data,opts),today=calendarDay(opts.asOf,opts.timeZone??'Europe/Berlin');
  const rows=completedTraining(data.training??[],opts),legs=(data.legs??[]).filter(l=>Date.parse(l.date)<=Date.parse(opts.asOf));
  const periods=[7,30].map(days=>{
    const from=shiftDay(today,1-days);
    const training=rows.filter(x=>x.day>=from);
    const selected=legs.filter(l=>calendarDay(l.date,opts.timeZone??'Europe/Berlin')>=from);
    const x01=summarizeLegs(selected,{playerId:opts.playerId,excludeBots:true})[0]??null;
    return {days,from,to:today,trainingSessions:training.length,trainingDarts:sum(training,x=>x.result.darts),x01};
  });
  const calendar=Array.from({length:30},(_,i)=>shiftDay(today,i-29)).map(day=>{
    const r=rows.filter(x=>x.day===day),selected=legs.filter(l=>calendarDay(l.date,opts.timeZone??'Europe/Berlin')===day);
    return {day,trainingDarts:sum(r,x=>x.result.darts),trainingSessions:r.length,average3:summarizeLegs(selected,{playerId:opts.playerId,excludeBots:true})[0]?.average3??null};
  });
  return {progress:p,periods,calendar,challenges:challenges(data.training??[],opts),recentTraining:rows.slice(-5).reverse().map(({session,result})=>({id:session.id,mode:session.mode,endedAt:session.endedAt,darts:result.darts,score:result.score,reason:result.reason}))};
}
