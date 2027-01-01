import {divisionNames,seasonSummary,standings,createCup,careerRecords} from './career.mjs';
import {summarizeLegs} from './statistics.mjs';
import {calendarDay,shiftDay} from './player-history.mjs';
export const MAJORS=Object.freeze([
 Object.freeze({id:'club-open',title:'Clubhouse Open',minDivision:3,maxRank:4}),
 Object.freeze({id:'masters-cup',title:'Clubhouse Masters',minDivision:7,maxRank:4}),
 Object.freeze({id:'championship',title:'Clubhouse Championship',minDivision:9,maxRank:2})
]);
export function majorEligibility(season){
 const s=seasonSummary(season),tier=season.ladderVersion===2?season.division:0;
 return MAJORS.map(m=>({...m,qualified:s.complete&&tier>=m.minDivision&&s.rank<=m.maxRank,reason:!s.complete?'Saison noch offen':tier<m.minDivision?'Division zu niedrig':s.rank>m.maxRank?'Platzierung nicht ausreichend':'Qualifiziert'}));
}
export function createCareerMajor(season,majorId,{legsToWin=3}={}){
 const m=majorEligibility(season).find(x=>x.id===majorId);if(!m?.qualified)throw new Error('Nicht qualifiziert');
 return {...createCup({season,cupId:'major-'+m.id,legsToWin}),majorId,title:m.title,sourceSeasonId:season.id};
}
export function careerCalendar(season,{firstDay,intervalDays=7}){
 shiftDay(firstDay,0);if(!Number.isInteger(intervalDays)||intervalDays<1||intervalDays>30)throw new RangeError('intervalDays');
 const rounds=[...new Set(season.fixtures.map(f=>f.round))].sort((a,b)=>a-b);
 return rounds.map((r,i)=>({round:r,plannedDay:shiftDay(firstDay,i*intervalDays),fixtures:season.fixtures.filter(f=>f.round===r).map(f=>({id:f.id,home:f.home,away:f.away,result:f.result?{homeLegs:f.result.homeLegs,awayLegs:f.result.awayLegs,endedAt:f.result.endedAt}:null})),complete:season.fixtures.filter(f=>f.round===r).every(f=>f.result)}));
}
export function careerHistory(competitions,{playerId,asOf,timeZone='Europe/Berlin'}){
 if(typeof playerId!=='string'||!Number.isFinite(Date.parse(asOf)))throw new TypeError('playerId/asOf');
 const cs=competitions.filter(c=>c.playerId===playerId),seen=new Set();
 const seasons=[],titles=[],rivals=new Map();
 for(const c of cs){
  if(seen.has(c.id))throw new Error('Duplicate competition');seen.add(c.id);
  const fixtures=c.fixtures.map(f=>f.result&&Date.parse(f.result.endedAt)>Date.parse(asOf)?{...f,result:null}:f);
  const filtered={...c,fixtures};
  if(c.type==='league'){
   const s=seasonSummary(filtered);
   seasons.push({id:c.id,seasonNo:c.seasonNo,division:c.division,divisionName:divisionNames(c)[c.division-1],complete:s.complete,rank:s.rank,movement:s.movement,played:standings(filtered).find(x=>x.id===playerId)?.played??0});
   if(s.complete&&s.rank===1)titles.push({id:c.id,title:divisionNames(c)[c.division-1]+' Meister',type:'league'});
  }else if(c.champion===playerId&&fixtures.every(f=>f.result))titles.push({id:c.id,title:c.title??'Pokal',type:c.majorId?'major':'cup'});
  for(const f of fixtures.filter(f=>f.result&&(f.home===playerId||f.away===playerId))){
   const id=f.home===playerId?f.away:f.home,p=c.players.find(x=>x.id===id);const r=rivals.get(id)??{id,name:p.name,played:0,wins:0,losses:0,legsFor:0,legsAgainst:0};
   r.played++;r.wins+=Number(f.result.winnerId===playerId);r.losses+=Number(f.result.winnerId!==playerId);
   r.legsFor+=f.home===playerId?f.result.homeLegs:f.result.awayLegs;r.legsAgainst+=f.home===playerId?f.result.awayLegs:f.result.homeLegs;rivals.set(id,r);
  }
 }
 const adapted=careerRecords(cs.map(c=>({...c,fixtures:c.fixtures.filter(f=>f.result&&Date.parse(f.result.endedAt)<=Date.parse(asOf))})));
 return {playerId,asOf,day:calendarDay(asOf,timeZone),seasons:seasons.sort((a,b)=>a.seasonNo-b.seasonNo),titles,rivals:[...rivals.values()].sort((a,b)=>b.played-a.played||a.id.localeCompare(b.id)),statistics:summarizeLegs(adapted.flatMap(x=>x.legs),{playerId})[0]??null};
}
