import {evaluate} from './training.mjs';
import {field} from './darts.mjs';
// Rule-based recommendations; never combine checkout attempts with individual dart targets.
export function summarizeTraining(records,{playerId,mode,from,to}={}){
  const groups=new Map(),seen=new Set();
  for(const rec of records){
    if(playerId!=null&&rec.playerId!==playerId||mode!=null&&rec.mode!==mode)continue;
    if(!Number.isFinite(Date.parse(rec.endedAt)))throw new RangeError('Completed record needs end time');
    if(from!=null&&Date.parse(rec.endedAt)<Date.parse(from)||to!=null&&Date.parse(rec.endedAt)>=Date.parse(to))continue;
    if(seen.has(rec.id))throw new Error('Duplicate training ID');seen.add(rec.id);
    const r=evaluate(rec);if(!r.done)continue;
    const key=JSON.stringify([rec.playerId,rec.mode,rec.config]);
    if(!groups.has(key))groups.set(key,{playerId:rec.playerId,mode:rec.mode,config:rec.config,sessions:0,darts:0,scoreSum:0,targetHits:0,targetAttempts:0,checkoutAttempts:0,checkoutSuccesses:0,targets:{},history:[]});
    const g=groups.get(key);
    g.sessions++;g.darts+=r.darts;g.scoreSum+=r.score;g.checkoutAttempts+=r.attempts;g.checkoutSuccesses+=r.successes;
    for(const [k,v] of Object.entries(r.targets)){const t=g.targets[k]??={attempts:0,hits:0};t.attempts+=v.attempts;t.hits+=v.hits;g.targetAttempts+=v.attempts;g.targetHits+=v.hits;}
    g.history.push({id:rec.id,date:rec.endedAt,score:r.score,darts:r.darts,reason:r.reason});
  }
  return [...groups.values()].map(g=>({...g,averageScore:g.scoreSum/g.sessions,targetHitPct:g.targetAttempts?100*g.targetHits/g.targetAttempts:null,checkoutPct:g.checkoutAttempts?100*g.checkoutSuccesses/g.checkoutAttempts:null,history:g.history.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))}));
}
export function recommendTraining(records,{playerId,minAttempts=10}={}){
  if(typeof playerId!=='string'||!Number.isInteger(minAttempts)||minAttempts<1)throw new TypeError('playerId and positive minAttempts required');
  const groups=summarizeTraining(records,{playerId}),targets=new Map();
  for(const g of groups)for(const [k,v] of Object.entries(g.targets)){
    // Only explicit exact fields are comparable here; segment targets have other semantics.
    if(!/^(D|T)([1-9]|1\d|20)$|^DB$/.test(k))continue;
    field(k);const t=targets.get(k)??{target:k,attempts:0,hits:0};t.attempts+=v.attempts;t.hits+=v.hits;targets.set(k,t);
  }
  const eligible=[...targets.values()].filter(t=>t.attempts>=minAttempts).map(t=>({...t,rate:t.hits/t.attempts})).sort((a,b)=>a.rate-b.rate||b.attempts-a.attempts||a.target.localeCompare(b.target));
  if(!eligible.length)return {kind:'baseline',reason:'Nicht genügend Einzeldart-Versuche pro Zielfeld.',exercises:[{mode:'segment',options:{target:'D20',limit:20}},{mode:'segment',options:{target:'T20',limit:20}}]};
  return {kind:'targeted',evidence:eligible.slice(0,3),exercises:eligible.slice(0,3).map(t=>({mode:'segment',options:{target:t.target,limit:30}}))};
}
