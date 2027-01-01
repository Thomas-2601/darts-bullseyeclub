// Independent observational checkout model, not an engine or a calibrated player simulation.
import {FIELDS,field,canFinish,outAllowed} from './darts.mjs';
import {completedTraining} from './player-history.mjs';
import {latestLabSessions} from './performance-lab.mjs';
const COHORT=['source','boardId','calibrationId','equipmentId'];
const AIM_FIELDS=FIELDS.filter(f=>f!=='MISS');
const VALUES=Object.fromEntries(FIELDS.map(f=>[f,field(f).points]));
const MIN_ATTEMPTS=60,MIN_SESSIONS=2;
function limit({asOf,days=90,playerId}){
 const end=Date.parse(asOf);if(!playerId||!Number.isFinite(end)||![30,90].includes(days))throw Error('Ungültiger Profilfilter');
 return {end,start:end-days*864e5,days};
}
function distribution(observations,info){
 const counts=new Map();
 for(const o of observations){
  const aim=field(o.target).field,hit=field(o.hit).field;
  if(aim==='MISS')throw Error('Fehlwurf ist kein Ziel');
  let a=counts.get(aim);if(!a){a={target:aim,attempts:0,sessions:new Set(),hits:{}};counts.set(aim,a);}
  a.attempts++;a.sessions.add(o.session);a.hits[hit]=(a.hits[hit]??0)+1;
 }
 const rows=[...counts.values()].map(a=>({...a,sessions:a.sessions.size,eligible:a.attempts>=MIN_ATTEMPTS&&a.sessions.size>=MIN_SESSIONS})).sort((a,b)=>a.target.localeCompare(b.target));
 return {...info,attempts:observations.length,rows,eligible:rows.filter(r=>r.eligible).length};
}
export function checkoutTrainingProfile(records,options){
 const {end,start,days}=limit(options),rows=completedTraining(records,options).filter(x=>x.session.mode==='segment'&&typeof x.session.config.target==='string'&&Date.parse(x.session.startedAt)>=start&&Date.parse(x.session.endedAt)<=end);
 const obs=rows.flatMap(({session:s})=>s.events.map(e=>({target:s.config.target,hit:e.hit,session:s.id})));
 return distribution(obs,{source:'training',days,sessions:rows.length,excluded:0,unknown:0,cohort:null,blocked:false});
}
export function checkoutCameraProfile(history,options){
 const {end,start,days}=limit(options),latest=latestLabSessions(history,options.playerId).filter(s=>s.source!=='demo'&&Date.parse(s.startedAt)>=start&&Date.parse(s.endedAt)<=end);
 const ref=options.reference??latest[0];
 if(!ref)return distribution([],{source:'camera',days,sessions:0,excluded:0,unknown:0,cohort:null,blocked:false});
 if(ref.playerId!==options.playerId||ref.source==='demo'||!COHORT.every(k=>typeof ref[k]==='string'&&ref[k]))throw Error('Ungültiges Kamera-Setup');
 const selected=latest.filter(s=>COHORT.every(k=>s[k]===ref[k])).sort((a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId));
 const seen=new Set(),obs=[];let excluded=0,unknown=0;
 const overlap=selected.some((s,i)=>i>0&&s.startedAt<selected[i-1].endedAt);
 for(const s of selected)for(const d of s.darts){
  if(seen.has(d.id)||overlap)return {source:'camera',days,blocked:true,reason:'Überlappende Sitzungen oder doppelte Wurf-IDs',rows:[],eligible:0,attempts:0,sessions:selected.length};
  seen.add(d.id);
  if(!d.target){unknown++;continue;}
  if(d.geometryMatches===false){excluded++;continue;}
  obs.push({target:d.target,hit:d.hit,session:s.sessionId});
 }
 return distribution(obs,{source:'camera',days,sessions:selected.length,excluded,unknown,cohort:Object.fromEntries(COHORT.map(k=>[k,ref[k]])),blocked:false});
}
// Empirical plug-in model: independent draws from each measured aim's field
// distribution. Unknown downstream aim distributions are unresolved mass, not
// synthetic misses or a confidence interval. Policy maximizes modeled success
// mass, then minimizes unresolved mass; no claim of causal or real odds.
export function personalCheckout(rest,dartsLeft,rule,profile){
 if(!Number.isInteger(rest)||rest<1||rest>180||!Number.isInteger(dartsLeft)||dartsLeft<1||dartsLeft>3||!['double','straight','master'].includes(rule))throw Error('Ungültiger Checkout-Aufruf');
 if(!profile||!Array.isArray(profile.rows))throw Error('Profil fehlt');
 const byAim=new Map();
 for(const a of profile.rows){
  if(!a||field(a.target).field!==a.target||a.target==='MISS'||byAim.has(a.target)||!Number.isInteger(a.attempts)||a.attempts<1||!Number.isInteger(a.sessions)||a.sessions<1||a.sessions>a.attempts)throw Error('Ungültige Zielverteilung');
  const hits=Object.entries(a.hits??{});
  if(hits.some(([h,n])=>field(h).field!==h||!Number.isInteger(n)||n<1)||hits.reduce((s,[,n])=>s+n,0)!==a.attempts)throw Error('Trefferverteilung unvollständig');
  byAim.set(a.target,{...a,eligible:a.attempts>=MIN_ATTEMPTS&&a.sessions>=MIN_SESSIONS});
 }
 const memo=new Map();
 const legal=(r,n,a)=>{const left=r-VALUES[a];return left===0?outAllowed(a,rule):left>0&&(rule==='straight'||left!==1)&&n>1&&canFinish(left,n-1,rule);};
 function after(r,n,hit){
  const left=r-VALUES[hit];
  if(left<0||left===0&&!outAllowed(hit,rule)||left===1&&rule!=='straight')return {remaining:r,status:'bust',success:0,unresolved:0,nextAim:null};
  if(left===0)return {remaining:0,status:'finish',success:1,unresolved:0,nextAim:null};
  if(n<=1||!canFinish(left,n-1,rule))return {remaining:left,status:'no-finish',success:0,unresolved:0,nextAim:null};
  const b=solve(left,n-1).best;
  return {remaining:left,status:'possible',success:b?.success??0,unresolved:b?.unresolved??1,nextAim:b?.aim??null};
 }
 function solve(r,n){
  const key=r+':'+n;if(memo.has(key))return memo.get(key);
  const aims=AIM_FIELDS.filter(a=>legal(r,n,a)),measured=[],missing=[];
  for(const aim of aims){
   const a=byAim.get(aim);
   if(!a?.eligible||profile.blocked){missing.push({aim,attempts:a?.attempts??0,sessions:a?.sessions??0});continue;}
   const branches=Object.entries(a.hits).map(([hit,count])=>({hit,count,share:count/a.attempts,...after(r,n,hit)})).sort((x,y)=>y.count-x.count||x.hit.localeCompare(y.hit));
   const success=branches.reduce((sum,b)=>sum+b.share*b.success,0),unresolved=branches.reduce((sum,b)=>sum+b.share*b.unresolved,0);
   measured.push({aim,attempts:a.attempts,sessions:a.sessions,success,unresolved,branches});
  }
  measured.sort((a,b)=>b.success-a.success||a.unresolved-b.unresolved||b.attempts-a.attempts||a.aim.localeCompare(b.aim));
  const result={measured,missing,best:measured[0]??null};memo.set(key,result);return result;
 }
 const r=solve(rest,dartsLeft);
 // No recommendation for all-zero success and no measured continuation; still show observations.
 const best=r.best&&r.best.success>0&&r.best.unresolved<=0.2+1e-12?r.best:null;
 const alternative=r.measured[1]??null;
 return {rest,dartsLeft,rule,possible:canFinish(rest,dartsLeft,rule),best,measured:r.measured,missing:r.missing,alternative,
  note:'Modell aus beobachteten Zielwürfen mit unabhängigen Würfen; offene Modellanteile sind keine statistischen Konfidenzgrenzen. Keine echte Match-Finishwahrscheinlichkeit oder garantierte beste Route.'};
}
