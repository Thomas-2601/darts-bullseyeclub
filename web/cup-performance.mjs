import * as C from './double-cup.mjs';
import {verifyCupArchive,verifyArchivedMatch} from './verified-backup.mjs';
import {summarizeEngineMatches} from '../modules/src/engine-adapter.mjs';

export function tournamentReport(cup,matchRecords){
 const byId=new Map();
 for(const r of matchRecords){if(byId.has(r.id))throw Error('Doppelte Match-ID');byId.set(r.id,r);}
 const checked=new Map();
 verifyCupArchive(cup,byId,checked);
 const view=C.cupView(cup),state=C.cupState(cup),adapted=cup.links.map(l=>checked.get(l.recordId)?.adapted??verifyArchivedMatch(byId.get(l.recordId)).adapted);
 const metrics=new Map(summarizeEngineMatches(adapted).map(x=>[x.playerId,x]));
 const placements=new Map((view.placements??[]).map(x=>[x.name,x.place]));
 const rows=cup.players.map(p=>{
  const a=metrics.get(p.id);
  if(!a)return {id:p.id,name:p.name,rank:placements.get(p.name)??null,matches:0,wins:0,losses:0,legs:0,legWins:0,average:null,first9:null,checkout:null,checkoutAttempts:0,highFinish:null,n180:0,darts:0};
  return {id:p.id,name:p.name,rank:placements.get(p.name)??null,matches:a.finishedMatches,wins:a.matchWins,losses:a.finishedMatches-a.matchWins,legs:a.legs,legWins:a.wins,average:a.average3,first9:a.first9Average,checkout:a.checkoutDartPct,checkoutAttempts:a.checkoutAttempts,highFinish:a.highFinish,n180:a.n180,darts:a.knownDarts};
 }).sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||b.wins-a.wins||(b.average??-1)-(a.average??-1)||a.name.localeCompare(b.name));
 const results=cup.links.map(l=>{
  const r=byId.get(l.recordId),m=state.matches.get(l.matchId),score=r.record.players.map(p=>p.legsWon);
  return {matchId:l.matchId,recordId:r.id,date:r.date,a:m.aName,b:m.bName,winner:m.winner,score};
 });
 const played=results.length,ready=view.rows.filter(r=>r.ready);
 return {version:1,tournamentId:cup.id,name:cup.name,finished:view.finished,champion:view.champion,participants:cup.players.length,matchesPlayed:played,ready,rows,results};
}
export function tournamentHistory(cups){
 const complete=[],active=[];
 for(const c of cups){
  const v=C.cupView(c),item={id:c.id,name:c.name,createdAt:c.createdAt,participants:c.players.length,played:v.completed,ready:v.rows.filter(r=>r.ready).length,champion:v.champion};
  (v.finished?complete:active).push(item);
 }
 const dateSort=(a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt);
 return {active:active.sort(dateSort),complete:complete.sort(dateSort)};
}
