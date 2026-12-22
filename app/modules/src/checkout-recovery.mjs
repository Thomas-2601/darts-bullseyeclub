// Practice-only checkout scenarios. No match state, storage or engine imports.
import {field,canFinish,outAllowed} from './darts.mjs';
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const RULES=['straight','double','master'];
const CATEGORIES=['exact','wrongRing','clockwise','counterclockwise','other','miss'];
export function classifyAimError(target,hit){
 const a=field(target),h=field(hit);
 if(a.field==='MISS')throw Error('Fehlwurf ist kein Zielfeld');
 if(a.field===h.field)return 'exact';
 if(h.field==='MISS')return 'miss';
 if(a.segment===h.segment)return 'wrongRing';
 const i=ORDER.indexOf(a.segment);
 if(i>=0&&ORDER[(i+1)%20]===h.segment)return 'clockwise';
 if(i>=0&&ORDER[(i+19)%20]===h.segment)return 'counterclockwise';
 return 'other';
}
export function checkoutErrorReport(profile){
 if(!profile||!Array.isArray(profile.rows))throw Error('Profil fehlt');
 if(profile.blocked)return {rows:[],recommendation:null,blocked:true,reason:profile.reason??'Profil gesperrt'};
 const seen=new Set(),rows=profile.rows.map(r=>{
  if(!r||field(r.target).field!==r.target||r.target==='MISS'||seen.has(r.target)||!Number.isInteger(r.attempts)||r.attempts<1||!Number.isInteger(r.sessions)||r.sessions<1||r.sessions>r.attempts)throw Error('Ungültige Zielverteilung');
  seen.add(r.target);const counts=Object.fromEntries(CATEGORIES.map(k=>[k,0])),hits=Object.entries(r.hits??{});
  if(hits.some(([h,n])=>field(h).field!==h||!Number.isInteger(n)||n<1)||hits.reduce((s,[,n])=>s+n,0)!==r.attempts)throw Error('Ungültige Treffermengen');
  for(const [h,n] of hits)counts[classifyAimError(r.target,h)]+=n;
  const errors=r.attempts-counts.exact,eligible=r.attempts>=30&&r.sessions>=2;
  const sorted=CATEGORIES.filter(k=>k!=='exact').sort((a,b)=>counts[b]-counts[a]);
  const dominant=eligible&&errors>=5&&counts[sorted[0]]>counts[sorted[1]]?sorted[0]:null;
  return {target:r.target,attempts:r.attempts,sessions:r.sessions,counts,hitPct:100*counts.exact/r.attempts,errors,eligible,dominant,commonMisses:hits.filter(([h])=>h!==r.target).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([hit,count])=>({hit,count}))};
 });
 rows.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||a.hitPct-b.hitPct||b.attempts-a.attempts||a.target.localeCompare(b.target));
 const weak=rows.find(r=>r.eligible&&r.errors>0);
 return {rows,blocked:false,recommendation:weak?{mode:'segment',options:{target:weak.target,limit:30},evidence:weak}:null,
 note:'Kategorien beschreiben getroffene Segmente, nicht räumliche Abweichungen oder Wurfbewegung. Uhrzeigersinn bezieht sich auf die Board-Reihenfolge. Keine Koordinaten werden aus Feldwerten geschätzt.'};
}
function valid(rest,n,rule){if(!Number.isInteger(rest)||rest<1||rest>180||![1,2,3].includes(n)||!RULES.includes(rule))throw Error('Rest 1–180, 1–3 Darts und gültige Out-Regel erforderlich');}
export function recoveryBranch(rest,darts,rule,hit){
 valid(rest,darts,rule);
 const h=field(hit),left=rest-h.points,remainingDarts=darts-1;
 if(left<0||left===0&&!outAllowed(h.field,rule)||left===1&&rule!=='straight')return {status:'bust',remaining:rest,remainingDarts:0};
 if(left===0)return {status:'finish',remaining:0,remainingDarts:0};
 return {status:remainingDarts&&canFinish(left,remainingDarts,rule)?'possible':'no-finish',remaining:left,remainingDarts};
}
export function createRecoveryVisit(rest,darts=3,rule='double'){
 valid(rest,darts,rule);
 return {version:1,start:rest,startDarts:darts,rule,events:[]};
}
// Replay from entered hits; a bust rolls back the ENTIRE simulated visit.
export function recoveryVisitState(visit){
 valid(visit.start,visit.startDarts,visit.rule);
 if(visit.version!==1||!Array.isArray(visit.events)||visit.events.length>visit.startDarts)throw Error('Ungültige Übungsaufnahme');
 let rest=visit.start,n=visit.startDarts,status='open';const history=[];
 for(const raw of visit.events){
  if(status!=='open')throw Error('Aufnahme bereits beendet');
  const hit=field(raw).field,b=recoveryBranch(rest,n,visit.rule,hit);
  history.push({before:rest,hit,after:b.status==='bust'?visit.start:b.remaining,status:b.status});
  rest=b.status==='bust'?visit.start:b.remaining;n=b.remainingDarts;
  if(b.status==='bust'||b.status==='finish')status=b.status;else if(n===0)status='end';
 }
 return {rest,dartsLeft:n,status,history,finishPossible:status==='open'&&canFinish(rest,n,visit.rule)};
}
export function recoveryThrow(visit,hit){const s=recoveryVisitState(visit);if(s.status!=='open')throw Error('Aufnahme bereits beendet');const next={...visit,events:[...visit.events,field(hit).field]};recoveryVisitState(next);return next;}
export function recoveryUndo(visit){recoveryVisitState(visit);return {...visit,events:visit.events.slice(0,-1)};}
// Canonical scenarios are transparent hypothetical situations, never recorded as real throws.
const CASES=Object.freeze([
 [80,3,'T20','S20'],[82,3,'DB','SB'],[62,3,'T10','S10'],[70,3,'T18','S18'],
 [100,3,'T20','S5'],[121,3,'T20','S20'],[170,3,'T20','S20'],[40,3,'D20','S20'],
 [32,2,'D16','S16'],[24,2,'D12','T12'],[50,2,'DB','SB'],[2,1,'D1','S1'],
 [16,3,'D8','MISS'],[96,3,'T20','T1'],[110,3,'T20','S1'],[68,3,'T20','S20'],
 [92,3,'T20','S20'],[81,3,'T19','S19'],[40,2,'D20','D20'],[60,2,'S20','T20'],
 [80,3,'T16','S16'],[72,3,'T16','S16'],[86,3,'T18','S4'],[58,3,'S18','S4']
].map(Object.freeze));
export function recoveryQuestions(profile,seed=0,count=10){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isInteger(count)||count<1||count>CASES.length)throw Error('Ungültiger Übungsumfang');
 const report=checkoutErrorReport(profile),known=new Map(report.rows.filter(r=>r.eligible).map(r=>[r.target,r]));
 // Deterministic shuffle of catalogue; at most half personal scenarios to maintain breadth.
 let x=seed>>>0;const rand=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const all=CASES.map(([rest,darts,aim,hit],i)=>({id:'recovery-'+i,rest,darts,rule:'double',aim,hit}));
 for(let i=all.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
 const personal=all.filter(q=>(known.get(q.aim)?.commonMisses.find(h=>h.hit===q.hit)?.count??0)>0).sort((a,b)=>(known.get(b.aim).commonMisses.find(h=>h.hit===b.hit).count)-(known.get(a.aim).commonMisses.find(h=>h.hit===a.hit).count));
 const picked=personal.slice(0,Math.floor(count/2));
 return [...picked,...all.filter(q=>!picked.includes(q)).slice(0,count-picked.length)].map(q=>({...q,personal:picked.includes(q),branch:recoveryBranch(q.rest,q.darts,q.rule,q.hit)}));
}
export function checkRecoveryAnswer(q,answer){
 const b=recoveryBranch(q.rest,q.darts,q.rule,q.hit);
 if(typeof answer!=='string')throw Error('Antwort fehlt');
 const a=answer.trim().toUpperCase();
 if(b.status!=='possible')return {correct:a===({'bust':'BUST','finish':'FINISH','no-finish':'KEIN FINISH'})[b.status],branch:b};
 let path;try{path=a.split(/[ ,;→]+/).filter(Boolean).map(s=>field(s));}catch{return {correct:false,branch:b};}
 const correct=path.length>0&&path.length<=b.remainingDarts&&path.every(d=>d.points>0)&&path.reduce((n,d)=>n+d.points,0)===b.remaining&&outAllowed(path.at(-1).field,q.rule);
 return {correct,branch:b};
}
