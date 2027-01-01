import {field,canFinish,outAllowed} from './darts.mjs';
import {ADVANCED_MODES,isAdvanced,advancedConfig,evaluateAdvanced} from './advanced-training.mjs';
const range=(n)=>Array.from({length:n},(_,i)=>i+1);
const freezeModes={
  '100-20':'100 Darts auf 20','100-19':'100 Darts auf 19','100-18':'100 Darts auf 18',
  'segment':'Freies Segmenttraining','high-score':'High Score','count-up':'Count Up',
  'double-clock':'Double Around the Clock','triple-clock':'Triple Around the Clock',
  'checkout-121':'121 Checkout Ladder','checkout-random':'Zufällige Checkouts',
  'shanghai':'Shanghai','halve-it':'Halve It','bobs-27':"Bob's 27",'matchdart':'Matchdart Challenge',
  'double-elimination':'Doppel-Elimination','target-switch':'Zielwechsel','scoring-consistency':'Konstanztraining'
};
export const MODES=Object.freeze({...freezeModes,...ADVANCED_MODES});
/** Gleiche Aufgabe unter zwei Namen: „Count Up“ steht nicht mehr zur Wahl, alte Einheiten bleiben lesbar und zählen bei High Score mit. */
export const DOPPELTE_UEBUNGEN=Object.freeze(['count-up']);
/** Spielregel in einem Satz, für Übungen ohne Eintrag in ADVANCED_INFO. */
export const UEBUNG_REGEL=Object.freeze({
 '100-20':'Alle Darts auf die 20. Single, Doppel und Triple zählen als Treffer.','100-19':'Alle Darts auf die 19. Single, Doppel und Triple zählen als Treffer.','100-18':'Alle Darts auf die 18. Single, Doppel und Triple zählen als Treffer.',
 segment:'Alle Darts auf ein Ziel, das du selbst wählst.','high-score':'Reines Scoring ohne festes Ziel: Hol in deinen Aufnahmen so viele Punkte wie möglich. Alles wird zusammengezählt.','count-up':'Reines Scoring ohne festes Ziel: Hol in deinen Aufnahmen so viele Punkte wie möglich. Alles wird zusammengezählt, genau wie bei High Score.',
 'double-clock':'Der Reihe nach von D1 bis D20, zum Schluss Bull 50. Weiter geht es erst nach einem Treffer.','triple-clock':'Der Reihe nach von T1 bis T20. Weiter geht es erst nach einem Treffer.',
 'checkout-121':'Du startest bei 121. Geschafft: Der nächste Rest ist höher. Nicht geschafft: Er ist niedriger.','checkout-random':'Ausgeloste Reste ausmachen, mit einem Doppel am Ende.',matchdart:'Ausgeloste Reste mit sehr wenigen Darts ausmachen.',
 shanghai:'Runde 1 auf die 1, Runde 2 auf die 2 und so weiter. Single, Doppel und Triple in einer Aufnahme beenden die Übung sofort.','halve-it':'Neun feste Ziele, eins je Aufnahme. Triffst du es gar nicht, halbieren sich deine Punkte.','bobs-27':'Du startest mit 27 Punkten und wirfst je drei Darts auf D1 bis Bull. Treffer bringen den Wert des Doppels, eine Aufnahme ohne Treffer kostet ihn.',
 'double-elimination':'Jedes Doppel einmal treffen. Verfehlte kommen später noch einmal dran.','target-switch':'Nach jedem Dart ein neues, ausgelostes Ziel.','scoring-consistency':'Triff in jeder Aufnahme die Zielpunkte so genau wie möglich.'});
