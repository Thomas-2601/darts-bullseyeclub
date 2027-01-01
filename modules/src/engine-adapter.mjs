// Adapter for Claude's 0.2.0 toRecord() output. No engine mutations, no guessed IDs or dates.
import {field,outAllowed} from './darts.mjs';
import {normalizeVisit,summarizeLegs} from './statistics.mjs';
function token(d){
  if(!d||typeof d!=='object')throw new TypeError('Invalid engine dart');
  if(d.num===0&&d.mult===0)return 'MISS';
  if(d.num===25&&[1,2].includes(d.mult))return d.mult===1?'SB':'DB';
  if(!Number.isInteger(d.num)||d.num<1||d.num>20||![1,2,3].includes(d.mult))throw new RangeError('Invalid engine field');
  return ['','S','D','T'][d.mult]+d.num;
}
function identity(record,meta){
  if(!record||!Array.isArray(record.players)||!record.players.length||!Array.isArray(record.visits)||!Array.isArray(record.log)||!Array.isArray(record.legResults))throw new TypeError('Expected engine record');
  if(typeof meta?.matchId!=='string'||!meta.matchId||!Number.isFinite(Date.parse(meta.date))||!Array.isArray(meta.playerIds)||meta.playerIds.length!==record.players.length||meta.playerIds.some(x=>typeof x!=='string'||!x)||new Set(meta.playerIds).size!==meta.playerIds.length)throw new TypeError('Provide matchId, date and distinct stable playerIds');
  if(!['straight','double','master'].includes(record.config?.end))throw new RangeError('Invalid out rule');
}
export function adaptEngineMatch(record,meta){
  identity(record,meta);
  const logs=new Map(), byLeg=new Map(), completed=new Set();
  for(const d of record.log){const l=logs.get(d.visit)??[];l.push(d);logs.set(d.visit,l);}
  for(const r of record.legResults){
    const key=r.set+':'+r.leg;
    if(completed.has(key)||!Number.isInteger(r.winner)||r.winner<0||r.winner>=record.players.length)throw new Error('Invalid leg result');
    completed.add(key);byLeg.set(key,record.players.map(()=>[]));
  }
  const seen=new Set();
  for(const v of record.visits){
    const key=v.set+':'+v.leg;
    if(!completed.has(key))continue; // no unfinished legs in historical stats
    if(seen.has(v.visit))throw new Error('Duplicate visit ID');seen.add(v.visit);
    const ds=logs.get(v.visit);
    if(!ds||ds.length!==v.darts||!Number.isInteger(v.player)||v.player<0||v.player>=record.players.length||ds.some((d,i)=>d.player!==v.player||d.leg!==v.leg||d.set!==v.set||d.dartNo!==i+1))throw new Error('Log/visit mismatch');
    if(!['three','bust','checkout','early'].includes(v.reason)||v.bust!==(v.reason==='bust')||ds.at(-1).checkout!==(v.reason==='checkout')||ds.at(-1).bust!==v.bust)throw new Error('Invalid visit reason');
    const darts=ds.map(d=>{
      const hit=token(d.hit),target=d.aim==null?null:token(d.aim);
      if(d.hit.points!==field(hit).points)throw new Error('Engine hit points disagree with field');
      let creditedPoints;
      if(record.version===2){
        if(d.attemptedPoints!==field(hit).points||!Number.isInteger(d.creditedPoints)||d.creditedPoints<0||d.creditedPoints>field(hit).points)throw new Error('Invalid v2 dart credits');
        if((d.voided||v.bust)&&d.creditedPoints!==0)throw new Error('Voided dart has credited points');
        if(v.bust&&d.voided!==true)throw new Error('Bust visit dart not marked voided');
        creditedPoints=d.creditedPoints;
      }else creditedPoints=d.voided||v.bust?0:d.points;
      // Explicitly recorded aim enables a derived intent classification.
      // No aim => unknown, even when a finish has occurred.
      const checkoutAttempt=target===null?null:field(target).points===d.remainingBefore&&outAllowed(target,record.config.end);
      return {hit,target,creditedPoints,checkoutAttempt};
    });
    byLeg.get(key)[v.player].push(normalizeVisit({scoredPoints:v.points,restBefore:ds[0].remainingBefore,bust:v.bust,finish:v.reason==='checkout',dartsThrown:v.darts,darts,outRule:record.config.end}));
  }
  const legs=record.legResults.map(r=>{
    const visits=byLeg.get(r.set+':'+r.leg);
    if(r.bullOff!==true&&(!visits[r.winner].at(-1)?.finish||visits.some((vs,i)=>i!==r.winner&&vs.some(v=>v.finish))))throw new Error('Leg winner and checkout disagree');
    return {legId:JSON.stringify([meta.matchId,r.set,r.leg]),setId:JSON.stringify([meta.matchId,r.set]),matchId:meta.matchId,date:meta.legDates?.[r.leg]??meta.date,mode:record.config.mode,inRule:record.config.start??null,
      players:record.players.map((p,i)=>({playerId:meta.playerIds[i],name:p.name,isBot:p.bot!=null,won:r.winner===i,visits:visits[i]}))};
  });
  return {legs,match:{matchId:meta.matchId,date:meta.date,mode:record.config.mode,finished:record.finished===true,winnerId:record.finished?meta.playerIds[record.winner]??null:null,participants:record.players.map((p,i)=>({playerId:meta.playerIds[i],name:p.name,isBot:p.bot!=null,setsWon:p.setsWon,legsWon:p.legsWon}))},ignoredOpenVisits:record.visits.filter(v=>!completed.has(v.set+':'+v.leg)).length};
}
export function summarizeEngineMatches(adapted){
  const legs=adapted.flatMap(x=>x.legs), rows=summarizeLegs(legs);
  const players=new Map(rows.map(r=>[r.playerId,{...r,finishedMatches:0,matchWins:0}]));
  const seen=new Set();
  for(const {match:m} of adapted){
    if(seen.has(m.matchId))throw new Error('Duplicate match ID');seen.add(m.matchId);
    if(!m.finished)continue;
    if(!m.participants.some(p=>p.playerId===m.winnerId))throw new Error('Missing match winner');
    for(const p of m.participants){
      const row=players.get(p.playerId);
      if(!row)throw new Error('Finished match has no completed leg');
      row.finishedMatches++;row.matchWins+=Number(p.playerId===m.winnerId);
    }
  }
  return [...players.values()].map(r=>({...r,matchWinPct:r.finishedMatches?100*r.matchWins/r.finishedMatches:null}));
}
