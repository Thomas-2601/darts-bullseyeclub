// Canonical bridge snapshots, NOT a native Autodarts API or export.
// Entire-session corrections are append-only and explicitly revisioned.
import {normalizeCapture,CAMERA_SCHEMA,cameraReport} from './camera-analysis.mjs';
import {field} from './darts.mjs';
export const LAB_SCHEMA='darts-tracker.capture-session.v2';
const str=(v,k,max=100)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001f]/.test(v))throw Error('Ungültig: '+k);return v;};
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const date=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)$/.test(s)||!Number.isFinite(Date.parse(s)))throw Error('Zeitpunkt mit Zeitzone erforderlich');const day=s.slice(0,10),d=new Date(day+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==day)throw Error('Ungültiger Kalendertag');return new Date(s).toISOString();};
const mean=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const pct=(n,d)=>d?100*n/d:null;
const key=(...x)=>JSON.stringify(x);
export function normalizeLabSession(input,{playerId,allowDemo=false}={}){
 if(input?.schema!==LAB_SCHEMA)throw Error('Unbekanntes Sessionformat');
 const {source,boardId,calibrationId}=input,sessionId=str(input.sessionId,'Session-ID'),equipmentId=str(input.equipmentId,'Setup-ID');
 if(!integer(input.revision,1,1000))throw Error('Revision 1–1000 erwartet');
 const startedAt=date(input.startedAt),endedAt=date(input.endedAt);if(endedAt<startedAt)throw Error('Ende vor Start');
 if(!Array.isArray(input.darts)||!input.darts.length||input.darts.length>3000)throw Error('1–3000 Darts pro Sitzung');
 const records=normalizeCapture({...input,schema:CAMERA_SCHEMA,darts:input.darts.map(d=>({...d,capturedAt:date(d.capturedAt)}))},{playerId,allowDemo});
 const visitMap=new Map();let previousTime=startedAt,previousVisit=null;
 const darts=records.map((r,i)=>{
  const raw=input.darts[i],visitId=str(raw.visitId,'Aufnahme-ID');
  if(!integer(raw.dartNo,1,3))throw Error('Dartnummer 1–3 erforderlich');
  if(r.date<previousTime||r.date>endedAt)throw Error('Wurfzeit außerhalb chronologischer Sitzung');
  previousTime=r.date;
  if(visitId!==previousVisit&&visitMap.has(visitId))throw Error('Aufnahme nicht zusammenhängend');
  const n=(visitMap.get(visitId)??0)+1;
  if(n!==raw.dartNo||n>3)throw Error('Aufnahme muss bei Dart 1 beginnen und lückenlos sein');
  visitMap.set(visitId,n);previousVisit=visitId;
  return {...r,visitId,dartNo:n};
 });
 return {schema:LAB_SCHEMA,source,boardId,calibrationId,sessionId,equipmentId,revision:input.revision,playerId,startedAt,endedAt,darts};
}
const identity=s=>key(s.source,s.boardId,s.sessionId);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function labHistory(history,incoming){
 if(!Array.isArray(history)||incoming?.source==='demo')throw Error('Demodaten oder ungültiger Speicher');
 // Revalidate the canonical snapshot on write, not just during UI preview.
 const canonical=normalizeLabSession({...incoming,coordinates:'board-mm-x-right-y-down',darts:incoming.darts.map(d=>({...d,id:d.eventId,capturedAt:d.date}))},{playerId:incoming.playerId});
 if(!same(canonical,incoming))throw Error('Sitzung nicht kanonisch normalisiert');
 const versions=history.filter(s=>identity(s)===identity(incoming)).sort((a,b)=>a.revision-b.revision);
 const prior=versions.find(s=>s.revision===incoming.revision);
 if(prior){if(!same(prior,incoming))throw Error('Konflikt: identische Revision mit anderem Inhalt');return {history,added:false};}
 const latest=versions.at(-1);
 if(incoming.revision!==(latest?.revision??0)+1)throw Error('Revision muss lückenlos auf Vorgänger folgen');
 if(latest&&['playerId','source','boardId','calibrationId','equipmentId','startedAt'].some(k=>latest[k]!==incoming[k]))throw Error('Sitzungsidentität darf nicht geändert werden');
 const otherEvents=new Set(history.filter(s=>identity(s)!==identity(incoming)).flatMap(s=>s.darts.map(d=>d.id)));
 if(incoming.darts.some(d=>otherEvents.has(d.id)))throw Error('Wurf-ID gehört bereits zu anderer Sitzung');
 if(history.reduce((n,s)=>n+s.darts.length,0)+incoming.darts.length>10000)throw Error('Lokales Limit 10.000 Darts inklusive Revisionen');
 return {history:[...history,incoming],added:true};
}
export function latestLabSessions(history,playerId){
 const byId=new Map();
 for(const s of history){if(s.playerId!==playerId)continue;const k=identity(s);if(!byId.has(k)||byId.get(k).revision<s.revision)byId.set(k,s);}
 return [...byId.values()].sort((a,b)=>b.startedAt.localeCompare(a.startedAt)||identity(a).localeCompare(identity(b)));
}
const pointKey=d=>d.targetPosition?key(d.target,d.targetPosition.x,d.targetPosition.y):null;
const valid=d=>d.position&&d.geometryMatches===true;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pattern=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function labTargetReport(session,target){
 const chosen=session.darts.filter(d=>d.target===target);
 const stats=cameraReport(chosen,{playerId:session.playerId});
 const hitMap={};for(const d of chosen)hitMap[d.hit]=(hitMap[d.hit]??0)+1;
 const t=field(target),neighbors=t.segment===25?[]:[pattern[(pattern.indexOf(t.segment)+19)%20],pattern[(pattern.indexOf(t.segment)+1)%20]];
 const misses=chosen.filter(d=>d.hit!==target);
 const visitMap=new Map();for(const d of session.darts){const a=visitMap.get(d.visitId)??[];a.push(d);visitMap.set(d.visitId,a);}
 const groups=[];
 for(const a of visitMap.values()){
  if(a.length!==3||!a.every(d=>valid(d)&&d.target===target&&pointKey(d)&&pointKey(d)===pointKey(a[0])))continue;
  const [p,q,r]=a.map(d=>d.position),pairs=[dist(p,q),dist(p,r),dist(q,r)];
  groups.push({visitId:a[0].visitId,diameterMm:Math.max(...pairs),pairMeanMm:mean(pairs)});
 }
 // Compare first and last equal-volume slices in a single session. No causal fatigue claim.
 const n=Math.floor(chosen.length/3),first=chosen.slice(0,n),last=chosen.slice(-n);
 const comparable=n>=10&&chosen.every(d=>d.target===target);
 const a=first.filter(d=>valid(d)&&d.targetPosition),b=last.filter(d=>valid(d)&&d.targetPosition);
 const points=new Set([...a,...b].map(pointKey));
 const distance=d=>dist(d.position,d.targetPosition);
 return {...stats,target,hitMap,wrongRing:misses.filter(d=>field(d.hit).segment===t.segment).length,neighborMisses:misses.filter(d=>neighbors.includes(field(d.hit).segment)).length,
  grouping:{visits:groups.length,meanDiameterMm:mean(groups.map(g=>g.diameterMm)),meanPairMm:mean(groups.map(g=>g.pairMeanMm)),groups},
  phase:{samplePerPhase:n,firstPct:comparable?pct(first.filter(d=>d.hit===target).length,n):null,lastPct:comparable?pct(last.filter(d=>d.hit===target).length,n):null,
   firstErrorMm:comparable&&a.length>=10&&b.length>=10&&points.size===1?mean(a.map(distance)):null,lastErrorMm:comparable&&a.length>=10&&b.length>=10&&points.size===1?mean(b.map(distance)):null}};
}
export function equipmentComparison(sessions,target){
 const by=new Map();
 for(const s of sessions){if(s.source==='demo')continue;for(const d of s.darts){if(d.target!==target)continue;
  const k=key(s.source,s.boardId,s.calibrationId,s.equipmentId),g=by.get(k)??{source:s.source,boardId:s.boardId,calibrationId:s.calibrationId,equipmentId:s.equipmentId,darts:[]};g.darts.push(d);by.set(k,g);
 }}
 return [...by.values()].map(({darts,...g})=>{
  const spatial=darts.filter(d=>valid(d)&&d.targetPosition),points=new Set(spatial.map(pointKey));
  return {...g,target,attempts:darts.length,hitPct:darts.length>=20?pct(darts.filter(d=>d.hit===target).length,darts.length):null,
   aimPoint:points.size===1?[...points][0]:null,errorMm:spatial.length>=20&&points.size===1?mean(spatial.map(d=>dist(d.position,d.targetPosition))):null};
 });
}
export function labRecommendations(session){
 const targets=[...new Set(session.darts.map(d=>d.target).filter(Boolean))];
 return targets.map(t=>labTargetReport(session,t)).filter(r=>r.knownTargets>=20)
  .sort((a,b)=>(a.targets[a.target].hits+2)/(a.knownTargets+4)-(b.targets[b.target].hits+2)/(b.knownTargets+4))
  .slice(0,3).map(r=>({target:r.target,attempts:r.knownTargets,hitPct:r.targetHitPct,mode:'segment',options:{target:r.target,limit:30},reason:'Gezieltes Wiederholungstraining; gemessene Trefferquote, keine Diagnose der Wurftechnik.'}));
}
export function labDemo(playerId){
 const darts=Array.from({length:36},(_,i)=>{const x=[0,3,-4,8,-2,0][i%6],y=-103+[0,1,-1,12,0,2][i%6];return {id:'demo-event-'+i,visitId:'demo-visit-'+Math.floor(i/3),dartNo:i%3+1,capturedAt:new Date(Date.UTC(2026,0,1,12,0,i)).toISOString(),hit:i%6===3?'S20':'T20',target:'T20',position:{x,y},targetPosition:{x:0,y:-103}};});
 return normalizeLabSession({schema:LAB_SCHEMA,source:'demo',sessionId:'demo',revision:1,boardId:'demo-board',calibrationId:'demo-cal',equipmentId:'demo-setup',coordinates:'board-mm-x-right-y-down',startedAt:'2026-01-01T12:00:00Z',endedAt:'2026-01-01T12:01:00Z',darts},{playerId,allowDemo:true});
}
