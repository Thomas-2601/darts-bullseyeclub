import {REFERENCE_ROWS} from './sparring-reference.mjs';
import {calendarDay,shiftDay} from '../modules/src/player-history.mjs';
import {BOT_TYPES} from './bot-preferences.mjs';
export const CHALLENGES=Object.freeze({equal:0,challenge:5,hard:10});
const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
const avg=(p,d)=>d?3*p/d:null;
const validDart=d=>Number.isInteger(d.creditedPoints)&&d.creditedPoints>=0&&d.creditedPoints<=60;
const known=(o,k)=>Object.hasOwn(o,k);
export function referenceLevels(type){
 if(!BOT_TYPES.includes(type))throw Error('Unbekannter Computer-Spielstil');
 return Array.from({length:10},(_,i)=>{
  const level=i+1,rows=REFERENCE_ROWS.filter(r=>r.type===type&&r.level===level);
  if(rows.length!==2||rows.some(r=>r.aborted||r.completed!==r.legs||!r.darts))throw Error('Simulationsreferenz unvollständig');
  return {level,type,average:avg(sum(rows,r=>r.points),sum(rows,r=>r.darts)),legs:sum(rows,r=>r.completed),first9:avg(sum(rows,r=>r.first9Points),9*sum(rows,r=>r.first9Legs)),seedAverages:rows.map(r=>avg(r.points,r.darts))};
 });
}
export function profileRows(matches,{playerId,asOf,timeZone='Europe/Berlin'}){
 if(typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(asOf)))throw Error('Spieler und Stichtag erforderlich');
 const today=calendarDay(asOf,timeZone),from=shiftDay(today,-89),seen=new Set(),rows=[];
 for(const m of [...matches].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||String(a.id).localeCompare(String(b.id)))){
  const r=m.record,i=m.playerIds?.indexOf(playerId)??-1,t=Date.parse(m.date);
  if(typeof m.id!=='string'||!m.id||seen.has(m.id)||i<0||!Number.isFinite(t)||t>Date.parse(asOf)||r?.finished!==true||r.config?.mode!==501||r.config.start!=='straight'||r.config.end!=='double'||!Array.isArray(r.players)||r.players.length!==m.playerIds.length||!r.players[i]||r.players[i].bot!=null||new Set(m.playerIds).size!==m.playerIds.length||!Array.isArray(r.log))continue;
  const day=calendarDay(m.date,timeZone);if(day<from)continue;
  if(r.log.some(d=>!d||!Number.isInteger(d.player)||d.player<0||d.player>=r.players.length||!validDart(d)))continue;
  const darts=r.log.filter(d=>d.player===i);if(!darts.length)continue;
  const other=r.players[1-i],opponentDarts=r.log.filter(d=>d.player===1-i);
  const duel=r.players.length===2&&r.config.botVersion===4&&Number.isInteger(other?.bot)&&other.bot>=1&&other.bot<=10&&BOT_TYPES.includes(other.type)&&m.playerIds[1-i]?.startsWith('bot:')&&[0,1].includes(r.winner)&&opponentDarts.length;
  rows.push({id:m.id,day,date:m.date,darts:darts.length,points:sum(darts,d=>d.creditedPoints),duel:duel?{level:other.bot,type:other.type,won:r.winner===i,darts:opponentDarts.length,points:sum(opponentDarts,d=>d.creditedPoints)}:null});seen.add(m.id);
 }
 return rows;
}
function summarize(rows){
 const darts=sum(rows,r=>r.darts),points=sum(rows,r=>r.points),days=new Set(rows.map(r=>r.day)).size;
 const byDay=new Map();for(const r of rows){const a=byDay.get(r.day)??[];a.push(r);byDay.set(r.day,a);}
 const means=[...byDay.values()].map(a=>avg(sum(a,r=>r.points),sum(a,r=>r.darts))).sort((a,b)=>a-b);
 const median=means.length?(means[Math.floor((means.length-1)/2)]+means[Math.floor(means.length/2)])/2:null;
 return {matches:rows.length,darts,days,average:avg(points,darts),medianDay:median,dayRange:means.length?[means[0],means.at(-1)]:null,sufficient:rows.length>=3&&darts>=90&&days>=2};
}
export function sparringCenter(matches,{playerId,asOf,timeZone='Europe/Berlin',type='balanced',estimate=40}={}){
 if(!Number.isFinite(estimate)||estimate<10||estimate>150)throw Error('Einstiegsschätzung: 10–150');
 const rows=profileRows(matches,{playerId,asOf,timeZone}),today=calendarDay(asOf,timeZone),recent=summarize(rows.filter(r=>r.day>=shiftDay(today,-29))),long=summarize(rows);
 const source=recent.sufficient?'30d':long.sufficient?'90d':'estimate',base=source==='30d'?recent.average:source==='90d'?long.average:estimate,refs=referenceLevels(type);
 const recommendations=Object.entries(CHALLENGES).map(([challenge,bonus])=>{
  const target=base+bonus,selected=[...refs].sort((a,b)=>Math.abs(a.average-target)-Math.abs(b.average-target)||a.level-b.level)[0];
  const sample=rows.filter(r=>r.duel?.type===type&&r.duel.level===selected.level),wins=sample.filter(r=>r.duel.won).length;
  return {challenge,target,selected,delta:selected.average-target,outside:target<Math.min(...refs.map(r=>r.average))||target>Math.max(...refs.map(r=>r.average)),history:{matches:sample.length,wins,playerAverage:avg(sum(sample,r=>r.points),sum(sample,r=>r.darts)),botAverage:avg(sum(sample,r=>r.duel.points),sum(sample,r=>r.duel.darts))}};
 });
 return {playerId,asOf,timeZone,source,base,estimate,type,recent,long,recommendations,note:'Referenz: je Stil und Stufe 10.000 simulierte Solo-501-Legs (2 Seeds). Keine Prognose der Siegchance im Duell. Die Stufe bleibt im Match fest; feine Zielstärke steht separat im 501-Testmodus zur Verfügung.'};
}
export function sparringChoice(report,challenge){
 if(!known(CHALLENGES,challenge))throw Error('Unbekanntes Sparringziel');
 const result=report.recommendations.find(r=>r.challenge===challenge);if(!result)throw Error('Empfehlung fehlt');
 return result;
}
