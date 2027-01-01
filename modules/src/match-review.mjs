import {summarizeLegs,normalizeVisit} from './statistics.mjs';
import {field,canFinish} from './darts.mjs';

const own=(m,id)=>m.match.finished&&m.match.participants.some(p=>p.playerId===id&&!p.isBot);
const time=m=>Date.parse(m.match.date);
const rules=m=>{
  const ins=new Set(m.legs.map(l=>l.inRule));
  const outs=new Set(m.legs.flatMap(l=>l.players.flatMap(p=>p.visits.map(v=>v.outRule))));
  return {inRule:ins.size===1?[...ins][0]:null,outRule:outs.size===1?[...outs][0]:null};
};
export function reviewMatches(matches,playerId){
  const ids=new Set();
  for(const m of matches){
    if(ids.has(m.match.matchId)||!Number.isFinite(time(m)))throw Error('Duplicate match ID or invalid date');
    ids.add(m.match.matchId);
  }
  return matches.filter(m=>own(m,playerId)&&m.legs.length).sort((a,b)=>time(b)-time(a)||a.match.matchId.localeCompare(b.match.matchId));
}
const summary=(legs,playerId)=>summarizeLegs(legs,{playerId})[0]??null;
const count=(map,key,ok)=>{const a=map.get(key)??{key,opportunities:0,successes:0};a.opportunities++;a.successes+=Number(ok);map.set(key,a);};
const rows=map=>[...map.values()].map(a=>({...a,pct:100*a.successes/a.opportunities})).sort((a,b)=>b.opportunities-a.opportunities||a.key.toString().localeCompare(b.key.toString()));
export function matchReview(matches,{matchId,playerId}){
  const list=reviewMatches(matches,playerId), current=list.find(m=>m.match.matchId===matchId);
  if(!current)return null;
  const r=rules(current),stats=summary(current.legs,playerId);
  const comparable=list.filter(m=>time(m)<time(current)&&m.match.mode===current.match.mode&&r.inRule&&r.outRule&&rules(m).inRule===r.inRule&&rules(m).outRule===r.outRule).slice(0,10);
  const ref=summary(comparable.flatMap(m=>m.legs),playerId);
  const reliable=comparable.length>=3&&ref?.knownDarts>=90&&ref.average3!==null;
  const rest=new Map(),doubles=new Map();let scoringDarts=0,scoringPoints=0,scoringVisits=0,unknownScoringVisits=0;
  for(const leg of current.legs){
    for(const v of (leg.players.find(p=>p.playerId===playerId)?.visits??[]).map(normalizeVisit)){
      if(canFinish(v.restBefore,3,v.outRule))count(rest,v.restBefore,v.finish);
      if(r.inRule!=='straight')continue;
      if(v.restBefore>170){scoringVisits++;if(v.dartsThrown===null)unknownScoringVisits++;else{scoringDarts+=v.dartsThrown;scoringPoints+=v.scoredPoints;}}
      if(r.outRule!=='double'||!v.darts)continue;
      let remaining=v.restBefore;
      for(const [i,d] of v.darts.entries()){
        const target=remaining===50?'DB':remaining>=2&&remaining<=40&&remaining%2===0?'D'+remaining/2:null;
        if(target)count(doubles,target,v.finish&&i===v.darts.length-1&&d.hit===target);
        remaining-=field(d.hit).points;
        if(remaining<=1)break;
      }
    }
  }
  const doublesRows=rows(doubles),restRows=rows(rest);
  const weakDouble=doublesRows.filter(x=>x.opportunities>=3&&x.pct<=50).sort((a,b)=>a.pct-b.pct||b.opportunities-a.opportunities)[0];
  const weakRest=restRows.filter(x=>x.opportunities>=2&&x.pct<=50).sort((a,b)=>a.pct-b.pct||b.opportunities-a.opportunities)[0];
  const drill=weakDouble?{mode:'segment',options:{target:weakDouble.key,limit:30},reason:'direct-double',evidence:weakDouble}:r.inRule==='straight'&&r.outRule==='double'&&weakRest?{mode:'checkout-random',options:{min:weakRest.key,max:weakRest.key,darts:3,attempts:10},reason:'finishable-rest',evidence:weakRest}:{mode:'high-score',options:{rounds:10},reason:'baseline',evidence:null};
  return {match:current.match,rules:r,stats,opponents:summarizeLegs(current.legs).filter(p=>p.playerId!==playerId),reference:{matches:comparable.length,darts:ref?.knownDarts??0,average:reliable?ref.average3:null,delta:reliable&&stats?.average3!=null?stats.average3-ref.average3:null},scoring:{visits:scoringVisits,darts:scoringDarts,average:scoringVisits&&!unknownScoringVisits&&scoringDarts?3*scoringPoints/scoringDarts:null},directDoubles:doublesRows,finishableRests:restRows,legs:current.legs.map(l=>({legId:l.legId,setId:l.setId,stats:summary([l],playerId)})),drill};
}

// Finish-Schwächen über mehrere Matches: schwächste Doubles und Restzahlen (nur Double-Out, die letzten Matches).
export function finishWeakness(matches,{playerId,limit=20,minDoubles=3,minRests=3,maxPct=60}={}){
  const list=reviewMatches(matches,playerId).slice(0,limit),doubles=new Map(),rests=new Map();
  const add=(map,rows)=>{for(const x of rows??[]){const a=map.get(x.key)??{key:x.key,opportunities:0,successes:0};a.opportunities+=x.opportunities;a.successes+=x.successes;map.set(x.key,a);}};
  let used=0;
  for(const m of list){
    const r=matchReview(matches,{matchId:m.match.matchId,playerId});if(!r||r.rules.outRule!=='double')continue;
    used++;add(doubles,r.directDoubles);add(rests,r.finishableRests);
  }
  const fin=(map,min)=>[...map.values()].map(a=>({...a,pct:100*a.successes/a.opportunities})).filter(a=>a.opportunities>=min&&a.pct<=maxPct).sort((a,b)=>a.pct-b.pct||b.opportunities-a.opportunities).slice(0,5);
  const d=fin(doubles,minDoubles).map(x=>({...x,kind:'double',drill:{mode:'segment',options:{target:x.key,limit:30}}}));
  const r=fin(rests,minRests).map(x=>({...x,kind:'rest',drill:{mode:'checkout-random',options:{min:Number(x.key),max:Number(x.key),darts:3,attempts:10}}}));
  return {matchesUsed:used,doubles:d,rests:r,enough:d.length+r.length>0};
}
