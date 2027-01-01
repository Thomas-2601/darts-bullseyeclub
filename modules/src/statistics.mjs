import {field,legacyField,canFinish,outAllowed} from './darts.mjs';
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const ratio=(a,b)=>b? a/b:null;
const pct=(a,b)=>b?100*a/b:null;
function validDart(d){
  if(!d||typeof d!=='object') throw new TypeError('Invalid dart');
  const hit=field(d.hit).field;
  const target=d.target==null?null:field(d.target).field;
  if(target==='MISS') throw new RangeError('MISS is not a target');
  if(d.checkoutAttempt!=null&&typeof d.checkoutAttempt!=='boolean') throw new TypeError('checkoutAttempt must be boolean or null');
  const creditedPoints=d.creditedPoints??null;
  if(creditedPoints!==null&&(!int(creditedPoints,0,field(hit).points)))throw new RangeError('Invalid credited points');
  return {hit,target,checkoutAttempt:d.checkoutAttempt??null,creditedPoints};
}
// Explicit contract: credited points after bust/in rules, chronological darts.
// Unknown dart count is null, not 3. No synthetic targets.
export function normalizeVisit(v){
  if(!v||!int(v.scoredPoints,0,180)||!int(v.restBefore,1,100000)) throw new RangeError('Invalid visit points/rest');
  if(typeof v.bust!=='boolean'||typeof v.finish!=='boolean') throw new TypeError('Explicit bust and finish required');
  if(v.bust&&(v.scoredPoints!==0||v.finish)||v.scoredPoints>v.restBefore||v.finish!==(v.scoredPoints===v.restBefore&&!v.bust)) throw new RangeError('Inconsistent visit flags');
  const darts=v.darts==null?null:v.darts.map(validDart);
  if(darts&&!int(darts.length,1,3)) throw new RangeError('1–3 darts required');
  const n=v.dartsThrown??darts?.length??null;
  if(n!==null&&!int(n,1,3)||darts&&n!==darts.length||n!==null&&v.scoredPoints>60*n) throw new RangeError('Invalid dart count');
  if(darts&&v.scoredPoints>darts.reduce((a,d)=>a+field(d.hit).points,0)) throw new RangeError('Credited points exceed hits');
  if(darts&&darts.every(d=>d.creditedPoints!==null)&&darts.reduce((a,d)=>a+d.creditedPoints,0)!==v.scoredPoints)throw new RangeError('Per-dart credits disagree with visit');
  const rule=v.outRule??'double';
  if(!['double','straight','master'].includes(rule)) throw new RangeError('Invalid out rule');
  if(!v.bust&&rule!=='straight'&&v.restBefore-v.scoredPoints===1)throw new RangeError('Double/Master-out rest 1 must bust');
  if(v.finish&&darts&&!outAllowed(darts.at(-1).hit,rule)) throw new RangeError('Invalid final dart');
  return {scoredPoints:v.scoredPoints,restBefore:v.restBefore,bust:v.bust,finish:v.finish,dartsThrown:n,darts,outRule:rule};
}
export function adaptLegacyVisit(v,outRule='double'){
  if(!v||typeof v!=='object') throw new TypeError('Invalid legacy visit');
  const labels=Array.isArray(v.d)?v.d:[];
  let darts=labels.length&&labels.length<=3?labels.map(l=>legacyField(l)):null;
  // Old records may hold route-style Bull=50, unlike dartOf() output. Never guess.
  if(darts?.some(f=>f===null)||labels.at(-1)==='Bull'&&v.f&&outRule==='double' || darts&&!v.b&&darts.reduce((a,f)=>a+field(f).points,0)!==v.s) darts=null;
  return normalizeVisit({scoredPoints:v.s,restBefore:v.sr,bust:!!v.b,finish:!!v.f,outRule,
    dartsThrown:labels.length>=1&&labels.length<=3?labels.length:null,
    darts:darts?darts.map(hit=>({hit})):null});
}
// Accept original db.matches; errors returned with path, not silently counted.
export function adaptLegacyMatches(db){
  const legs=[],issues=[];
  if(!Array.isArray(db?.matches)) throw new TypeError('Expected db.matches array');
  db.matches.forEach((m,mi)=>{
    try{
      if(!m||typeof m.id!=='string'||!Array.isArray(m.players)||!Number.isFinite(Date.parse(m.date))) throw new Error('Invalid match');
      const players=m.players.map(p=>{
        if(typeof p.name!=='string'||!Array.isArray(p.visits)) throw new Error('Invalid player');
        return {playerId:'legacy:'+p.name,name:p.name,isBot:p.name.startsWith('Computer '),won:!!p.won,visits:p.visits.map(v=>adaptLegacyVisit(v,m.doubleOut?'double':'straight'))};
      });
      if(new Set(players.map(p=>p.playerId)).size!==players.length) throw new Error('Ambiguous duplicate player names');
      legs.push({legId:m.id,matchId:m.id,setId:null,date:m.date,mode:m.mode,players});
    }catch(e){issues.push({index:mi,id:m?.id??null,message:e.message});}
  });
  return {legs,issues};
}
function firstNine(visits){
  let count=0,points=0;
  for(const v of visits){
    if(v.dartsThrown===null) return null;
    const take=Math.min(v.dartsThrown,9-count);
    if(take===v.dartsThrown) points+=v.scoredPoints;
    else if(v.bust){} // zero credited for entire bust visit
    else if(v.darts?.every(d=>d.creditedPoints!==null))points+=v.darts.slice(0,take).reduce((a,d)=>a+d.creditedPoints,0);
    else if(v.darts&&v.darts.reduce((a,d)=>a+field(d.hit).points,0)===v.scoredPoints) points+=v.darts.slice(0,take).reduce((a,d)=>a+field(d.hit).points,0);
    else return null; // double-in or aggregate score cannot split accurately
    count+=take;
    if(count===9) return points;
  }
  return null;
}
export function summarizeLegs(legs,{playerId,mode,from,to,excludeBots=false,matchId,setId,legId}={}){
  const map=new Map(), seen=new Set();
  if((from!=null&&!Number.isFinite(Date.parse(from)))||(to!=null&&!Number.isFinite(Date.parse(to))))throw new RangeError('Invalid date filter');
  for(const l of legs){
    if(typeof l.legId!=='string'||seen.has(l.legId))throw new Error('Missing or duplicate legId');seen.add(l.legId);
    const time=Date.parse(l.date);
    if(!Number.isFinite(time)) throw new RangeError('Invalid leg date');
    if((mode!=null&&l.mode!==mode)||(from!=null&&time<Date.parse(from))||(to!=null&&time>=Date.parse(to))||(matchId!=null&&l.matchId!==matchId)||(setId!=null&&l.setId!==setId)||(legId!=null&&l.legId!==legId)) continue;
    for(const p of l.players){
      if((playerId!=null&&p.playerId!==playerId)||(excludeBots&&p.isBot)) continue;
      if(typeof p.playerId!=='string') throw new TypeError('Stable playerId required');
      if(!map.has(p.playerId))map.set(p.playerId,{playerId:p.playerId,name:p.name,legs:0,wins:0,matchIds:new Set(),points:0,visits:0,busts:0,knownDarts:0,knownPoints:0,knownVisits:0,first9Points:0,first9Legs:0,n180:0,n140:0,n100:0,highVisit:null,highFinish:null,finishes:0,finishableVisits:0,finishableVisitWins:0,checkoutAttempts:0,checkoutHits:0,checkoutClassifiedDarts:0,knownDoubleTargets:0,doubleTargetHits:0,knownTargets:0,observedDarts:0,hitCounts:Object.create(null),targetCounts:Object.create(null),wonDarts:[]});
      const a=map.get(p.playerId),vs=p.visits.map(normalizeVisit);
      a.legs++;a.wins+=Number(!!p.won);a.matchIds.add(l.matchId);
      const f9=firstNine(vs);if(f9!==null){a.first9Legs++;a.first9Points+=f9;}
      if(p.won&&vs.length&&vs.every(v=>v.dartsThrown!==null))a.wonDarts.push(vs.reduce((n,v)=>n+v.dartsThrown,0));
      for(const v of vs){
        a.visits++;a.points+=v.scoredPoints;a.busts+=Number(v.bust);
        if(v.dartsThrown!==null){a.knownVisits++;a.knownDarts+=v.dartsThrown;a.knownPoints+=v.scoredPoints;}
        a.highVisit=Math.max(a.highVisit??0,v.scoredPoints);
        a.n180+=Number(v.scoredPoints===180);a.n140+=Number(v.scoredPoints>=140);a.n100+=Number(v.scoredPoints>=100);
        if(v.finish){a.finishes++;a.highFinish=Math.max(a.highFinish??0,v.scoredPoints);}
        if(canFinish(v.restBefore,3,v.outRule)){a.finishableVisits++;a.finishableVisitWins+=Number(v.finish);}
        for(const [i,d] of (v.darts??[]).entries()){
          a.observedDarts++;a.hitCounts[d.hit]=(a.hitCounts[d.hit]??0)+1;
          if(d.target!==null){
            a.knownTargets++;
            const t=a.targetCounts[d.target]??={attempts:0,hits:0};t.attempts++;t.hits+=Number(d.hit===d.target);
            if(field(d.target).multiplier===2){a.knownDoubleTargets++;a.doubleTargetHits+=Number(d.hit===d.target);}
          }
          if(d.checkoutAttempt!==null){
            a.checkoutClassifiedDarts++;
            if(d.checkoutAttempt){a.checkoutAttempts++;a.checkoutHits+=Number(v.finish&&i===v.darts.length-1);}
          }
        }
      }
    }
  }
  return [...map.values()].map(a=>{
    const {matchIds,wonDarts,...raw}=a;
    const complete=a.visits===a.knownVisits;
    return {...raw,matches:matchIds.size,legWinPct:pct(a.wins,a.legs),average3:complete&&a.knownDarts?3*a.points/a.knownDarts:null,
      average3KnownSubset:a.knownDarts?3*a.knownPoints/a.knownDarts:null,dartCountVisitCoverage:pct(a.knownVisits,a.visits),
      first9Average:a.first9Legs?a.first9Points/(3*a.first9Legs):null,first9Coverage:pct(a.first9Legs,a.legs),
      bustPct:pct(a.busts,a.visits),checkoutVisitPct:pct(a.finishableVisitWins,a.finishableVisits),
      checkoutDartPct:pct(a.checkoutHits,a.checkoutAttempts),doubleTargetPct:pct(a.doubleTargetHits,a.knownDoubleTargets),
      checkoutClassificationObservedCoverage:pct(a.checkoutClassifiedDarts,a.observedDarts),targetObservedCoverage:pct(a.knownTargets,a.observedDarts),checkoutClassificationCoverage:complete?pct(a.checkoutClassifiedDarts,a.knownDarts):null,
      targetCoverage:complete?pct(a.knownTargets,a.knownDarts):null,hitCoverage:complete?pct(a.observedDarts,a.knownDarts):null,
      shortestWonLeg:wonDarts.length?Math.min(...wonDarts):null,averageWonLegDarts:wonDarts.length?wonDarts.reduce((x,y)=>x+y,0)/wonDarts.length:null,wonLegDartCoverage:ratio(wonDarts.length,a.wins)};
  });
}
export function timeline(legs,options={}){
  const groups=new Map();
  for(const l of legs){const day=new Date(l.date).toISOString().slice(0,10); const group=groups.get(day)??[];group.push(l);groups.set(day,group);}
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([date,ls])=>({date,players:summarizeLegs(ls,options)})).filter(d=>d.players.length);
}
