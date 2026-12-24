import {playerProgress,challenges} from './progress.mjs';
import {completedTraining,calendarDay,shiftDay} from './player-history.mjs';
import {academyProgress} from './academy.mjs';
import {performanceCenter,trainingPerformance} from './performance.mjs';
import {careerHistory} from './career-extended.mjs';
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
const tiers=[
 ['sessions','Trainingseinheiten',[1,5,10,25,50,100,250,500]],
 ['darts','Trainingsdarts',[100,250,500,1000,2500,5000,10000,25000]],
 ['trainingDays','Trainingstage',[1,3,7,14,30,60,100,365]],
 ['streak','Tage am Stück',[2,3,5,7,14,21,30,60]],
 ['modes','Verschiedene Trainingsmodi',[2,5,10,15,20,25,30,35]],
 ['checkout','Trainingscheckouts',[1,5,10,25,50,100,250,500]],
 ['doubleHits','Exakte Trainingsdoppeltreffer',[5,10,25,50,100,250,500,1000]],
 ['tripleHits','Exakte Trainingstripletreffer',[5,10,25,50,100,250,500,1000]],
 ['academy','Verschiedene richtige Lernfragen',[5,10,25,50,100,250,500,900]],
 ['lessons','Abgeschlossene Lektionen',[1,3,5,8,10,12,15,18]],
 ['legs','Gespielte X01-Legs',[1,5,10,25,50,100,250,500]],
 ['wins','Gewonnene X01-Legs',[1,5,10,25,50,100,250,500]],
 ['ton','100+ Aufnahmen in X01',[1,5,10,25,50,100,250,500]],
 ['max','180er in X01',[1,2,5,10,20,50,100,250]],
 ['highFinish','100+ Finishes in X01',[1,2,5,10,20,50,100,250]],
 ['careerTitles','Karrieretitel',[1,2,3,5,10,20,30,50]]
];
export function motivationModel({training=[],academy=[],legs=[],competitions=[]},opts){
 const p=playerProgress({training,academy,legs},opts),rows=completedTraining(training,opts),a=academyProgress(academy,{...opts,scope:'all'}),x=performanceCenter(legs,opts),t=trainingPerformance(training,opts),c=careerHistory(competitions,opts);
 const actual={sessions:rows.length,darts:p.trainingDarts,trainingDays:new Set(rows.map(r=>r.day)).size,streak:p.streak.longest,modes:new Set(rows.map(r=>r.session.mode)).size,checkout:p.trainingFinishes,doubleHits:sum(t.exactTargets.filter(x=>/^D/.test(x.target)),x=>x.hits),tripleHits:sum(t.exactTargets.filter(x=>/^T/.test(x.target)),x=>x.hits),academy:a.uniqueCorrect,lessons:a.lessons.filter(x=>x.complete).length,legs:x.metrics.legs.value,wins:x.metrics.wins.value,ton:x.metrics.atLeast100.value,max:x.metrics.atLeast180.value,highFinish:x.metrics.highFinishes100.value,careerTitles:c.titles.length};
 const achievements=tiers.flatMap(([k,label,targets])=>targets.map(target=>({id:'mega:'+k+':'+target,category:k,title:target.toLocaleString('de-DE')+' '+label,target,actual:actual[k],unlocked:actual[k]>=target})));
 const today=calendarDay(opts.asOf,opts.timeZone??'Europe/Berlin'),monthStart=today.slice(0,7)+'-01',monthly=rows.filter(x=>x.day>=monthStart),monthDays=new Set(monthly.map(x=>x.day)).size;
 const goals=[{id:'darts',title:'600 Trainingsdarts',target:600,actual:sum(monthly,x=>x.result.darts)},{id:'days',title:'An 10 Tagen trainieren',target:10,actual:monthDays},{id:'checkout',title:'30 Trainingscheckouts',target:30,actual:sum(monthly,x=>x.result.successes)}].map(g=>({...g,id:'monthly:'+monthStart+':'+g.id,done:g.actual>=g.target}));
 return {xp:p.xp,level:p.level,rank:p.rank,legacyAchievements:p.achievements,achievements,unlocked:achievements.filter(x=>x.unlocked).length,total:achievements.length,challenges:{...challenges(training,opts),monthly:goals,monthStart},careerTitles:c.titles,actual};
}
