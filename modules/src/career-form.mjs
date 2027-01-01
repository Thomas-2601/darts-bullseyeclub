import {careerRecords,nextHumanFixture} from './career.mjs';
import {summarizeLegs} from './statistics.mjs';
const date=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return Date.parse(x);};
const summary=(rows,playerId)=>{
 const s=summarizeLegs(rows.flatMap(r=>r.legs),{playerId})[0];
 return {matches:rows.length,wins:rows.filter(r=>r.won).length,losses:rows.filter(r=>!r.won).length,legs:s?.legs??0,darts:s?.knownDarts??0,average:s?.average3??null,first9:s?.first9Average??null,checkout:s?.checkoutDartPct??null,checkoutAttempts:s?.checkoutAttempts??0,highFinish:s?.highFinish??null,n180:s?.n180??0};
};
export function careerForm(competition,{playerId,asOf}={}){
 if(!competition||competition.playerId!==playerId||!Array.isArray(competition.fixtures)||!Array.isArray(competition.players))throw Error('Ungültiger Karrierebezug');
 const cutoff=date(asOf),fixtures=competition.fixtures.map(f=>f.result&&date(f.result.endedAt)>cutoff?{...f,result:null}:f);
 const c={...competition,fixtures},own=fixtures.filter(f=>f.result&&(f.home===playerId||f.away===playerId)).sort((a,b)=>date(a.result.endedAt)-date(b.result.endedAt)||a.id.localeCompare(b.id));
 const adapted=new Map(careerRecords([{...c,fixtures:own}]).map(r=>[r.match.matchId,r]));
 const rows=own.map(f=>{
  const r=adapted.get(f.id),opponentId=f.home===playerId?f.away:f.home;
  if(!r.match.finished||!r.match.participants.some(p=>p.playerId===playerId&&!p.isBot)||r.match.winnerId!==f.result.winnerId)throw Error('Karrierepartie nicht konsistent');
  if(r.legs.some(l=>l.mode!==501||l.inRule!=='straight'||l.players.some(p=>p.visits.some(v=>v.outRule!=='double'))))throw Error('Karrierepartie nicht 501 Straight-In / Double-Out');
  return {id:f.id,date:f.result.endedAt,opponentId,opponent:c.players.find(p=>p.id===opponentId)?.name??opponentId,won:f.result.winnerId===playerId,legsFor:f.home===playerId?f.result.homeLegs:f.result.awayLegs,legsAgainst:f.home===playerId?f.result.awayLegs:f.result.homeLegs,legs:r.legs};
 });
 const total=summary(rows,playerId),recent=summary(rows.slice(-5),playerId),previous=summary(rows.slice(-10,-5),playerId);
 const enough=recent.matches===5&&previous.matches===5&&recent.darts>=90&&previous.darts>=90;
 const next=nextHumanFixture(c),opponentId=next?(next.home===playerId?next.away:next.home):null;
 const opponent=opponentId?c.players.find(p=>p.id===opponentId):null;
 const versus=opponentId?summary(rows.filter(r=>r.opponentId===opponentId),playerId):null;
 let streak=0;const last=rows.at(-1)?.won;for(let i=rows.length-1;i>=0&&rows[i].won===last;i--)streak++;
 return {total,recent,previous,averageDelta:enough&&recent.average!=null&&previous.average!=null?recent.average-previous.average:null,checkoutDelta:enough&&recent.checkoutAttempts>=20&&previous.checkoutAttempts>=20&&recent.checkout!=null&&previous.checkout!=null?recent.checkout-previous.checkout:null,
  streak:rows.length?{won:last,count:streak}:null,form:rows.slice(-10).reverse().map(({legs,...r})=>({...r,average:summary([{...r,legs}],playerId).average})),next:opponent?{name:opponent.name,id:opponentId,botLevel:opponent.bot??null,round:next.round,versus}:null,
  notice:'Nur eigene, abgeschlossene Karrierepartien dieses Wettbewerbs. Formvergleich: zwei disjunkte Fünfergruppen, mindestens 90 Darts pro Gruppe; Checkout mindestens 20 bekannte Versuche pro Gruppe.'};
}
