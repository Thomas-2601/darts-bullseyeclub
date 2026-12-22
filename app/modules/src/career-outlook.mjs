// Conservative points bounds, not a probability model or a change to career rules.
import {standings,divisionNames,seasonSummary} from './career.mjs';
function snapshot(c,{playerId,asOf}){
 const cutoff=Date.parse(asOf);
 if(c?.type!=='league'||c.playerId!==playerId||!Number.isFinite(cutoff)||!Array.isArray(c.players)||c.players.length!==8||!Array.isArray(c.fixtures)||!Number.isInteger(c.legsToWin)||c.legsToWin<1||c.legsToWin>5||!Number.isInteger(c.division)||c.division<1||c.division>divisionNames(c).length)throw Error('Ungültige Liga');
 const ids=new Set(c.players.map(p=>p.id)),seen=new Set(),pairs=new Map();
 if(ids.size!==8||!ids.has(playerId)||ids.has(undefined))throw Error('Ungültige Teilnehmer');
 const fixtures=c.fixtures.map(f=>{
  if(!f.id||seen.has(f.id)||!ids.has(f.home)||!ids.has(f.away)||f.home===f.away||!Number.isInteger(f.round)||f.round<1)throw Error('Ungültige Partie');
  seen.add(f.id);const pair=JSON.stringify([f.home,f.away].sort());pairs.set(pair,(pairs.get(pair)??0)+1);
  if(!f.result)return f;
  const r=f.result,t=Date.parse(r.endedAt);
  if(!Number.isFinite(t)||!Number.isInteger(r.homeLegs)||!Number.isInteger(r.awayLegs)||Math.min(r.homeLegs,r.awayLegs)<0||Math.max(r.homeLegs,r.awayLegs)!==c.legsToWin||r.homeLegs===r.awayLegs||r.winnerId!==(r.homeLegs>r.awayLegs?f.home:f.away))throw Error('Ungültiges Ligaergebnis');
  return t>cutoff?{...f,result:null}:f;
 });
 const expected=c.doubleRound?2:1;
 if(pairs.size!==28||[...pairs.values()].some(n=>n!==expected))throw Error('Unvollständiger Liga-Spielplan');
 for(const round of new Set(fixtures.map(f=>f.round))){
  const games=fixtures.filter(f=>f.round===round);
  if(games.length!==4||new Set(games.flatMap(f=>[f.home,f.away])).size!==8)throw Error('Ungültiger Spieltag');
 }
 return {...c,fixtures};
}
const own=(f,p)=>f.home===p||f.away===p;
const boundState=(best,worst,rank)=>worst<=rank?'guaranteed':best>rank?'impossible':'open';
function threshold(rows,rank){
 for(let i=0;i<rows.length;i++)if(rows.slice(i).every(r=>r.worstRank<=rank))return rows[i].wins;
 return null;
}
export function careerOutlook(competition,{playerId,asOf}={}){
 const c=snapshot(competition,{playerId,asOf}),table=standings(c),human=table.find(x=>x.id===playerId),allOpen=c.fixtures.filter(f=>!f.result),mine=allOpen.filter(f=>own(f,playerId)),others=allOpen.filter(f=>!own(f,playerId));
 const rivals=table.filter(p=>p.id!==playerId),idx=new Map(rivals.map((p,i)=>[p.id,i])),base=rivals.map(r=>r.points);
 // Hall-type subset inequalities: every remaining bot fixture awards exactly one win.
 // For targets of at least X wins, demand for any subset must fit its incident fixtures.
 // For at most X wins, capacity in any subset must fit its internal fixtures.
 const size=1<<rivals.length,pop=new Uint8Array(size),incident=new Uint8Array(size),internal=new Uint8Array(size),bitIndex=new Uint8Array(size);
 for(let m=1;m<size;m++){
  const bit=m&-m;bitIndex[m]=Math.log2(bit);pop[m]=pop[m^bit]+1;
  for(const f of others){const a=1<<idx.get(f.home),b=1<<idx.get(f.away);if(m&(a|b))incident[m]++;if((m&(a|b))===(a|b))internal[m]++;}
 }
 const demands=new Int16Array(size),capacities=new Int16Array(size),minOK=new Uint8Array(size),maxOK=new Uint8Array(size);
 minOK[0]=maxOK[0]=1;
 function pointRanks(p){
  let mostAtLeast=0,mostAtMost=0;
  for(let m=1;m<size;m++){
   const j=bitIndex[m],rest=m^(1<<j);
   demands[m]=demands[rest]+Math.max(0,Math.ceil((p-base[j])/2));
   // Negative capacities must invalidate a singleton even with no internal game.
   capacities[m]=capacities[rest]+Math.floor((p-base[j])/2);
   let lo=capacities[m]>=internal[m],hi=demands[m]<=incident[m];
   for(let bits=m;bits&&(lo||hi);bits^=bits&-bits){const sub=m^(bits&-bits);lo=lo&&!!minOK[sub];hi=hi&&!!maxOK[sub];}
   minOK[m]=+lo;maxOK[m]=+hi;
   if(lo)mostAtMost=Math.max(mostAtMost,pop[m]);
   if(hi)mostAtLeast=Math.max(mostAtLeast,pop[m]);
  }
  return {best:8-mostAtMost,worst:1+mostAtLeast};
 }
 const rows=Array.from({length:mine.length+1},(_,wins)=>({wins,points:human.points+2*wins,bestRank:8,worstRank:1,scenarios:0}));
 function visit(i,wins){
  if(i===mine.length){
   const row=rows[wins],p=row.points;
   // Exact extrema by points, pessimistic versus optimistic treatment of equal points.
   const {best,worst}=pointRanks(p);
   row.bestRank=Math.min(row.bestRank,best);row.worstRank=Math.max(row.worstRank,worst);row.scenarios++;return;
  }
  const f=mine[i],j=idx.get(f.home===playerId?f.away:f.home);
  visit(i+1,wins+1);
  base[j]+=2;visit(i+1,wins);base[j]-=2;
 }
 visit(0,0);
 const complete=allOpen.length===0;
 if(complete)rows[0].bestRank=rows[0].worstRank=human.rank;
 const bestRank=Math.min(...rows.map(r=>r.bestRank)),worstRank=Math.max(...rows.map(r=>r.worstRank));
 const promotionEligible=c.division<divisionNames(c).length,relegationEligible=c.division>1;
 for(const r of rows){r.topTwo=boundState(r.bestRank,r.worstRank,2);r.topSix=boundState(r.bestRank,r.worstRank,6);}
 const completedRounds=[...new Set(c.fixtures.map(f=>f.round))].sort((a,b)=>a-b).filter(round=>c.fixtures.filter(f=>f.round===round).every(f=>f.result));
 const timeline=[];let prior=0;
 for(const round of completedRounds){
  if(round!==prior+1)break;
  const t=standings({...c,fixtures:c.fixtures.filter(f=>f.round<=round)}).find(x=>x.id===playerId);
  timeline.push({round,rank:t.rank,points:t.points,played:t.played,legDiff:t.legDiff});prior=round;
 }
 return {id:c.id,seasonNo:c.seasonNo,asOf,complete,played:human.played,remaining:mine.length,points:human.points,maximumPoints:human.points+2*mine.length,
  rank:human.played||complete?human.rank:null,bestRank,worstRank,promotionEligible,relegationEligible,
  topTwo:boundState(bestRank,worstRank,2),topSix:boundState(bestRank,worstRank,6),
  guaranteedTopTwoWins:threshold(rows,2),guaranteedTopSixWins:threshold(rows,6),
  movement:complete?seasonSummary(c).movement:'pending',rows,timeline,
  remainingFixtures:mine.map(f=>({id:f.id,round:f.round,opponent:c.players.find(p=>p.id===(f.home===playerId?f.away:f.home)).name,home:f.home===playerId})),
  rivals:table.map(r=>({id:r.id,name:r.name,rank:r.rank,played:r.played,points:r.points,remaining:allOpen.filter(f=>own(f,r.id)).length,maxPoints:r.points+2*allOpen.filter(f=>own(f,r.id)).length})),
  note:'Punktegrenzen, keine Wahrscheinlichkeiten: alle eigenen Sieg/Niederlage-Folgen und machbare Gegnerergebnisse bei genau einem Sieger je Match. Offene Punktgleichstände werden einmal zu deinen Gunsten und einmal gegen dich gewertet; tatsächliche Leg-Differenz kann die Grenzen verengen. Am Saisonende gilt die echte Liga-Tabelle.'};
}
