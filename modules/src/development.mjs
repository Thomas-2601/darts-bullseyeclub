import {performanceCenter} from './performance.mjs';
import {completedTraining} from './player-history.mjs';
import {normalizeGoals} from './level-center.mjs';
import {careerRecords,standings} from './career.mjs';
const DAY=86400000;
const id=x=>{if(typeof x!=='string'||!x.trim()||x.length>200)throw Error('Ungültige ID');return x;};
const time=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return Date.parse(x);};
const iso=n=>new Date(n).toISOString();
const between=(t,lo,hi)=>time(t)>=lo&&time(t)<hi;
const criteria={average:{legs:5,darts:90},checkout:{attempts:20}};
function metrics(legs,playerId,asOf){
 const m=performanceCenter(legs.filter(l=>l.inRule==='straight'),{playerId,asOf,mode:501,outRule:'double'}).metrics;
 return {average:m.average3.value,checkout:m.checkoutPct.value,legs:m.legs.value,darts:m.knownDarts.value,checkoutAttempts:m.checkoutAttempts.value,checkoutCoverage:m.checkoutCoverage.value};
}
const enough=(k,p)=>k==='average'?p.legs>=criteria.average.legs&&p.darts>=criteria.average.darts:k==='checkout'?p.checkoutAttempts>=criteria.checkout.attempts:true;
function period(data,p,lo,hi){
 const asOf=iso(hi),m=metrics((data.legs??[]).filter(l=>between(l.date,lo,hi)),p,asOf);
 const sessions=completedTraining(data.training??[],{playerId:p,asOf}).filter(x=>between(x.session.endedAt,lo,hi)&&time(x.session.startedAt)>=lo);
 return {...m,trainingDarts:sessions.reduce((sum,x)=>sum+x.result.darts,0),trainingSessions:sessions.length,trainingDays:new Set(sessions.map(x=>x.day)).size};
}
export function createDevelopmentCycle({cycleId,playerId,startedAt,days=28,goals}={}){
 id(cycleId);id(playerId);const start=time(startedAt);
 if(![7,28,56].includes(days))throw Error('7, 28 oder 56 Tage');
 return {schemaVersion:1,id:cycleId,playerId,startedAt:iso(start),endsAt:iso(start+days*DAY),days,goals:normalizeGoals(goals)};
}
function validateCycle(c){
 const canonical=createDevelopmentCycle({cycleId:c.id,playerId:c.playerId,startedAt:c.startedAt,days:c.days,goals:c.goals});
 if(c.schemaVersion!==1||canonical.endsAt!==c.endsAt)throw Error('Ungültiger Entwicklungszyklus');return canonical;
}
export function appendDevelopmentCycle(existing,cycle){
 if(!Array.isArray(existing)||existing.length>=100)throw Error('Maximal 100 Entwicklungszyklen');
 const c=validateCycle(cycle);
 if(existing.some(x=>x.id===c.id))throw Error('Zyklus-ID existiert');
 if(existing.some(x=>x.playerId===c.playerId&&time(x.startedAt)<time(c.endsAt)&&time(c.startedAt)<time(x.endsAt)))throw Error('Zeitraum überschneidet sich mit bestehendem Zyklus');
 return [...existing,c];
}
export function developmentCycleReport(c,data,{playerId,asOf}={}){
 c=validateCycle(c);if(c.playerId!==playerId)throw Error('Falscher Spieler');
 const start=time(c.startedAt),end=time(c.endsAt),now=time(asOf);
 if(now<start)throw Error('Zyklus noch nicht gestartet');
 const elapsed=Math.min(now,end)-start, cutoff=Math.min(now+1,end); // half-open end; include current exact ms while ongoing
 const p=period(data,playerId,start,cutoff),baseline=period(data,playerId,start-elapsed,start);
 const complete=now>=end;
 const goals=Object.entries(c.goals).map(([key,target])=>{
  const value=p[key],sufficient=value!=null&&enough(key,p);
  return {key,target,value,sufficient,sample:key==='average'?p.darts:key==='checkout'?p.checkoutAttempts:p.trainingSessions,
   delta:sufficient&&baseline[key]!=null&&enough(key,baseline)?value-baseline[key]:null,
   state:!sufficient?(complete?'insufficient':'collecting'):value>=target?(complete?'achieved':'on-target'):complete?'missed':'in-progress'};
 });
 return {cycle:c,complete,elapsedDays:elapsed/DAY,current:p,baseline,goals,achieved:goals.filter(g=>g.state==='achieved').length,notice:'Exakte Zeitfenster; Ausgangsperiode gleich lang wie bisherige Laufzeit. 501 Straight-In / Double-Out. Spiele zählen nach Abschlusszeit, Training muss vollständig im Zeitraum liegen.'};
}
// A season mission is explicitly stored before the first result; no retroactive reward.
export function createSeasonMission(season,{createdAt,targetRank=4,targetWins,average=50,checkout=20}={}){
 if(season?.type!=='league'||!Array.isArray(season.fixtures)||season.fixtures.some(f=>f.result)||!Array.isArray(season.players))throw Error('Saisonziele nur vor dem ersten Ergebnis festlegen');
 const own=season.fixtures.filter(f=>f.home===season.playerId||f.away===season.playerId);
 const maxRank=season.players.length,w=targetWins??Math.ceil(own.length/2);
 if(!Number.isInteger(targetRank)||targetRank<1||targetRank>maxRank||!Number.isInteger(w)||w<1||w>own.length)throw Error('Ungültige Saisonziele');
 const g=normalizeGoals({average,checkout,trainingDarts:1});
 return {schemaVersion:1,seasonId:id(season.id),playerId:id(season.playerId),createdAt:iso(time(createdAt)),targetRank,targetWins:w,average:g.average,checkout:g.checkout};
}
export function seasonMissionReport(season,mission,{asOf,playerId}={}){
 if(season?.type!=='league'||mission?.schemaVersion!==1||mission.seasonId!==season.id||mission.playerId!==playerId||season.playerId!==playerId||time(asOf)<time(mission.createdAt))throw Error('Ungültiger Saisonbezug');
 const sanitized={...season,fixtures:season.fixtures.map(f=>({...f,result:null}))};
 const canonical=createSeasonMission(sanitized,{createdAt:mission.createdAt,targetRank:mission.targetRank,targetWins:mission.targetWins,average:mission.average,checkout:mission.checkout});
 if(JSON.stringify(canonical)!==JSON.stringify(mission))throw Error('Ungültige Missionsdefinition');
 if(season.fixtures.some(f=>f.result&&time(f.result.endedAt)<time(mission.createdAt)))throw Error('Saisonziel wurde nach einem Ergebnis angelegt');
 const c={...season,fixtures:season.fixtures.map(f=>f.result&&time(f.result.endedAt)>time(asOf)?{...f,result:null}:f)};
 const own=c.fixtures.filter(f=>f.home===playerId||f.away===playerId),played=own.filter(f=>f.result),wins=played.filter(f=>f.result.winnerId===playerId).length,complete=c.fixtures.every(f=>f.result);
 const table=standings(c),rank=table.find(r=>r.id===playerId)?.rank??null;
 // Only actual human fixture records and actual known attempts.
 const p=metrics(careerRecords([{...c,fixtures:played}]).flatMap(m=>m.legs),playerId,asOf);
 const state=(pass,sufficient=true)=>!sufficient?(complete?'insufficient':'collecting'):pass?(complete?'achieved':'on-target'):complete?'missed':'in-progress';
 const goals=[{key:'rank',target:mission.targetRank,value:played.length?rank:null,state:complete?state(rank<=mission.targetRank):'provisional'},
 {key:'wins',target:mission.targetWins,value:wins,state:state(wins>=mission.targetWins)},
 ...['average','checkout'].map(k=>({key:k,target:mission[k],value:p[k],state:state(p[k]>=mission[k],p[k]!=null&&enough(k,p)),sample:k==='average'?p.darts:p.checkoutAttempts}))];
 return {complete,played:played.length,total:own.length,goals,achieved:goals.filter(g=>g.state==='achieved').length};
}
