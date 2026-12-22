// Pure, immutable confirmed test-visit journal. Never changes an X01 game.
import {fieldAtPoint} from './fusion.mjs';
const schema='darts-tracker.camera-workbench.v1',field=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const validField=(v)=>typeof v==='string'&&field.test(v);
function id(s){if(typeof s!=='string'||!s.trim()||s.length>80||/[\u0000-\u001f]/.test(s))throw Error('Ungültige Sitzungskennung');return s;}
function iso(t){if(typeof t!=='string'||!Number.isFinite(Date.parse(t))||new Date(t).toISOString()!==t)throw Error('UTC-Zeitstempel erforderlich');return t;}
const lastTime=s=>s.audit.at(-1)?.at??s.startedAt;
function when(s,t){iso(t);if(t<lastTime(s))throw Error('Zeit ist nicht chronologisch');return t;}
const push=(s,kind,at,data={})=>({...s,audit:[...s.audit,{kind,at,...data}]});
export function createVisitSession({sessionId,boardId,calibrationId,equipmentId,startedAt,target=null}){
 [sessionId,boardId,calibrationId,equipmentId].forEach(id);iso(startedAt);
 if(target!==null&&(!validField(target)||target==='MISS'))throw Error('Ungültiges Trainingsziel');
 return {schema,sessionId,boardId,calibrationId,equipmentId,startedAt,target,phase:'await-empty',visitNo:1,dartNo:0,entries:[],audit:[],endedAt:null};
}
export function confirmEmpty(s,{at,scene,operatorConfirmed}){
 when(s,at);
 if(!['await-empty','await-removal','ready','review-removal'].includes(s.phase)||operatorConfirmed!==true||scene?.kind!=='empty-board')throw Error('Leeres Board nicht bestätigt');
 // Empty confirmation completes a partial visit explicitly, no invented misses.
 const next=s.dartNo>0?s.visitNo+1:s.visitNo;
 return push({...s,phase:'ready',visitNo:next,dartNo:0},'empty-confirmed',at,{previousDarts:s.dartNo});
}
export function flagRemoval(s,{at,scene}){
 when(s,at);if(s.phase!=='ready'||!['empty-board','possible-removal'].includes(scene?.kind))throw Error('Keine Entnahmebeobachtung');
 return push({...s,phase:'review-removal'},'removal-review',at,{reason:scene.kind});
}
export function confirmDart(s,{at,scene,actual,operatorConfirmed,source='measurement'}){
 when(s,at);
 if(s.phase!=='ready'||s.dartNo>=3||source!=='measurement'||operatorConfirmed!==true||!validField(actual))throw Error('Wurf nicht bestätigbar');
 if(!['candidate','unchanged'].includes(scene?.kind))throw Error('Bildzustand nicht für Wurf geeignet');
 if(s.entries.length>=1000)throw Error('Limit 1000 Darts pro Sitzung');
 const r=scene.report,proposed=r?.field&&validField(r.field)?r.field:null;
 // Only unambiguous exact matches keep a camera position; manual corrections/near-wire never reuse disputed coordinates.
 const measured=scene.kind==='candidate'&&r?.status==='proposal'&&r.nearWire===false&&r.autoCommit===false&&r.cameras>=2&&r.position&&Math.hypot(r.position.x,r.position.y)<=250&&proposed===actual&&fieldAtPoint(r.position)===actual;
 const e={id:s.sessionId+':d'+(s.entries.length+1),visitId:'v'+s.visitNo,dartNo:s.dartNo+1,capturedAt:at,hit:actual,target:s.target,targetPosition:null,position:measured?{x:r.position.x,y:r.position.y}:null,
   observation:{proposed,status:r?.status??null,reason:r?.reason??scene.kind,measured:!!measured,corrected:proposed!==null&&proposed!==actual}};
 const next={...s,dartNo:s.dartNo+1,phase:s.dartNo===2?'await-removal':'ready',entries:[...s.entries,e]};
 return push(next,'dart-confirmed',at,{id:e.id,actual,proposed,measured:!!measured});
}
export function correctDart(s,{at,eventId,actual,operatorConfirmed}){
 when(s,at);if(s.phase==='finished'||operatorConfirmed!==true||!validField(actual))throw Error('Korrektur nicht möglich');
 const index=s.entries.findIndex(e=>e.id===eventId);if(index<0)throw Error('Wurf unbekannt');
 const prev=s.entries[index];if(prev.hit===actual)return s;
 // No position resurrection on multiple corrections; the original observation is retained in audit.
 const e={...prev,hit:actual,position:null,observation:{...prev.observation,measured:false,corrected:true}};
 const entries=s.entries.slice();entries[index]=e;
 return push({...s,entries},'dart-corrected',at,{id:eventId,previousHit:prev.hit,actual,previousPosition:prev.position});
}
export function finishSession(s,{at,operatorConfirmed}){
 when(s,at);if(s.phase==='finished'||operatorConfirmed!==true||!s.entries.length)throw Error('Keine abschließbare Sitzung');
 return push({...s,phase:'finished',endedAt:at},'finished',at,{lastPhase:s.phase});
}
export function exportLabSession(s){
 if(s.phase!=='finished'||!s.entries.length)throw Error('Sitzung zuerst abschließen');
 return {schema:'darts-tracker.capture-session.v2',source:'measurement',sessionId:s.sessionId,revision:1,boardId:s.boardId,calibrationId:s.calibrationId,equipmentId:s.equipmentId,coordinates:'board-mm-x-right-y-down',startedAt:s.startedAt,endedAt:s.endedAt,
 darts:s.entries.map(({observation,...e})=>({...e}))};
}
export function sessionStats(s){
 const e=s.entries,proposed=e.filter(d=>d.observation.proposed!==null),agrees=proposed.filter(d=>d.observation.proposed===d.hit);
 return {darts:e.length,visits:new Set(e.map(d=>d.visitId)).size,proposals:proposed.length,agrees:agrees.length,corrected:e.filter(d=>d.observation.corrected).length,measured:e.filter(d=>d.position!==null).length,proposalAgreement:proposed.length?100*agrees.length/proposed.length:null};
}