/** Name mit gewählter Dartzahl: „60 Darts auf 20“. */
export const uebungsName=(mode,c={})=>mode==='segment'&&typeof c.target==='number'?(c.limit??30)+' Darts auf '+(c.target===25?'Bull':c.target):mode==='ton-hunt'&&c.threshold!=null?c.threshold+'+ Challenge':MODES[mode];
const bounded=(x,min,max,name)=>{if(!Number.isInteger(x)||x<min||x>max)throw new RangeError(name);return x;};
const copy=x=>JSON.parse(JSON.stringify(x));
const doubles=[...range(20).map(n=>'D'+n),'DB'];
const triples=range(20).map(n=>'T'+n);
function random(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function targetMatch(hit,target){
  const d=field(hit);
  if(target==='ANY_DOUBLE')return d.multiplier===2;
  if(target==='ANY_TRIPLE')return d.multiplier===3;
  if(typeof target==='number')return d.segment===target;
  return hit===target;
}
function config(mode,opts){
  if(!Object.hasOwn(MODES,mode))throw new RangeError('Unknown mode');
  if(isAdvanced(mode))return advancedConfig(mode,opts);
  if(mode.startsWith('100-'))return {limit:100,target:Number(mode.slice(4))};
  switch(mode){
    case 'segment':{
      const t=opts.target??20;if(typeof t==='number')bounded(t,1,25,'target');else if(field(t).points===0)throw new RangeError('target');
      return {limit:bounded(opts.limit??30,1,1000,'limit'),target:t};
    }
    case 'high-score':case 'count-up':return {rounds:bounded(opts.rounds??10,1,100,'rounds')};
    case 'double-clock':case 'triple-clock':return {limit:bounded(opts.limit??300,1,1000,'limit'),includeBull:mode==='double-clock'&&opts.includeBull!==false};
    case 'checkout-121':case 'checkout-random':case 'matchdart':{
      const max=bounded(opts.max??170,2,170,'max'),min=bounded(opts.min??(mode==='checkout-121'?101:2),2,max,'min');
      const start=bounded(opts.start??(mode==='checkout-121'?121:min),min,max,'start');
      const darts=bounded(opts.darts??(mode==='checkout-121'?9:mode==='matchdart'?1:3),1,9,'darts');
      const candidates=range(max-min+1).map(n=>n+min-1).filter(n=>canFinish(n,Math.min(3,darts)));
      if(!candidates.length)throw new RangeError('No finishable target in range');
      if(mode==='checkout-121'&&!candidates.includes(start))throw new RangeError('Start is not finishable');
      return {min,max,start,darts,attempts:bounded(opts.attempts??10,1,100,'attempts')};
    }
    case 'double-elimination':return {limit:bounded(opts.limit??90,1,1000,'limit'),includeBull:opts.includeBull!==false};
    case 'target-switch':return {limit:bounded(opts.limit??30,1,1000,'limit'),pool:['all','single','double','triple'].includes(opts.pool??'all')?(opts.pool??'all'):(()=>{throw new RangeError('pool');})()};
    case 'scoring-consistency':return {rounds:bounded(opts.rounds??10,1,100,'rounds'),targetScore:bounded(opts.targetScore??60,0,180,'targetScore'),tolerance:bounded(opts.tolerance??15,0,180,'tolerance')};
    case 'shanghai':return {rounds:bounded(opts.rounds??7,1,20,'rounds')};
    case 'halve-it':return {};
    case 'bobs-27':return {};
  }
}
function nextLadder(rest,success,c){
  const step=success?1:-1;let r=rest;
  do{r+=step;if(r<c.min||r>c.max)return rest;}while(!canFinish(r,Math.min(c.darts,3)));
  return r;
}
export function createSession(mode,{id,playerId,seed=1,startedAt,options={}}={}){
  if(typeof id!=='string'||!id||typeof playerId!=='string'||!playerId||!Number.isFinite(Date.parse(startedAt)))throw new TypeError('id, playerId, ISO startedAt required');
  bounded(seed,0,4294967295,'seed');
  const spec={schemaVersion:1,id,playerId,mode,seed,startedAt,config:config(mode,options),events:[]};
  return spec;
}
const HALVE=[20,19,'ANY_DOUBLE',18,17,'ANY_TRIPLE',16,15,'SB_OR_DB'];
// Recompute pure state from event list; undo is removing last event. No hidden randomness.
export function evaluate(session){
  if(session?.schemaVersion!==1||!Array.isArray(session.events))throw new TypeError('Invalid session');
  const {mode,config:c}=session;
  if(typeof session.id!=='string'||!session.id||typeof session.playerId!=='string'||!session.playerId||!Number.isFinite(Date.parse(session.startedAt)))throw new TypeError('Invalid session identity');
  bounded(session.seed,0,4294967295,'seed');
  // Validate config of loaded sessions against canonical configuration
  const normalized=config(mode,c);
  if(!c||Object.keys(c).length!==Object.keys(normalized).length||Object.keys(normalized).some(k=>c[k]!==normalized[k]))throw new RangeError('Invalid session config');
  const rng=random(session.seed);
  if(isAdvanced(mode))return evaluateAdvanced(session,c,rng);
  const s={mode,darts:0,score:mode==='bobs-27'?27:mode==='halve-it'?40:0,hits:0,attempts:0,successes:0,round:0,roundDarts:0,roundScore:0,roundHits:0,target:null,rest:null,done:false,reason:null,history:[],hitCounts:Object.create(null),targets:Object.create(null)};
  let shanghai=new Set(), candidates=[];
  const singleFields=range(20).map(n=>'S'+n);
  let elimination=mode==='double-elimination'?(c.includeBull?[...doubles]:doubles.slice(0,20)):[];
  const switchPool=mode==='target-switch'?(c.pool==='single'?[...singleFields,'SB']:c.pool==='double'?doubles:c.pool==='triple'?triples:[...singleFields,'SB',...doubles,...triples]):[];
  const chooseSwitch=prev=>{const pool=switchPool.filter(t=>t!==prev);return pool[Math.floor(rng()*pool.length)];};
  const ends=reason=>{s.done=true;s.reason=reason;};
  const closeRound=()=>{s.round++;s.roundDarts=0;s.roundScore=0;s.roundHits=0;shanghai=new Set();};
  const clock=mode==='double-clock'?(c.includeBull?doubles:doubles.slice(0,20)):triples;
  const checkout=['checkout-121','checkout-random','matchdart'].includes(mode);
  if(checkout){
    candidates=range(c.max-c.min+1).map(n=>n+c.min-1).filter(n=>canFinish(n,Math.min(3,c.darts)));
    s.target=mode==='checkout-121'?c.start:candidates[Math.floor(rng()*candidates.length)];s.rest=s.target;
  }else if(mode.startsWith('100-')||mode==='segment')s.target=c.target;
  else if(mode.endsWith('-clock'))s.target=clock[0];
  else if(mode==='shanghai')s.target=1;
  else if(mode==='halve-it')s.target=HALVE[0];
  else if(mode==='bobs-27')s.target=doubles[0];
  else if(mode==='double-elimination'){s.target=elimination[0];s.remainingTargets=[...elimination];}
  else if(mode==='target-switch')s.target=chooseSwitch(null);
  for(const event of session.events){
    if(s.done)throw new RangeError('Event after completion');
    const d=field(event.hit),target=s.target;
    s.darts++;s.roundDarts++;s.hitCounts[d.field]=(s.hitCounts[d.field]??0)+1;
    let hit=target===null?null:target==='SB_OR_DB'?d.segment===25:checkout?null:targetMatch(d.field,target);
    if(hit!==null){const t=s.targets[String(target)]??={attempts:0,hits:0};t.attempts++;t.hits+=Number(hit);s.hits+=Number(hit);}
    if(mode.startsWith('100-')||mode==='segment'){if(hit)s.score+=d.points;if(s.darts===c.limit)ends('complete');}
    else if(mode==='double-elimination'){
      const current=elimination.shift();if(hit)s.score++;else elimination.push(current);
      s.target=elimination[0]??null;s.remainingTargets=[...elimination];
      if(!elimination.length)ends('complete');else if(s.darts>=c.limit)ends('limit');
    }else if(mode==='target-switch'){
      if(hit)s.score++;
      if(s.darts>=c.limit)ends('complete');else s.target=chooseSwitch(target);
    }else if(mode==='scoring-consistency'){
      s.roundScore+=d.points;
      if(s.roundDarts===3){const delta=Math.abs(s.roundScore-c.targetScore),within=delta<=c.tolerance;s.score+=Number(within);s.history.push({round:s.round+1,score:s.roundScore,targetScore:c.targetScore,absoluteError:delta,within});closeRound();if(s.round===c.rounds)ends('complete');}
    }else if(mode==='high-score'||mode==='count-up'){s.score+=d.points;s.roundScore+=d.points;if(s.roundDarts===3){s.history.push({round:s.round+1,score:s.roundScore});closeRound();if(s.round===c.rounds)ends('complete');}}
    else if(mode.endsWith('-clock')){if(hit){s.round++;s.target=clock[s.round]??null;s.score=s.round;if(!s.target)ends('complete');}if(!s.done&&s.darts>=c.limit)ends('limit');}
    else if(mode==='shanghai'){
      if(hit){s.score+=d.points;shanghai.add(d.multiplier);}
      if(shanghai.size===3)ends('shanghai');
      else if(s.roundDarts===3){closeRound();s.target=s.round+1;if(s.round===c.rounds)ends('complete');}
    }else if(mode==='halve-it'){
      if(hit){s.roundScore+=d.points;s.roundHits++;}
      if(s.roundDarts===3){s.score=s.roundHits?s.score+s.roundScore:Math.floor(s.score/2);closeRound();s.target=HALVE[s.round]??null;if(!s.target)ends('complete');}
    }else if(mode==='bobs-27'){
      if(hit){s.score+=d.points;s.roundHits++;}
      if(s.roundDarts===3){if(!s.roundHits)s.score-=field(target).points;closeRound();s.target=doubles[s.round]??null;if(s.score<0)ends('busted');else if(!s.target)ends('complete');}
    }else if(checkout){
      // A checkout attempt can span visits; bust restores the visit start only.
      if(s.roundDarts%3===1)s.visitStart=s.rest;
      const remaining=s.rest-d.points;
      const bust=remaining<0||remaining===1||(remaining===0&&!outAllowed(d.field,'double'));
      const finish=!bust&&remaining===0;
      if(bust){
        s.rest=s.visitStart;
        // consume remaining slots in this visit, but do not count unthrown darts
        s.roundDarts=Math.min(c.darts,Math.ceil(s.roundDarts/3)*3);
      }else s.rest=remaining;
      if(finish||s.roundDarts>=c.darts){
        s.attempts++;s.successes+=Number(finish);s.score=s.successes;
        s.history.push({target,success:finish,usedSlots:s.roundDarts});
        closeRound();
        if(s.attempts===c.attempts)ends('complete');
        else {s.target=mode==='checkout-121'?nextLadder(target,finish,c):candidates[Math.floor(rng()*candidates.length)];s.rest=s.target;}
      }
    }
  }
  return s;
}
export function recordDart(session,hit){
  field(hit);
  if(evaluate(session).done)throw new RangeError('Session ended');
  const next={...session,events:[...session.events,{hit}]};evaluate(next);return next;
}
export function undoDart(session){evaluate(session);return {...session,events:session.events.slice(0,-1)};}
export function completeSession(session,endedAt){
  const result=evaluate(session);
  if(!result.done)throw new Error('Session is not complete');
  if(!Number.isFinite(Date.parse(endedAt))||Date.parse(endedAt)<Date.parse(session.startedAt))throw new RangeError('Invalid end time');
  return {...copy(session),endedAt,result};
}
export function trainingHistory(records,playerId,mode){
  return records.filter(r=>r.playerId===playerId&&r.mode===mode).map(r=>({...r,result:evaluate(r)}));
}
// Only compare identical rule configs; target/number of darts affects record comparability.
export function personalBest(records,session){
  const rs=trainingHistory(records,session.playerId,session.mode).filter(r=>r.result.done&&JSON.stringify(config(r.mode,r.config))===JSON.stringify(config(session.mode,session.config)));
  const isClock=session.mode.endsWith('-clock')||session.mode==='score-race';
  const eligible=rs.filter(r=>!isClock||r.result.reason===(session.mode==='score-race'?'goal':'complete'));
  return eligible.sort((a,b)=>isClock?a.result.darts-b.result.darts:b.result.score-a.result.score)[0]??null;
}
