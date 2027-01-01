import {careerRecords,nextHumanFixture,divisionNames} from './career.mjs';
import {summarizeLegs} from './statistics.mjs';
import {createSession} from './training.mjs';
const ms=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return Date.parse(x);};
const own=(f,p)=>f.home===p||f.away===p;
const chronological=(a,b)=>ms(a.result.endedAt)-ms(b.result.endedAt)||a.id.localeCompare(b.id);
function snapshot(c,p,asOf){
 if(!c||c.playerId!==p||!Array.isArray(c.fixtures)||!Array.isArray(c.players)||!['league','cup'].includes(c.type))throw Error('Ungültiger Karrierebezug');
 const cutoff=ms(asOf),ids=new Set();
 const fixtures=c.fixtures.map(f=>{if(ids.has(f.id))throw Error('Doppelte Partie');ids.add(f.id);return f.result&&ms(f.result.endedAt)>cutoff?{...f,result:null}:f;});
 return {...c,fixtures};
}
function sample(c,fixtures,p){
 const rows=fixtures.filter(f=>f.result&&own(f,p)).sort(chronological);
 const matches=careerRecords([{...c,fixtures:rows}]);
 const legs=[];
 for(let i=0;i<rows.length;i++){
  const f=rows[i],r=matches[i];
  if(!r.match.finished||r.match.winnerId!==f.result.winnerId||r.match.participants.length!==2||!r.match.participants.some(x=>x.playerId===p))throw Error('Inkonsistente Karrierepartie');
  const actual=r.legs.filter(l=>l.players.some(x=>x.playerId===f.home&&x.won)).length;
  if(actual!==f.result.homeLegs||r.legs.length-actual!==f.result.awayLegs||r.legs.some(l=>l.mode!==501||l.inRule!=='straight'||l.players.some(x=>x.visits.some(v=>v.outRule!=='double'))))throw Error('Inkonsistente Karriere-Legs');
  legs.push(...r.legs);
 }
 const s=summarizeLegs(legs,{playerId:p})[0];
 return {matches:rows.length,wins:rows.filter(f=>f.result.winnerId===p).length,legs:s?.legs??0,darts:s?.knownDarts??0,average:s?.average3??null,first9:s?.first9Average??null,
 checkout:s?.checkoutDartPct??null,checkoutAttempts:s?.checkoutAttempts??0,checkoutCoverage:s?.checkoutClassificationCoverage??null,highFinish:s?.highFinish??null};
}
const avgEnough=s=>s.matches>=3&&s.darts>=90&&s.average!==null;
const coEnough=s=>s.matches>=3&&s.checkoutAttempts>=20&&s.checkout!==null;
function drill(id,mode,options,reason){
 // Canonical existing training config; no new scoring or event schema.
 createSession(mode,{id:'validation',playerId:'validation',startedAt:'2026-01-01T00:00:00Z',options});
 return {id,mode,options,reason};
}
export function careerPreparation(competition,{playerId,asOf}={}){
 const c=snapshot(competition,playerId,asOf),next=nextHumanFixture(c);
 if(!next)return {next:null,drills:[],reason:'Kein eigenes Match im aktuellen Spieltag verfügbar.'};
 const opponentId=next.home===playerId?next.away:next.home,opponent=c.players.find(p=>p.id===opponentId);
 if(!opponent)throw Error('Gegner fehlt');
 const past=c.fixtures.filter(f=>f.result).sort(chronological);
 // Last five appearances for each player, including finished simulated bot fixtures for the opponent only.
 const human=sample(c,past.filter(f=>own(f,playerId)).slice(-5),playerId);
 const rival=sample(c,past.filter(f=>own(f,opponentId)).slice(-5),opponentId);
 const direct=sample(c,past.filter(f=>own(f,opponentId)&&own(f,playerId)),playerId);
 const averageGap=avgEnough(human)&&avgEnough(rival)?human.average-rival.average:null;
 const checkoutGap=coEnough(human)&&coEnough(rival)?human.checkout-rival.checkout:null;
 // Fixed heuristic, not a forecast. Choose at most three short existing exercises.
 const scoring=drill('scoring','high-score',{rounds:10},averageGap!==null&&averageGap<=-5?'Eigener beobachteter Average liegt mindestens 5 Punkte unter dem Gegner.':'30 Darts zum Einspielen.');
 const doubles=drill('doubles','matchdart',{min:2,max:40,darts:1,attempts:20},checkoutGap!==null&&checkoutGap<=-5?'Eigene beobachtete Checkout-Dart-Quote liegt mindestens 5 Prozentpunkte unter dem Gegner.':'20 einzelne Matchdarts auf finishbare Doppel.');
 const setup=drill('checkout','checkout-random',{min:41,max:100,darts:3,attempts:10},'Zehn typische Kombinationen auf Double-Out üben.');
 return {next:{fixtureId:next.id,round:next.round,opponentId,opponent:opponent.name,botLevel:opponent.bot??null},human,rival,direct,averageGap,checkoutGap,
 drills:checkoutGap!==null&&checkoutGap<=-5?[doubles,setup,scoring]:[scoring,doubles,setup],
 reason:'Letzte fünf abgeschlossene Einsätze je Spieler in diesem Wettbewerb. Gegnerwerte stammen aus simulierten Partien. Differenzen ab drei Matches je Spieler sowie 90 Darts bzw. 20 bekannten Checkout-Versuchen. Keine Gewinnprognose.'};
}
export function careerSeasonTrend(competitions,{playerId,asOf}={}){
 ms(asOf);
 if(!Array.isArray(competitions))throw Error('Ungültige Wettbewerbe');
 const seasons=competitions.filter(c=>c.playerId===playerId&&c.type==='league').map(c=>snapshot(c,playerId,asOf));
 if(new Set(seasons.map(c=>c.id)).size!==seasons.length||new Set(seasons.map(c=>JSON.stringify([c.careerId,c.seasonNo]))).size!==seasons.length)throw Error('Doppelte Saison');
 const rows=seasons.sort((a,b)=>a.careerId.localeCompare(b.careerId)||a.seasonNo-b.seasonNo).map(c=>{
  const fixtures=c.fixtures.filter(f=>f.result&&own(f,playerId)).sort(chronological);
  return {c,fixtures,total:sample(c,fixtures,playerId)};
 });
 return rows.map(({c,fixtures,total})=>{
  const previous=rows.find(x=>x.c.careerId===c.careerId&&x.c.seasonNo===c.seasonNo-1);
  const sameFormat=previous&&['legsToWin','doubleRound'].every(k=>previous.c[k]===c[k])&&(previous.c.ladderVersion??1)===(c.ladderVersion??1);
  const n=sameFormat?Math.min(fixtures.length,previous.fixtures.length):0;
  let comparison=null;
  if(n>=3){
   const current=sample(c,fixtures.slice(0,n),playerId),prior=sample(previous.c,previous.fixtures.slice(0,n),playerId);
   comparison={matches:n,previous:prior,current,averageDelta:avgEnough(current)&&avgEnough(prior)?current.average-prior.average:null,
    checkoutDelta:coEnough(current)&&coEnough(prior)?current.checkout-prior.checkout:null,winDelta:current.wins-prior.wins,divisionChanged:c.division!==previous.c.division};
  }
  return {id:c.id,careerId:c.careerId,seasonNo:c.seasonNo,division:divisionNames(c)[c.division-1],complete:c.fixtures.every(f=>f.result),total,comparison,
   reason:!previous?'Keine Vorsaison derselben Karriere.':!sameFormat?'Anderes Ligaformat: kein direkter Vergleich.':n<3?'Mindestens drei eigene Matches je Saison nötig.':'Erste '+n+' eigene Matches beider Saisons verglichen. Andere Gegner/Divisionen können die Werte beeinflussen.'};
 });
}
