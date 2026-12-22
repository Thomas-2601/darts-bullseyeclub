import {field} from './darts.mjs';
import {latestLabSessions,labTargetReport} from './performance-lab.mjs';
import {wilsonInterval} from './spatial-pro.mjs';
const DAY=86400000;
const id=x=>{if(typeof x!=='string'||!x.trim()||x.length>100||/[\u0000-\u001f]/.test(x))throw Error('Ungültige ID');return x;};
const t=x=>{if(typeof x!=='string'||!Number.isFinite(Date.parse(x)))throw Error('Ungültiger Zeitpunkt');return Date.parse(x);};
const iso=x=>new Date(x).toISOString();
const key=s=>JSON.stringify([s.source,s.boardId,s.sessionId]);
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const group=s=>JSON.stringify([s.source,s.boardId,s.calibrationId]);
const order=x=>x.first==='A'?[x.setupA,x.setupB,x.setupB,x.setupA]:[x.setupB,x.setupA,x.setupA,x.setupB];
export function createEquipmentTrial({id:trialId,playerId,setupA,setupB,target='T20',dartsPerBlock=30,first='A',startedAt}={},setups=[]){
 [trialId,playerId,setupA,setupB].forEach(id);
 if(setupA===setupB||!setups.some(s=>s.id===setupA&&s.playerId===playerId&&!s.archivedAt&&t(s.createdAt)<=t(startedAt))||!setups.some(s=>s.id===setupB&&s.playerId===playerId&&!s.archivedAt&&t(s.createdAt)<=t(startedAt)))throw Error('Zwei unterschiedliche aktive Setups erforderlich');
 const f=field(target).field;if(f==='MISS'||![30,60].includes(dartsPerBlock)||!['A','B'].includes(first))throw Error('Ungültiger Testplan');
 return {schemaVersion:1,id:trialId,playerId,setupA,setupB,target:f,dartsPerBlock,first,startedAt:iso(t(startedAt)),endsAt:iso(t(startedAt)+14*DAY),links:[]};
}
function validate(x){
 if(x?.schemaVersion!==1||x.setupA===x.setupB||!['A','B'].includes(x.first)||![30,60].includes(x.dartsPerBlock)||field(x.target).field!==x.target||x.target==='MISS'||t(x.endsAt)!==t(x.startedAt)+14*DAY||!Array.isArray(x.links)||x.links.length>4)throw Error('Ungültiger Testplan');
 [x.id,x.playerId,x.setupA,x.setupB].forEach(id);
 const seen=new Set();for(const l of x.links){if(!l||typeof l.key!=='string'||!Number.isInteger(l.revision)||l.revision<1||seen.has(l.key))throw Error('Ungültige Sitzungszuordnung');seen.add(l.key);}
}
export function addEquipmentTrial(trials,trial){
 validate(trial);
 if(!Array.isArray(trials)||trials.length>=50||trials.some(x=>x.id===trial.id||x.playerId===trial.playerId&&t(x.startedAt)<t(trial.endsAt)&&t(trial.startedAt)<t(x.endsAt)))throw Error('Testlimit oder überschneidender Testplan');
 if(trial.links.length)throw Error('Neuer Test muss leer sein');
 return [...trials,trial];
}
function checkSession(x,s,index,previous,asOf){
 if(!s||s.playerId!==x.playerId||!['measurement','autodarts'].includes(s.source)||s.equipmentId!==order(x)[index]||t(s.startedAt)<t(x.startedAt)||t(s.endedAt)>Math.min(t(x.endsAt),t(asOf))||s.darts.length!==x.dartsPerBlock||s.darts.some(d=>d.target!==x.target))return false;
 if(previous&&(group(s)!==group(previous)||t(s.startedAt)<t(previous.endedAt)))return false;
 return true;
}
export function equipmentTrialReport(x,history,{playerId,asOf}={}){
 validate(x);if(playerId!==x.playerId||t(asOf)<t(x.startedAt))throw Error('Ungültiger Testbezug');
 const latest=new Map(latestLabSessions(history,playerId).filter(s=>t(s.endedAt)<=t(asOf)).map(s=>[key(s),s]));
 // Resolve historical views only from revisions published by cutoff.
 if(history.some(s=>s.playerId===playerId&&t(s.endedAt)>t(asOf))){
  latest.clear();for(const s of latestLabSessions(history.filter(s=>t(s.endedAt)<=t(asOf)),playerId))latest.set(key(s),s);
 }
 const blocks=[],sessions=[];let invalid=false;
 for(let i=0;i<4;i++){
  const l=x.links[i],s=l?latest.get(l.key):null;
  const ok=!!l&&!invalid&&s?.revision>=l.revision&&checkSession(x,s,i,sessions.at(-1),asOf);
  if(l&&!ok)invalid=true;
  const r=ok?labTargetReport(s,x.target):null;
  if(ok)sessions.push(s);
  blocks.push({index:i+1,setupId:order(x)[i],linked:!!l,valid:ok,key:l?.key??null,revision:s?.revision??null,revised:!!s&&!!l&&s.revision!==l.revision,attempts:r?.knownTargets??0,hits:r?.targets[x.target]?.hits??0,hitPct:r?.targetHitPct??null,geometryConflicts:r?.geometryConflicts??0});
 }
 const complete=x.links.length===4&&!invalid;
 const aRows=sessions.filter(s=>s.equipmentId===x.setupA),bRows=sessions.filter(s=>s.equipmentId===x.setupB);
 const spatial=s=>s.darts.filter(d=>d.position&&d.geometryMatches===true&&d.targetPosition);
 const positions=sessions.flatMap(spatial),aims=new Set(positions.map(d=>JSON.stringify(d.targetPosition)));
 // Spatial result requires 100% measured valid positions with the same explicit aim point.
 const spatialComparable=complete&&positions.length===4*x.dartsPerBlock&&aims.size===1;
 const summarize=rows=>{
  const darts=rows.flatMap(s=>s.darts),hits=darts.filter(d=>d.hit===x.target).length,rs=rows.map(s=>labTargetReport(s,x.target)),groups=rs.flatMap(r=>r.grouping.groups);
  return {blocks:rows.length,attempts:darts.length,hits,hitPct:darts.length?100*hits/darts.length:null,interval:wilsonInterval(hits,darts.length),geometryConflicts:rs.reduce((n,r)=>n+r.geometryConflicts,0),positions:rows.flatMap(spatial).length,meanErrorMm:spatialComparable?mean(darts.map(d=>Math.hypot(d.position.x-d.targetPosition.x,d.position.y-d.targetPosition.y))):null,groupingMm:spatialComparable&&groups.length?mean(groups.map(g=>g.diameterMm)):null,groups:groups.length};
 };
 const a=summarize(aRows),b=summarize(bRows),signal=complete&&a.geometryConflicts===0&&b.geometryConflicts===0;
 // Only a descriptive signal, not causal evidence or a statistical significance test.
 const indication=!signal?'not-comparable':a.interval.low>b.interval.high?'A':b.interval.low>a.interval.high?'B':'unclear';
 return {trial:x,complete,invalid,expired:t(asOf)>=t(x.endsAt),blocks,a,b,spatialComparable,hitDelta:signal?b.hitPct-a.hitPct:null,errorDeltaMm:spatialComparable?b.meanErrorMm-a.meanErrorMm:null,indication,nextIndex:x.links.length<4&&!invalid?x.links.length:null,notice:'Vier gleich große Sitzungen in ABBA/BAAB-Reihenfolge. Trefferquote deskriptiv; Wilson-Intervalle setzen unabhängige Würfe voraus. Keine Aussage über kausale Materialwirkung.'};
}
export function trialCandidates(x,trials,history,opts){
 const r=equipmentTrialReport(x,history,opts);
 if(r.nextIndex===null)return [];
 const used=new Set(trials.flatMap(t=>t.links.map(l=>l.key)));
 const latest=latestLabSessions(history.filter(s=>t(s.endedAt)<=t(opts.asOf)),opts.playerId);
 const prev=x.links.length?latest.find(s=>key(s)===x.links.at(-1).key):null;
 return latest.filter(s=>!used.has(key(s))&&checkSession(x,s,r.nextIndex,prev,opts.asOf)).map(s=>({key:key(s),sessionId:s.sessionId,revision:s.revision,startedAt:s.startedAt,endedAt:s.endedAt,source:s.source,boardId:s.boardId,calibrationId:s.calibrationId})).sort((a,b)=>a.startedAt.localeCompare(b.startedAt)||a.key.localeCompare(b.key));
}
export function linkEquipmentTrial(trials,trialId,sessionKey,history,opts){
 const x=trials.find(x=>x.id===trialId&&x.playerId===opts.playerId);
 if(!x)throw Error('Testplan fehlt');
 const s=trialCandidates(x,trials,history,opts).find(s=>s.key===sessionKey);
 if(!s)throw Error('Sitzung passt nicht zum nächsten Testblock');
 return trials.map(t=>t===x?{...t,links:[...t.links,{key:s.key,revision:s.revision}]}:t);
}
export function removeLastTrialLink(trials,trialId,opts){
 const x=trials.find(t=>t.id===trialId&&t.playerId===opts.playerId);if(!x||!x.links.length)throw Error('Keine Zuordnung');
 return trials.map(t=>t===x?{...t,links:t.links.slice(0,-1)}:t);
}
// Restore the original immutable plan and verify the revision originally linked.
// Later corrections may invalidate a trial; they must not erase the original evidence.
export function restoreEquipmentTrial(trials,x,setups,history){
 validate(x);
 const at=t(x.startedAt),historical=setups.filter(s=>t(s.createdAt)<=at&&(!s.archivedAt||t(s.archivedAt)>=at)).map(s=>({...s,archivedAt:null}));
 const base=createEquipmentTrial(x,historical);
 const stable=v=>JSON.stringify(v,(_k,o)=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]])):o);
 if(stable({...x,links:[]})!==stable(base))throw Error('Nicht kanonischer Testplan');
 const old=trials.find(a=>a.id===x.id);
 if(old&&stable(old)!==stable(x))throw Error('ID-Konflikt: Materialvergleich');
 const used=new Set(trials.filter(a=>a.id!==x.id).flatMap(a=>a.links.map(l=>l.key)));
 let prev=null;
 for(const [i,l] of x.links.entries()){
  const s=history.find(s=>s.playerId===x.playerId&&key(s)===l.key&&s.revision===l.revision);
  if(used.has(l.key)||!checkSession(x,s,i,prev,x.endsAt))throw Error('Materialvergleich: ungültige oder bereits zugeordnete Messsitzung');
  prev=s;
 }
 if(old)return {trials,added:false};
 const result=addEquipmentTrial(trials,base);
 return {trials:result.map(a=>a.id===x.id?x:a),added:true};
}
