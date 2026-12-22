import * as E from '../engine/src/engine/index.js';
import * as M from '../modules/src/index.mjs';
import {writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const date='2026-12-20T12:00:00Z',seeds=[12345,987654],legsPerLevel=100;
const lines=['seed,level,legs,finished,unfinished,known_darts,average3,legacy_average3,first9,checkout_pct,target_coverage,elapsed_ms'];
for(const seed of seeds)for(const level of E.LEVELS){
 const started=performance.now(),legs=[];let unfinished=0;
 for(let i=0;i<legsPerLevel;i++){
  const m=E.createMatch({mode:501,players:[{bot:level.id},{bot:level.id}],seed:seed+level.id*100000+i,starter:{policy:'alternate',first:i%2},keepHistory:false});
  if(!E.playBotMatch(m,3000)){unfinished++;continue;}
  const a=M.adaptEngineMatch(E.toRecord(m),{matchId:`${seed}-${level.id}-${i}`,date,playerIds:['benchmark:p0','benchmark:p1']});
  // Explicit synthetic benchmark only: project bot p0 as a subject to exercise analytics for a human identity.
  // Never imported into app or user stats. All hits/credits are actual simulator output.
  legs.push(...a.legs.map(l=>({...l,players:l.players.map((p,j)=>j===0?{...p,isBot:false}:p)})));
 }
 const p=M.performanceCenter(legs,{playerId:'benchmark:p0',asOf:date}),m=p.metrics,old=M.summarizeLegs(legs,{playerId:'benchmark:p0'})[0];
 for(const [a,b] of [['average3','average3'],['first9','first9Average'],['checkoutPct','checkoutDartPct'],['doublePct','doubleTargetPct']])if(m[a].value!==old?.[b])throw new Error('Divergent metric '+a);
 for(const x of Object.values(m))if(x.value!=null&&!Number.isFinite(x.value))throw new Error('Nonfinite metric');
 lines.push([seed,level.id,legsPerLevel,legs.length,unfinished,m.knownDarts.value,m.average3.value,old.average3,m.first9.value,m.checkoutPct.value,m.targetCoverage.value,(performance.now()-started).toFixed(2)].join(','));
 console.log('Analytics benchmark',seed,level.id,legs.length,unfinished);
}
writeFileSync(new URL('../out/mega-analytics-benchmark.csv',import.meta.url),lines.join('\n')+'\n');
const stats=['mode,runs,completed,darts,mean_darts,min_darts,max_darts,elapsed_ms'];
for(const mode of Object.keys(M.MODES)){
 const started=performance.now(),counts=[];
 for(let i=0;i<25;i++){
  let s=M.createSession(mode,{id:'synthetic-'+mode+'-'+i,playerId:'benchmark',seed:i+1,startedAt:date});
  let state=(i+1)*12345, rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  for(let n=0;n<1001;n++){
   const r=M.evaluate(s);if(r.done){counts.push(r.darts);break;}
   if(n===1000)throw new Error(mode+' did not end');
   let hit='MISS';
   if(rnd()<.55){
    if(r.rest!=null){const slots=r.visitDartsLeft??Math.min(3-r.roundDarts%3,s.config.darts-r.roundDarts);const route=E.bestRoute(r.rest,'double',slots);hit=route?.length?E.label(route[0]):'S1';}
    else if(typeof r.target==='string'&&M.FIELDS.includes(r.target))hit=r.target;
    else if(typeof r.target==='number')hit='T'+r.target;
    else hit='T20';
   }else if(rnd()<.5)hit='S'+(1+Math.floor(rnd()*20));
   s=M.recordDart(s,hit);
  }
  const r=M.evaluate(s);if(!r.done||r.darts!==s.events.length||Object.values(r.hitCounts).reduce((a,b)=>a+b,0)!==r.darts)throw Error('Replay mismatch');
 }
 stats.push([mode,25,counts.length,counts.reduce((a,b)=>a+b,0),counts.reduce((a,b)=>a+b,0)/counts.length,Math.min(...counts),Math.max(...counts),(performance.now()-started).toFixed(2)].join(','));
 console.log('Training benchmark',mode,counts.length);
}
writeFileSync(new URL('../out/mega-training-benchmark.csv',import.meta.url),stats.join('\n')+'\n');
