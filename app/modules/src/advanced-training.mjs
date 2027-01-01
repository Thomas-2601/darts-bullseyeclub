import {field,canFinish,outAllowed} from './darts.mjs';
const b=(v,min,max,k)=>{if(!Number.isInteger(v)||v<min||v>max)throw new RangeError(k);return v;};
const n20=Array.from({length:20},(_,i)=>i+1);
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const preferred=['D20','D16','D10','D8','D5','D4','D2','D1','DB'];
const definitions={
 '180-hunt':['180 Challenge','scoring','Nur echte 180er zählen. Jede Aufnahme hat drei Darts.','180er'],
 'ton-hunt':['100+ Challenge','scoring','Eine Aufnahme zählt, wenn sie die Schwelle erreicht: 100 Punkte zählen mit, 99 nicht (Schwelle 100 = 100 und mehr).','Erfolge'],
 'scoring-ladder':['Scoring-Leiter','scoring','Je Erfolg steigt die Zielmarke, je Misserfolg sinkt sie.','Erfolge'],
 'scoring-duel':['20 gegen 19','scoring','Wechsle zwischen zwei Zahlen, je Aufnahme oder je Dart. Alle Punkte zählen. So entsteht ein fairer Vergleich am selben Tag.','Punkte'],
 'score-race':['Punktejagd','scoring','Erreiche das Punkteziel innerhalb des Dartlimits. Überwerfen ist erlaubt.','Punkte'],
 'single-clock':['Single Around the Clock','precision','Nur exakte Singles 1 bis 20 in Reihenfolge; optional 25.','Felder'],
 'bull-practice':['Bull-Präzision','precision','Triff das konfigurierte Bull-Feld. Treffer auf das andere Bull sind kein Zieltreffer.','Treffer'],
 'd16-marathon':['D16 Marathon','precision','Alle Würfe auf D16, nur exakte Doppel zählen.','Treffer'],
 'd20-marathon':['D20 Marathon','precision','Alle Würfe auf D20, nur exakte Doppel zählen.','Treffer'],
 'double-ladder':['Doppel-Kette','precision','Bevorzugte Doppel in fester Folge. Erst nach der Zielanzahl an Treffern weiter.','Felder'],
 'triple-ladder':['Triple-Kette','precision','T20 bis T1 absteigend. Erst nach der Zielanzahl an Treffern weiter.','Felder'],
 'neighbor-switch':['Nachbarwechsel','precision','Wechsle pro Dart zwischen dem Zielsegment und seinen beiden echten Board-Nachbarn.','Treffer'],
 'bed-cycle':['Ringwechsel','precision','Wechsle auf einem Segment pro Dart zwischen Single, Double und Triple.','Treffer'],
 'finish-170':['170 Shootout Solo','checkout','Starte jede Aufgabe bei 170; Finish innerhalb des gewählten Dartbudgets.','Checkouts'],
 'finish-40':['D20 Finish-Training','checkout','Rest 40, Double-Out, mit neuem Rest nach jedem Wurf.','Checkouts'],
 'finish-32':['D16 Finish-Training','checkout','Rest 32, Double-Out, mit neuem Rest nach jedem Wurf.','Checkouts'],
 'checkout-sudden':['Sudden Death Checkout','checkout','Zufällige finishbare Reste. Der erste nicht gelöste Versuch beendet die Serie.','Checkouts'],
 'checkout-streak':['Checkout-Serie','checkout','Zufällige finishbare Reste. Erreiche eine ununterbrochene Erfolgsserie.','Checkouts'],
 'catch-40':['Catch 40','checkout','Checke der Reihe nach alle Reste von 61 bis 100 aus, sechs Darts je Rest, mit einem Doppel am Ende. Mit 2 Darts gibt es 3 Punkte, mit 3 Darts 2, mit 4 bis 6 Darts 1. Die 99 geht erst mit 3 Darts und bringt dann 3 Punkte. Höchstens 120 Punkte.','Punkte'],
 'jdc-challenge':['JDC Challenge','spiel','57 Darts in drei Teilen. Teil 1: je drei Darts auf 10 bis 15. Teil 2: je ein Dart auf D1 bis D20 und aufs Bull 50. Teil 3: je drei Darts auf 15 bis 20. In Teil 1 und 3 zählt das getroffene Feld, Single, Doppel und Triple in einer Aufnahme bringen 100 Punkte extra. In Teil 2 bringt jedes Doppel 50 Punkte, das Bull 100. Höchstens 3.380 Punkte.','Punkte'],
 'pressure-9':['9-Dart Finish-Druck','checkout','Rest 121 in höchstens neun Darts. Bust setzt die jeweilige Aufnahme zurück.','Checkouts']
};
export const ADVANCED_MODES=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([k,[name]])=>[k,name])));
export const ADVANCED_INFO=Object.freeze(Object.fromEntries(Object.entries(definitions).map(([k,[name,category,rules,unit]])=>[k,Object.freeze({name,category,rules,unit})])));
/** JDC Challenge: Ziel und Teil je Dart. */
export const JDC_ZIELE=Object.freeze([...[10,11,12,13,14,15].flatMap(n=>[n,n,n]),...n20.map(n=>'D'+n),'DB',...[15,16,17,18,19,20].flatMap(n=>[n,n,n])]);
const jdcTeil=i=>i<18?1:i<39?2:3;
export const isAdvanced=m=>Object.hasOwn(ADVANCED_MODES,m);
const goal=(o,d)=>b(o.limit??d,1,1000,'Dartlimit');
const rounds=(o,d=10)=>b(o.rounds??d,1,100,'Runden');
const targetBull=o=>['SB','DB'].includes(o.target??'DB')?(o.target??'DB'):(()=>{throw new RangeError('Bull target');})();
export function advancedConfig(m,o={}){
 if(!isAdvanced(m))throw new RangeError('Unknown advanced mode');
 switch(m){
 case 'jdc-challenge':return {};
 case 'catch-40':return {min:61,max:100,darts:6,attempts:40};
 case '180-hunt':return {rounds:rounds(o,20)};
 case 'ton-hunt':return {rounds:rounds(o,20),threshold:b(o.threshold??100,1,180,'threshold')};
 case 'scoring-ladder':return {rounds:rounds(o,15),start:b(o.start??60,20,180,'start'),step:b(o.step??20,1,100,'step')};
 case 'scoring-duel':{const wechsel=o.wechsel??'aufnahme',ring=o.ring??'triple',a=b(o.a??20,1,20,'a'),z=b(o.b??19,1,20,'b');if(!['aufnahme','dart'].includes(wechsel)||!['triple','sektor'].includes(ring)||a===z)throw new RangeError('Wechsel');return {rounds:rounds(o,20),wechsel,ring,a,b:z};}
 case 'score-race':return {limit:goal(o,30),goalPoints:b(o.goalPoints??500,1,60000,'goalPoints')};
 case 'single-clock':return {limit:goal(o,100),includeBull:o.includeBull!==false};
 case 'bull-practice':return {limit:goal(o,30),target:targetBull(o)};
 case 'd16-marathon':case 'd20-marathon':return {limit:goal(o,30)};
 case 'double-ladder':case 'triple-ladder':return {limit:goal(o,100),hitsPerTarget:b(o.hitsPerTarget??2,1,10,'hitsPerTarget')};
 case 'neighbor-switch':return {limit:goal(o,30),segment:b(o.segment??20,1,20,'segment')};
 case 'bed-cycle':return {limit:goal(o,30),segment:b(o.segment??20,1,20,'segment')};
 }
 const fixed={'finish-170':170,'finish-40':40,'finish-32':32,'pressure-9':121}[m];
 const darts=b(o.darts??(m==='pressure-9'?9:3),1,9,'darts');
 const attempts=b(o.attempts??10,1,100,'attempts');
 const min=fixed??b(o.min??2,2,170,'min'),max=fixed??b(o.max??80,min,170,'max');
 if(!Array.from({length:max-min+1},(_,i)=>i+min).some(x=>canFinish(x,Math.min(3,darts))))throw new RangeError('No finishable target');
 return {min,max,darts,attempts,...(m==='checkout-streak'?{streakGoal:b(o.streakGoal??3,1,attempts,'streakGoal')}:{})};
}
export function evaluateAdvanced(session,c,rng){
 const m=session.mode,info=ADVANCED_INFO[m],s={mode:m,darts:0,score:0,hits:0,attempts:0,successes:0,round:0,roundDarts:0,roundScore:0,roundHits:0,target:null,rest:null,done:false,reason:null,history:[],hitCounts:Object.create(null),targets:Object.create(null),scoreUnit:info.unit};
 const end=reason=>{s.done=true;s.reason=reason;};
 const close=()=>{s.round++;s.roundDarts=0;s.roundScore=0;s.roundHits=0;};
 const checkout=info.category==='checkout',scoreRound=['180-hunt','ton-hunt','scoring-ladder'].includes(m);
 const reihe=m==='catch-40',jdc=m==='jdc-challenge';
 let queue=[],step=0,streak=0,used=0,actual=0,visitStart=null,threshold=c.start;
 const ringe=new Set();let jdcAufnahme=0;
 let candidates=[];
 if(checkout){candidates=Array.from({length:c.max-c.min+1},(_,i)=>c.min+i).filter(x=>canFinish(x,Math.min(3,c.darts)));s.target=reihe?candidates[0]:candidates[Math.floor(rng()*candidates.length)];s.rest=s.target;s.dartsLeft=c.darts;s.visitDartsLeft=Math.min(3,c.darts);}
 else if(m==='single-clock')queue=[...n20.map(x=>'S'+x),...(c.includeBull?['SB']:[])];
 else if(m==='double-ladder')queue=[...preferred];
 else if(m==='triple-ladder')queue=[...n20.slice().reverse().map(x=>'T'+x)];
 else if(m==='neighbor-switch'){const idx=order.indexOf(c.segment);queue=[c.segment,order[(idx+19)%20],order[(idx+1)%20]].map(x=>'S'+x);}
 else if(m==='bed-cycle')queue=['S','D','T'].map(x=>x+c.segment);
 else if(m==='bull-practice')s.target=c.target;
 else if(m==='d16-marathon')s.target='D16';
 else if(m==='d20-marathon')s.target='D20';
 else if(jdc){s.target=JDC_ZIELE[0];s.teil=1;s.teile=[0,0,0];s.shanghais=0;s.gesamtDarts=JDC_ZIELE.length;}
 if(queue.length)s.target=queue[0];
 if(scoreRound)s.targetScore=m==='180-hunt'?180:m==='ton-hunt'?c.threshold:threshold;
 if(m==='score-race')s.goalPoints=c.goalPoints;
 const duell=m==='scoring-duel'?i=>{const z=(c.wechsel==='dart'?i:Math.floor(i/3))%2?c.b:c.a;return c.ring==='triple'?'T'+z:z;}:null;if(duell)s.target=duell(0);
 for(const ev of session.events){
  if(s.done)throw new RangeError('Event after completion');
  const d=field(ev.hit),target=s.target;
  s.darts++;s.roundDarts++;s.roundScore+=d.points;s.hitCounts[d.field]=(s.hitCounts[d.field]??0)+1;
  if(checkout){
    if(used%3===0)visitStart=s.rest;
    used++;actual++;const r=s.rest-d.points,bust=r<0||r===1||(r===0&&!outAllowed(d.field,'double')),finish=r===0&&!bust;
    if(bust){s.rest=visitStart;used=Math.min(c.darts,Math.ceil(used/3)*3);}else s.rest=r;
    s.roundDarts=used;
    if(finish||used>=c.darts){
      s.attempts++;s.successes+=Number(finish);const punkte=!reihe?Number(finish):!finish?0:used===2||used===3&&!canFinish(target,2)?3:used===3?2:1;s.score+=punkte;streak=finish?streak+1:0;
      s.history.push({target,success:finish,usedSlots:used,actualDarts:actual,streak,...(reihe?{punkte}:{})});
      s.streak=streak;s.bestStreak=Math.max(s.bestStreak??0,streak);close();used=actual=0;
      if(m==='checkout-sudden'&&!finish)end('streak-ended');
      else if(m==='checkout-streak'&&streak>=c.streakGoal)end('goal');
      else if(s.attempts>=c.attempts)end('complete');
      else{s.target=reihe?candidates[s.attempts]:candidates[Math.floor(rng()*candidates.length)];s.rest=s.target;}
    }
    s.dartsLeft=s.done?0:c.darts-used;s.visitDartsLeft=s.done?0:Math.min(3-used%3,c.darts-used);
  }else if(scoreRound){
    if(s.roundDarts===3){
      const thresholdNow=s.targetScore,win=s.roundScore>=thresholdNow;
      s.score+=Number(win);s.history.push({round:s.round+1,score:s.roundScore,targetScore:thresholdNow,success:win});
      if(m==='scoring-ladder'){threshold=Math.max(20,Math.min(180,threshold+(win?c.step:-c.step)));s.targetScore=threshold;}
      close();if(s.round>=c.rounds)end('complete');
    }
  }else if(duell){
    const hit=typeof target==='number'?d.segment===target:d.field===target,t=s.targets[String(target)]??={attempts:0,hits:0};t.attempts++;t.hits+=Number(hit);s.hits+=Number(hit);
    s.score+=d.points;if(s.roundDarts===3){s.history.push({round:s.round+1,score:s.roundScore});close();}
    if(s.round>=c.rounds)end('complete');else s.target=duell(s.darts);
  }else if(jdc){
    const i=s.darts-1,teil=jdcTeil(i),hit=typeof target==='number'?d.segment===target:d.field===target,t=s.targets[String(target)]??={attempts:0,hits:0};t.attempts++;t.hits+=Number(hit);s.hits+=Number(hit);
    let p=!hit?0:teil!==2?d.points:target==='DB'?100:50;if(hit&&teil!==2)ringe.add(d.multiplier);
    if(ringe.size===3){p+=100;s.shanghais++;ringe.clear();}
    s.score+=p;s.teile[teil-1]+=p;jdcAufnahme+=p;if(s.roundDarts===3){s.history.push({round:s.round+1,teil,score:jdcAufnahme});close();ringe.clear();jdcAufnahme=0;}
    s.target=JDC_ZIELE[s.darts]??null;if(s.target==null)end('complete');else s.teil=jdcTeil(s.darts);
  }else if(m==='score-race'){
    s.score+=d.points;if(s.roundDarts===3)close();
    if(s.score>=c.goalPoints)end('goal');
    else if(s.darts>=c.limit)end('limit');
  }else{
    const hit=d.field===target,t=s.targets[target]??={attempts:0,hits:0};
    t.attempts++;t.hits+=Number(hit);s.hits+=Number(hit);
    if(['single-clock','double-ladder','triple-ladder'].includes(m)){
      if(hit){step++;if(step>=(c.hitsPerTarget??1)){s.score++;s.round++;step=0;s.target=queue[s.round]??null;if(!s.target)end('complete');}}
      s.targetHits=step;s.requiredTargetHits=c.hitsPerTarget??1;
    }else{
      s.score+=Number(hit);if(['neighbor-switch','bed-cycle'].includes(m))s.target=queue[s.darts%queue.length];
      if(s.roundDarts===3)close();
    }
    if(!s.done&&s.darts>=c.limit)end('limit');
  }
 }
 return s;
}
