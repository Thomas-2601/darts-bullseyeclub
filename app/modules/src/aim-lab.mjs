// Retrospective aim-offset experiment, not a causal model or automatic tactic.
// Train on earlier sessions, score fixed candidate on a withheld last session.
import {latestLabSessions} from './performance-lab.mjs';
import {fieldAtPoint} from './camera-analysis.mjs';
import {field} from './darts.mjs';
const cohort=['source','boardId','calibrationId','equipmentId'];
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
export function aimExperiment(history,{reference,target,asOf,days=90}={}){
 const end=Date.parse(asOf);
 if(!reference?.playerId||!cohort.every(k=>typeof reference[k]==='string'&&reference[k])||!Number.isFinite(end)||![7,30,90].includes(days)||field(target).field!==target||target==='MISS')throw Error('Ungültiger Zielpunktversuch');
 const sessions=latestLabSessions(history,reference.playerId).filter(s=>s.source!=='demo'&&cohort.every(k=>s[k]===reference[k])&&Date.parse(s.startedAt)>=end-days*864e5&&Date.parse(s.endedAt)<=end).sort((a,b)=>a.startedAt.localeCompare(b.startedAt)||a.sessionId.localeCompare(b.sessionId));
 const seen=new Set();let overlap=false,duplicate=false;
 for(let i=0;i<sessions.length;i++){if(i&&sessions[i].startedAt<sessions[i-1].endedAt)overlap=true;for(const d of sessions[i].darts){if(seen.has(d.id))duplicate=true;seen.add(d.id);}}
 const groups=sessions.map(s=>({id:s.sessionId,darts:s.darts.filter(d=>d.target===target)})).filter(s=>s.darts.length);
 const all=groups.flatMap(s=>s.darts),anchor=all[0]?.targetPosition;
 const base={target,days,sessions:groups.length,attempts:all.length};
 const block=reason=>({...base,eligible:false,reason});
 if(overlap||duplicate)return block('Überlappende Sitzungen oder doppelte Würfe');
 if(!anchor||all.some(d=>!d.targetPosition||!same(d.targetPosition,anchor)||!d.position||d.geometryMatches!==true))return block('Ein einheitlicher Zielpunkt und vollständige, gültige Messkoordinaten sind erforderlich');
 if(groups.length<3)return block('Mindestens drei getrennte Sitzungen erforderlich');
 const hold=groups.at(-1),train=groups.slice(0,-1).flatMap(s=>s.darts);
 if(train.length<60||hold.darts.length<30)return block('Mindestens 60 frühere Würfe und 30 Würfe in der letzten Sitzung erforderlich');
 const objective=target.startsWith('T')?'points':'hit';
 const metric=(darts,x,y)=>{const hits=darts.map(d=>field(Math.hypot(d.position.x+x,d.position.y+y)>170?'MISS':fieldAtPoint({x:d.position.x+x,y:d.position.y+y})));return {hitPct:100*mean(hits.map(h=>Number(h.field===target))),average3:3*mean(hits.map(h=>h.points))};};
 const val=m=>objective==='points'?m.average3:m.hitPct;
 const candidates=[];
 for(let x=-6;x<=6;x+=2)for(let y=-6;y<=6;y+=2)if(Math.hypot(x,y)<=6&&fieldAtPoint({x:anchor.x+x,y:anchor.y+y})===target)candidates.push({x,y,fit:metric(train,x,y)});
 candidates.sort((a,b)=>val(b.fit)-val(a.fit)||Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)||a.x-b.x||a.y-b.y);
 const chosen=candidates[0],baseline=metric(train,0,0),testBase=metric(hold.darts,0,0),testShift=metric(hold.darts,chosen.x,chosen.y);
 const delta=val(testShift)-val(testBase);
 return {...base,eligible:true,objective,anchor,trainingDarts:train.length,holdoutDarts:hold.darts.length,holdoutSession:hold.id,candidateCount:candidates.length,offset:{x:chosen.x,y:chosen.y},training:{baseline,shifted:chosen.fit},holdout:{baseline:testBase,shifted:testShift,delta},suggestRetest:Math.hypot(chosen.x,chosen.y)>0&&delta>0,note:'Rechnerisch verschobene historische Treffer, keine beobachteten neuen Würfe. Letzte Sitzung nur als Prüfstichprobe. Tatsächlicher Effekt muss in einem neuen Training gemessen werden.'};
}
