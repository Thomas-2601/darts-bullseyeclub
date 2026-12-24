import {field,FIELDS,canFinish} from './darts.mjs';
import {normalizeVisit,summarizeLegs} from './statistics.mjs';
import {calendarDay,shiftDay,completedTraining} from './player-history.mjs';
const sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
const ratio=(a,b)=>b?100*a/b:null;
const mean=a=>a.length?sum(a)/a.length:null;
const min=a=>a.length?Math.min(...a):null,max=a=>a.length?Math.max(...a):null;
const sd=a=>{const m=mean(a);return m==null?null:Math.sqrt(sum(a,x=>(x-m)**2)/a.length);};
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function selectPerformanceLegs(legs,{playerId,asOf,timeZone='Europe/Berlin',mode,fromDay,toDay,outRule}={}){
 if(!Array.isArray(legs)||typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(asOf)))throw new TypeError('legs/playerId/asOf required');
 if(outRule!=null&&!['straight','double','master'].includes(outRule))throw new RangeError('outRule');
 const today=calendarDay(asOf,timeZone);if(fromDay!=null)shiftDay(fromDay,0);if(toDay!=null)shiftDay(toDay,0);
 const seen=new Set(),rows=[];
 for(const l of legs){
  if(typeof l?.legId!=='string'||!l.legId||seen.has(l.legId)||!Number.isFinite(Date.parse(l.date))||!Array.isArray(l.players))throw new Error('Invalid or duplicate leg');
  seen.add(l.legId);const d=calendarDay(l.date,timeZone);
  if(Date.parse(l.date)>Date.parse(asOf)||d>today||fromDay&&d<fromDay||toDay&&d>toDay||mode!=null&&l.mode!==mode)continue;
  const identities=new Set();for(const p of l.players){if(typeof p.playerId!=='string'||identities.has(p.playerId))throw new Error('Invalid leg identities');identities.add(p.playerId);}
  const p=l.players.find(p=>p.playerId===playerId&&!p.isBot);if(!p)continue;
  const visits=p.visits.map(normalizeVisit);if(outRule!=null&&(!visits.length||visits.some(v=>v.outRule!==outRule)))continue;
  rows.push({leg:l,player:p,visits,day:d});
 }
 return rows.sort((a,b)=>Date.parse(a.leg.date)-Date.parse(b.leg.date)||a.leg.legId.localeCompare(b.leg.legId));
}
export function heatmap(darts){
 const fields=Object.fromEntries(FIELDS.map(f=>[f,{field:f,hitCount:0,aimAttempts:0,aimHits:0,sameSegmentMisses:0,neighborMisses:0,otherMisses:0,misses:0}]));
 const matrix=Object.create(null);let aimKnown=0,aimHits=0,neighbor=0,same=0,other=0,misses=0;
 for(const d of darts){
  const h=field(d.hit);fields[h.field].hitCount++;
  if(d.target==null)continue;const t=field(d.target);if(t.field==='MISS')throw new Error('Invalid target');
  aimKnown++;const e=fields[t.field];e.aimAttempts++;
  const row=matrix[t.field]??=Object.create(null);row[h.field]=(row[h.field]??0)+1;
  if(h.field===t.field){aimHits++;e.aimHits++;}
  else if(h.field==='MISS'){misses++;e.misses++;}
  else if(h.segment===t.segment){same++;e.sameSegmentMisses++;}
  else if(t.segment!==25&&h.segment!==25&&[1,19].includes((order.indexOf(h.segment)-order.indexOf(t.segment)+20)%20)){neighbor++;e.neighborMisses++;}
  else{other++;e.otherMisses++;}
 }
 return {fields:Object.values(fields).map(f=>({...f,hitSharePct:ratio(f.hitCount,darts.length),aimHitPct:ratio(f.aimHits,f.aimAttempts)})),matrix,observedDarts:darts.length,aimKnown,aimHits,aimHitPct:ratio(aimHits,aimKnown),sameSegmentMisses:same,neighborMisses:neighbor,otherMisses:other,misses,geometry:'field-only'};
}
export function performanceCenter(legs,options){
 const rows=selectPerformanceLegs(legs,options),selected=rows.map(x=>x.leg),r=summarizeLegs(selected,{playerId:options.playerId,excludeBots:true})[0]??{};
 const visits=rows.flatMap(x=>x.visits),darts=visits.flatMap(v=>v.darts??[]),map=heatmap(darts),full=visits.filter(v=>v.dartsThrown===3).map(v=>v.scoredPoints);
 const winning=rows.filter(x=>x.player.won),winCounts=winning.filter(x=>x.visits.length&&x.visits.every(v=>v.dartsThrown!==null)).map(x=>sum(x.visits,v=>v.dartsThrown));
 const finishes=visits.filter(v=>v.finish),finishPoints=finishes.map(v=>v.scoredPoints);
 const scoreStage=visits.filter(v=>v.restBefore>(v.outRule==='double'?170:180)),scoreKnown=scoreStage.filter(v=>v.dartsThrown!==null);
 const scoreDarts=sum(scoreKnown,v=>v.dartsThrown);
 const knownRest=visits.filter(v=>canFinish(v.restBefore,3,v.outRule));
 const breakdown=[[1,40],[41,80],[81,120],[121,170],[171,180]].map(([from,to])=>{const a=knownRest.filter(v=>v.restBefore>=from&&v.restBefore<=to),wins=a.filter(v=>v.finish).length;return {from,to,attempts:a.length,successes:wins,pct:ratio(wins,a.length)};});
 const ring=mult=>darts.filter(d=>field(d.hit).multiplier===mult).length,aim=mult=>darts.filter(d=>d.target!=null&&field(d.target).multiplier===mult),triple=aim(3),single=aim(1);
 const metric={};const put=(key,label,value,unit='count',sample=null,coverage=null)=>metric[key]={label,value,unit,sample,coverage};
 put('legs','Legs',rows.length);put('wins','Leg-Siege',winning.length);put('losses','Nicht gewonnene Legs',rows.length-winning.length);
 put('winPct','Leg-Siegquote',ratio(winning.length,rows.length),'pct',rows.length);
 put('matches','Matches (eindeutig)',new Set(selected.map(l=>l.matchId)).size);
 put('points','Gutgeschriebene Punkte',r.points??0);
 put('visits','Aufnahmen',visits.length);put('knownDarts','Bekannte Dartanzahl',r.knownDarts??0);
 put('knownVisits','Aufnahmen mit Dartanzahl',r.knownVisits??0);put('unknownVisits','Aufnahmen ohne Dartanzahl',visits.length-(r.knownVisits??0));
 put('average3','3-Dart-Average',r.average3??null,'points',r.knownDarts??0,r.dartCountVisitCoverage??null);
 put('averageKnown','Average (bekannte Teilmenge)',r.average3KnownSubset??null,'points',r.knownDarts??0,r.dartCountVisitCoverage??null);
 put('first9','First 9',r.first9Average??null,'points',r.first9Legs??0,r.first9Coverage??null);
 put('first9Legs','First-9-auswertbare Legs',r.first9Legs??0);
 put('scoringAverage','Scoring-Average (Rest über Max-Finish)',scoreStage.length===scoreKnown.length&&scoreDarts?3*sum(scoreStage,v=>v.scoredPoints)/scoreDarts:null,'points',scoreDarts,ratio(scoreKnown.length,scoreStage.length));
 put('scoringVisits','Scoring-Aufnahmen außerhalb Finishbereich',scoreStage.length);
 put('busts','Bust-Aufnahmen',r.busts??0);put('bustPct','Bust-Quote',ratio(r.busts??0,visits.length),'pct',visits.length);
 put('zeroVisits','Null-Aufnahmen',visits.filter(v=>v.scoredPoints===0).length);
 put('maxVisit','Höchste Aufnahme',r.highVisit??null,'points',visits.length);
 put('minVisit','Niedrigste Aufnahme',min(visits.map(v=>v.scoredPoints)),'points',visits.length);
 put('visitMean','Punkte je Aufnahme (auch verkürzte)',mean(visits.map(v=>v.scoredPoints)),'points',visits.length);
 put('fullVisitMean','Ø volle 3-Dart-Aufnahmen',mean(full),'points',full.length);
 put('fullVisitSD','Streuung voller Aufnahmen',sd(full),'points',full.length);
 put('fullVisitMedian','Median voller Aufnahmen',full.length?((a)=> (a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2)(full.slice().sort((a,b)=>a-b)):null,'points',full.length);
 put('fullVisits','Aufnahmen mit genau drei Darts',full.length);
 for(const n of [26,45,60,80,100,120,140,160,180]){
  const count=visits.filter(v=>v.scoredPoints>=n).length;put('atLeast'+n,n===180?'180er':n+'+ Aufnahmen',count);put('atLeast'+n+'Pct',n+'+ Anteil',ratio(count,visits.length),'pct',visits.length);
 }
 put('finishes','Checkouts',finishes.length);put('highFinish','Höchstes Finish',max(finishPoints),'points',finishes.length);put('lowFinish','Niedrigstes Finish',min(finishPoints),'points',finishes.length);put('meanFinish','Ø Checkout-Punkte',mean(finishPoints),'points',finishes.length);
 put('highFinishes100','100+ Finishes',finishPoints.filter(n=>n>=100).length);
 put('finishableVisits','Mathematisch finishbare Startreste',knownRest.length);put('finishableVisitPct','Finishbare Aufnahmen erfolgreich',ratio(knownRest.filter(v=>v.finish).length,knownRest.length),'pct',knownRest.length);
 put('checkoutAttempts','Bekannte Abschlussversuche',r.checkoutAttempts??0);put('checkoutHits','Erfolgreiche bekannte Abschlussversuche',r.checkoutHits??0);put('checkoutPct','Checkout-Dart-Quote',r.checkoutDartPct??null,'pct',r.checkoutAttempts??0,r.checkoutClassificationCoverage??null);
 put('doubleAttempts','Bekannte Doppelziele',r.knownDoubleTargets??0);put('doubleHits','Exakte Doppeltreffer',r.doubleTargetHits??0);put('doublePct','Doppelziel-Quote',r.doubleTargetPct??null,'pct',r.knownDoubleTargets??0,r.targetCoverage??null);
 put('tripleAttempts','Bekannte Tripleziele',triple.length);put('tripleHits','Exakte Tripletreffer',triple.filter(d=>d.target===d.hit).length);put('triplePct','Tripleziel-Quote',ratio(triple.filter(d=>d.target===d.hit).length,triple.length),'pct',triple.length,r.targetCoverage??null);
 put('singleAttempts','Bekannte Singleziele',single.length);put('singlePct','Singleziel-Quote',ratio(single.filter(d=>d.target===d.hit).length,single.length),'pct',single.length,r.targetCoverage??null);
 put('observed','Beobachtete Trefferfelder',darts.length);put('knownAim','Bekannte Zielfelder',map.aimKnown);put('aimPct','Exakte Zielquote',map.aimHitPct,'pct',map.aimKnown,r.targetCoverage??null);
 for(const [k,l,n] of [['singles','Singles inkl. SB',ring(1)],['doubles','Doubles inkl. DB',ring(2)],['triples','Triples',ring(3)],['miss','Fehlwürfe (MISS)',ring(0)]]){
  put(k,l,n);put(k+'Share',l+' – Anteil beobachteter Darts',ratio(n,darts.length),'pct',darts.length,r.hitCoverage??null);
 }
 put('neighborMisses','Nachbarsegment statt Ziel',map.neighborMisses);put('sameSegmentMisses','Richtige Zahl, falscher Ring',map.sameSegmentMisses);
 put('neighborPct','Nachbarsegment-Anteil bekannter Ziele',ratio(map.neighborMisses,map.aimKnown),'pct',map.aimKnown);
 put('sameSegmentPct','Falscher Ring bei bekanntem Ziel',ratio(map.sameSegmentMisses,map.aimKnown),'pct',map.aimKnown);
 put('wonDartCoverage','Siegerlegs mit Dartanzahl',ratio(winCounts.length,winning.length),'pct',winning.length);put('bestWonDarts','Kürzestes gewonnenes Leg',min(winCounts),'darts',winCounts.length);put('worstWonDarts','Längstes gewonnenes Leg',max(winCounts),'darts',winCounts.length);put('meanWonDarts','Ø Darts pro gewonnenem Leg',mean(winCounts),'darts',winCounts.length);
 put('activeDays','Tage mit Matchdaten',new Set(rows.map(x=>x.day)).size);
 put('dartCoverage','Aufnahmen mit bekannter Dartanzahl',r.dartCountVisitCoverage??null,'pct',visits.length);
 put('hitCoverage','Trefferfeld-Abdeckung',r.hitCoverage??null,'pct',r.knownDarts??0);
 put('targetCoverage','Ziel-Abdeckung',r.targetCoverage??null,'pct',r.knownDarts??0);
 put('checkoutCoverage','Checkout-Klassifikationsabdeckung',r.checkoutClassificationCoverage??null,'pct',r.knownDarts??0);
 return {playerId:options.playerId,metrics:metric,heatmap:map,checkoutBrackets:breakdown,mode:options.mode??'mixed',outRule:options.outRule??'mixed',selectedLegIds:selected.map(x=>x.legId),observedFullVisits:full.length};
}
export function performancePeriods(legs,options,windows=[7,30,90,365]){
 const today=calendarDay(options.asOf,options.timeZone??'Europe/Berlin');
 return windows.map(days=>{
  if(!Number.isInteger(days)||days<1||days>730)throw new RangeError('period');
  const current=performanceCenter(legs,{...options,fromDay:shiftDay(today,1-days),toDay:today}),previous=performanceCenter(legs,{...options,fromDay:shiftDay(today,1-2*days),toDay:shiftDay(today,-days)});
  const delta={};for(const k of ['average3','first9','checkoutPct','doublePct','winPct','fullVisitSD']){const a=current.metrics[k].value,b=previous.metrics[k].value;delta[k]=a==null||b==null?null:a-b;}
  return {days,current,previous,delta};
 });
}
export function headToHead(legs,{playerId,opponentId,...options}){
 if(playerId===opponentId||typeof opponentId!=='string')throw new RangeError('Different opponent required');
 const selected=selectPerformanceLegs(legs,{playerId,...options}).filter(x=>x.leg.players.length===2&&x.leg.players.some(p=>p.playerId===opponentId));
 const l=selected.map(x=>x.leg),my=selected.filter(x=>x.player.won).length,their=l.filter(x=>x.players.find(p=>p.playerId===opponentId).won).length;
 return {playerId,opponentId,legs:l.length,myWins:my,opponentWins:their,unresolved:l.length-my-their,myWinPct:ratio(my,l.length),summaries:summarizeLegs(l),recent:l.slice(-10).reverse().map(x=>({date:x.date,legId:x.legId,matchId:x.matchId,winnerId:x.players.find(p=>p.won)?.playerId??null}))};
}
export function trainingPerformance(records,options){
 const rows=completedTraining(records,options),darts=sum(rows,x=>x.result.darts),scoring=rows.filter(x=>['high-score','count-up','score-race'].includes(x.session.mode)),scoreDarts=sum(scoring,x=>x.result.darts);
 const exact=Object.create(null);for(const {result:r} of rows)for(const [k,v] of Object.entries(r.targets)){if(!FIELDS.includes(k)||k==='MISS')continue;const a=exact[k]??={target:k,attempts:0,hits:0};a.attempts+=v.attempts;a.hits+=v.hits;}
 const checkout=rows.flatMap(x=>x.result.history.filter(h=>typeof h.success==='boolean'&&typeof h.usedSlots==='number').map(h=>({...h,budget:x.session.config.darts,mode:x.session.mode})));
 return {sessions:rows.length,darts,scoringAverage:scoreDarts?3*sum(scoring,x=>x.result.score)/scoreDarts:null,scoringDarts:scoreDarts,exactTargets:Object.values(exact).map(x=>({...x,pct:ratio(x.hits,x.attempts)})),pressureTasks:['checkout-sudden','checkout-streak','pressure-9','matchdart'].map(mode=>{const a=checkout.filter(x=>x.mode===mode);return {mode,attempts:a.length,wins:a.filter(x=>x.success).length,pct:ratio(a.filter(x=>x.success).length,a.length)};}),checkoutByBudget:[...new Set(checkout.map(x=>x.budget))].map(b=>{const a=checkout.filter(x=>x.budget===b);return {budget:b,attempts:a.length,wins:a.filter(x=>x.success).length,pct:ratio(a.filter(x=>x.success).length,a.length)};})};
}
// Match wins require explicit, finished match metadata. Never infer from won legs.
export function matchOutcomes(adapted,{playerId,asOf,timeZone='Europe/Berlin',fromDay,toDay,mode,opponentId}={}){
 if(!Array.isArray(adapted)||!playerId||playerId===opponentId||!Number.isFinite(Date.parse(asOf)))throw new TypeError('adapted matches and identity required');
 const seen=new Set(),matches=[];
 for(const a of adapted){
  const m=a?.match;
  if(!m||typeof m.matchId!=='string'||seen.has(m.matchId)||!Number.isFinite(Date.parse(m.date))||!Array.isArray(m.participants))throw new Error('Invalid or duplicate match metadata');
  seen.add(m.matchId);
  if(!m.finished||!m.participants.some(p=>p.playerId===playerId&&!p.isBot))continue;
  if(!m.participants.some(p=>p.playerId===m.winnerId))throw new Error('Invalid winner');
  const day=calendarDay(m.date,timeZone);
  if(Date.parse(m.date)>Date.parse(asOf)||fromDay&&day<fromDay||toDay&&day>toDay||mode!=null&&m.mode!==mode)continue;
  if(opponentId!=null&&(m.participants.length!==2||!m.participants.some(p=>p.playerId===opponentId)))continue;
  matches.push(m);
 }
 const wins=matches.filter(m=>m.winnerId===playerId).length,competitive=matches.filter(m=>m.participants.length>1),competitiveWins=competitive.filter(m=>m.winnerId===playerId).length;
 return {finishedMatches:matches.length,matchWins:wins,matchWinPct:ratio(wins,matches.length),soloMatches:matches.length-competitive.length,competitiveMatches:competitive.length,competitiveWins,competitiveWinPct:ratio(competitiveWins,competitive.length)};
}
export function performanceTimeline(legs,{bucket='day',...opts}){
 if(!['day','week','month'].includes(bucket))throw new RangeError('bucket');
 const groups=new Map();
 for(const x of selectPerformanceLegs(legs,opts)){
  const day=x.day,weekday=new Date(day+'T00:00:00Z').getUTCDay()||7,key=bucket==='week'?shiftDay(day,1-weekday):bucket==='month'?day.slice(0,7)+'-01':day;
  const list=groups.get(key)??[];list.push(x.leg);groups.set(key,list);
 }
 return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([day,ls])=>{
  const r=summarizeLegs(ls,{playerId:opts.playerId,excludeBots:true})[0];
  return {day,legs:r.legs,wins:r.wins,average3:r.average3,first9:r.first9Average,checkoutPct:r.checkoutDartPct,knownDarts:r.knownDarts,coverage:r.dartCountVisitCoverage};
 });
}
