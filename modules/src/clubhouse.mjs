import {performanceCenter} from './performance.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
import {questions,checkAnswer} from './academy.mjs';
// Private local leaderboard, not online competition. Only two-person human 501 SI/DO.
export function friendLeaderboard(legs,people,{asOf,timeZone='Europe/Berlin',days=30}={}){
 if(![7,30,90,365].includes(days)||!Array.isArray(people)||new Set(people.map(p=>p.id)).size!==people.length)throw Error('Ungültige Rangliste');
 const ids=new Set(people.map(p=>p.id)),today=calendarDay(asOf,timeZone),fromDay=shiftDay(today,1-days);
 const selected=legs.filter(l=>l.mode===501&&l.inRule==='straight'&&l.players.length===2&&l.players.every(p=>!p.isBot&&ids.has(p.playerId)&&p.visits.length&&p.visits.every(v=>v.outRule==='double')));
 const rows=people.map(p=>{
  const m=performanceCenter(selected,{playerId:p.id,asOf,timeZone,fromDay,toDay:today,mode:501,outRule:'double'}).metrics;
  const eligible=m.legs.value>=5&&m.knownDarts.value>=90&&m.average3.value!=null;
  return {id:p.id,name:p.name,legs:m.legs.value,knownDarts:m.knownDarts.value,wins:m.wins.value,average:m.average3.value,checkout:m.checkoutPct.value,checkoutAttempts:m.checkoutAttempts.value,eligible,rank:null};
 }).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||(b.average??-1)-(a.average??-1)||a.id.localeCompare(b.id));
 let rank=0,previous=null;rows.forEach((r,i)=>{if(r.eligible){if(r.average!==previous)rank=i+1;r.rank=rank;previous=r.average;}});
 return {fromDay,toDay:today,rows,minimum:{legs:5,darts:90}};
}
export function personalRecords(legs,opts){
 const m=performanceCenter(legs.filter(l=>l.inRule==='straight'),{...opts,mode:501,outRule:'double'}).metrics;
 return {legs:m.legs.value,highestVisit:m.maxVisit.value,highestFinish:m.highFinish.value,shortestWonLeg:m.bestWonDarts.value,n180:m.atLeast180?.value??0};
}
// Separate exam from spaced-repetition history. Pure deterministic selection.
// Non-cryptographic fixed seed; not a proctored exam or official certification.
export function createCheckoutExam({examId,playerId,seed,startedAt,level='intermediate'}={}){
 if(typeof examId!=='string'||!examId||typeof playerId!=='string'||!playerId||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isFinite(Date.parse(startedAt))||!['beginner','intermediate','advanced'].includes(level))throw Error('Ungültige Prüfungsoptionen');
 const [lo,hi]=({beginner:[2,40],intermediate:[41,100],advanced:[101,170]})[level];
 const pool=questions({kind:'route',scope:'all'}).filter(q=>q.rule==='double'&&q.darts===3&&q.rest>=lo&&q.rest<=hi);
 if(pool.length<10)throw Error('Zu wenige Fragen');
 let x=seed>>>0;
 for(let i=pool.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;const j=x%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 return {schemaVersion:1,id:examId,playerId,seed,startedAt,level,questionIds:pool.slice(0,10).map(q=>q.id),answers:[]};
}
export function checkoutExamState(exam){
 const base=createCheckoutExam({examId:exam.id,playerId:exam.playerId,seed:exam.seed,startedAt:exam.startedAt,level:exam.level});
 if(JSON.stringify(base.questionIds)!==JSON.stringify(exam.questionIds)||!Array.isArray(exam.answers)||exam.answers.length>10)throw Error('Ungültiger Prüfungsverlauf');
 const lookup=new Map(questions({kind:'route',scope:'all'}).map(q=>[q.id,q]));
 const results=exam.answers.map((a,i)=>{if(a.questionId!==exam.questionIds[i]||!Array.isArray(a.route)||a.route.length<1||a.route.length>3||a.route.some(x=>typeof x!=='string'||x.length>8))throw Error('Ungültige Antwort');return {...a,...checkAnswer(a.questionId,a.route)};});
 const done=results.length===10,correct=results.filter(r=>r.correct).length;
 return {done,correct,answered:results.length,passed:done&&correct>=8,question:done?null:lookup.get(exam.questionIds[results.length]),results};
}
export function answerCheckoutExam(exam,route){
 const r=checkoutExamState(exam);if(r.done)throw Error('Prüfung beendet');
 const next={...exam,answers:[...exam.answers,{questionId:r.question.id,route}]};checkoutExamState(next);return next;
}
