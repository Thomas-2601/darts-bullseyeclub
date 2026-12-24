import {FIELDS,field} from './darts.mjs';
import {completedTraining,calendarDay,shiftDay} from './player-history.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const targets=FIELDS.filter(f=>f!=='MISS');
const exact=s=>s.mode==='segment'?s.config.target:s.mode==='d16-marathon'?'D16':s.mode==='d20-marathon'?'D20':s.mode==='bull-practice'?s.config.target:null;
const init=target=>({target,sessions:0,attempts:0,hits:0,wrongRing:0,neighbor:0,other:0,miss:0,hitMap:{}});
const pct=(n,d)=>d?100*n/d:null;
export function targetPractice(records,{playerId,asOf,timeZone='Europe/Berlin',days=30,group='double'}={}){
 if(![7,30,90].includes(days)||!['single','double','triple','all'].includes(group))throw Error('Ungültiger Zielfeldfilter');
 const to=calendarDay(asOf,timeZone),from=shiftDay(to,1-days);
 const rows=completedTraining(records,{playerId,asOf,timeZone}).filter(x=>x.day>=from);
 const wanted=targets.filter(t=>group==='all'||field(t).multiplier===({single:1,double:2,triple:3})[group]);
 const table=new Map(wanted.map(t=>[t,init(t)]));
 for(const {session:s,result:r} of rows){
  const target=exact(s),a=table.get(target);if(!a)continue;const t=field(target),i=order.indexOf(t.segment);
  const neighbors=i<0?[]:[order[(i+19)%20],order[(i+1)%20]];
  a.sessions++;for(const event of s.events){
   const h=field(event.hit);a.attempts++;a.hitMap[h.field]=(a.hitMap[h.field]??0)+1;
   if(h.field===target)a.hits++;else if(h.field==='MISS')a.miss++;else if(h.segment===t.segment)a.wrongRing++;else if(neighbors.includes(h.segment))a.neighbor++;else a.other++;
  }
  // Existing evaluator must agree on canonical exact target semantics.
  if(r.targets[target]?.hits!==s.events.filter(e=>field(e.hit).field===target).length||r.targets[target]?.attempts!==s.events.length)throw Error('Zielfeldprotokoll widerspricht Wurfdaten');
 }
 const fields=[...table.values()].map(x=>{
  const errors=Object.entries({wrongRing:x.wrongRing,neighbor:x.neighbor,other:x.other,miss:x.miss}).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const dominant=x.attempts>=20&&x.attempts-x.hits>=5&&errors[0][1]>errors[1][1]?errors[0][0]:null;
  return {...x,hitPct:pct(x.hits,x.attempts),interval:wilsonInterval(x.hits,x.attempts),dominant,priority:(x.hits+2)/(x.attempts+4),eligible:x.attempts>=20};
 });
 const tested=fields.filter(x=>x.attempts>0).length,eligible=fields.filter(x=>x.eligible).length;
 const weak=fields.filter(x=>x.eligible&&x.hits<x.attempts).sort((a,b)=>a.priority-b.priority||b.attempts-a.attempts||a.target.localeCompare(b.target))[0];
 const untested=fields.find(x=>x.attempts<20);
 const chosen=weak??untested??null;
 return {from,to,group,days,tested,eligible,fields,plan:chosen?{target:chosen.target,reason:weak?'repeat':'baseline',mode:'segment',options:{target:chosen.target,limit:30},evidence:chosen}:null,
 notice:'Nur abgeschlossene Übungen mit festem, explizitem Zielfeld (Segmenttraining, D16/D20-Marathon, Bull). Zahlenziele ohne Ring und freie Scoringwürfe ausgeschlossen. Falscher Ring, Nachbarsegment, sonstiges Feld und Fehlwurf sind disjunkte Kategorien. Keine Aussage über Wurfbewegung oder exakte Koordinaten.'};
}
