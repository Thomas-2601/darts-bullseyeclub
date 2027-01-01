import {completedTraining,calendarDay,shiftDay} from './player-history.mjs';
import {field,outAllowed} from './darts.mjs';
const MODES=new Set(['checkout-121','checkout-random','matchdart','finish-170','finish-40','finish-32','checkout-sudden','checkout-streak','pressure-9','catch-40']);
const brackets=[[2,40],[41,80],[81,120],[121,170]];
const pct=(n,d)=>d?100*n/d:null;
const empty=()=>({attempts:0,successes:0,darts:0,bustedAttempts:0,bustedVisits:0,atDoubleRest:0,finishedAtDoubleRest:0});
function add(a,b){for(const k of Object.keys(a))a[k]+=b[k];}
function result(a){return {...a,successPct:pct(a.successes,a.attempts),bustPct:pct(a.bustedAttempts,a.attempts),dartsPerAttempt:a.attempts?a.darts/a.attempts:null,finishAtDoubleRestPct:pct(a.finishedAtDoubleRest,a.atDoubleRest)};}
// Replay one attempt's actual events; slots lost to a bust never become fictitious darts.
function attemptsFor({session:s,result:r}){
 let index=0;
 const list=[];
 for(const h of r.history){
  let rest=h.target,visitStart=rest,used=0,actual=0,busts=0,dbl=0,finDouble=0,success=false;
  while(used<s.config.darts&&!success){
   if(used%3===0)visitStart=rest;
   const event=s.events[index++];if(!event)throw Error('Checkout-Verlauf unvollständig');
   const d=field(event.hit),before=rest,atDouble=before===50||(before>=2&&before<=40&&before%2===0);
   if(atDouble)dbl++;
   const next=rest-d.points,bust=next<0||next===1||(next===0&&!outAllowed(d.field,'double'));
   used++;actual++;
   if(bust){busts++;rest=visitStart;used=Math.min(s.config.darts,Math.ceil(used/3)*3);}
   else{rest=next;if(rest===0){success=true;if(atDouble)finDouble++;}}
  }
  if(success!==h.success||used!==h.usedSlots||(h.actualDarts!=null&&h.actualDarts!==actual))throw Error('Checkout-Replay widerspricht Trainingsverlauf');
  list.push({rest:h.target,attempts:1,successes:Number(success),darts:actual,bustedAttempts:Number(busts>0),bustedVisits:busts,atDoubleRest:dbl,finishedAtDoubleRest:finDouble});
 }
 if(index!==s.events.length)throw Error('Nicht zugeordnete Checkout-Darts');
 return list;
}
export function checkoutDiagnosis(records,{playerId,asOf,timeZone='Europe/Berlin',days=30,budget=3}={}){
 if(![7,30,90].includes(days)||!Number.isInteger(budget)||budget<1||budget>9)throw Error('Ungültiger Checkout-Zeitraum oder Dartbudget');
 const to=calendarDay(asOf,timeZone),from=shiftDay(to,1-days);
 const rows=completedTraining(records,{playerId,asOf,timeZone}).filter(x=>x.day>=from&&MODES.has(x.session.mode)&&x.session.config.darts===budget);
 const total=empty(),byRest=new Map();
 for(const x of rows)for(const d of attemptsFor(x)){
  const r=byRest.get(d.rest)??empty();add(r,d);byRest.set(d.rest,r);add(total,d);
 }
 const groups=brackets.map(([min,max])=>{const a=empty();for(const [rest,x] of byRest)if(rest>=min&&rest<=max)add(a,x);return {min,max,...result(a)};});
 const restRows=[...byRest].sort(([a],[b])=>a-b).map(([rest,a])=>({rest,...result(a)}));
 const weak=restRows.filter(x=>x.attempts>=5&&x.successPct<100).sort((a,b)=>(a.successes+2)/(a.attempts+4)-(b.successes+2)/(b.attempts+4)||b.attempts-a.attempts||a.rest-b.rest)[0];
 const plan=weak?{mode:'checkout-random',options:{min:weak.rest,max:weak.rest,darts:budget,attempts:10},rest:weak.rest,observed:weak}:null;
 return {from,to,timeZone,budget,sessions:rows.length,total:result(total),groups,restRows,plan,
 notice:'Nur beendete Trainings mit gleichem Dartbudget. Bust zählt die tatsächlich geworfenen Darts, nicht die verlorenen Slots. Doppelrest-Quote = abgeschlossene Würfe bei direktem Doppelrest / alle Darts bei direktem Doppelrest; kein Nachweis der Zielabsicht. Empfehlung ab 5 Versuchen je Rest, keine Prognose.'};
}
