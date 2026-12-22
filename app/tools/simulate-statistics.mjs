import {createMatch,playBotMatch,LEVELS,LEVEL_TARGETS} from '../engine/src/engine/index.js';
import {adaptEngineMatch,summarizeLegs} from '../modules/src/index.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
const legs=Number(process.argv[2]??1000),seeds=process.argv[3]?[Number(process.argv[3])]:[12345,987654];
if(!Number.isInteger(legs)||legs<1||legs>10000||seeds.some(s=>!Number.isInteger(s)))throw new RangeError('legs: 1–10000, seed integer');
mkdirSync(new URL('../out/',import.meta.url),{recursive:true});
const keys=['points','knownDarts','first9Points','first9Legs','checkoutHits','checkoutAttempts','doubleTargetHits','knownDoubleTargets','busts','visits','n180','n140','n100','finishableVisits','finishableVisitWins'];
const acc=()=>Object.fromEntries(keys.map(k=>[k,0]));
const pct=(a,b)=>b?(a/b*100).toFixed(2):'';
for(const seed of seeds){
  const csv=['level,name,legs,finished,unfinished,avg3_both,avg3_p0,avg3_p1,first9_avg3,checkout_target_pct,double_target_pct,finishable_visit_pct,bust_pct,n180,n140plus,n100plus,winner_mean_darts,in_target_both,in_target_p0,in_target_p1'];
  for(const L of LEVELS){
    const a=acc(),p0=acc(),p1=acc();
    let finished=0,unfinished=0,winDarts=0;
    for(let i=0;i<legs;i++){
      const m=createMatch({mode:501,players:[{bot:L.id},{bot:L.id}],starter:{policy:'alternate',first:i%2},seed:seed+L.id*100000+i,keepHistory:false});
      if(!playBotMatch(m,3000)){unfinished++;continue;}
      finished++;
      const x=adaptEngineMatch(m,{matchId:`${seed}-${L.id}-${i}`,date:'2026-12-20T00:00:00Z',playerIds:['bot0','bot1']});
      for(const r of summarizeLegs(x.legs)){const p=r.playerId==='bot0'?p0:p1;for(const k of keys){p[k]+=r[k];a[k]+=r[k];}if(r.wins)winDarts+=r.knownDarts;}
    }
    const avg=x=>3*x.points/x.knownDarts,[lo,hi]=LEVEL_TARGETS[L.id-1],inTarget=x=>avg(x)>=lo&&avg(x)<=hi?'ja':'nein';
    csv.push([L.id,L.name,legs,finished,unfinished,avg(a).toFixed(2),avg(p0).toFixed(2),avg(p1).toFixed(2),(a.first9Points/(3*a.first9Legs)).toFixed(2),pct(a.checkoutHits,a.checkoutAttempts),pct(a.doubleTargetHits,a.knownDoubleTargets),pct(a.finishableVisitWins,a.finishableVisits),pct(a.busts,a.visits),a.n180,a.n140,a.n100,(winDarts/finished).toFixed(2),inTarget(a),inTarget(p0),inTarget(p1)].join(','));
    console.log(seed,L.id,avg(a).toFixed(2),finished,unfinished);
  }
  writeFileSync(new URL(`../out/corrected-0.2.1-seed${seed}.csv`,import.meta.url),csv.join('\n')+'\n');
}
