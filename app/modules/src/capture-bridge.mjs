// Transport-neutral, local interchange. This is NOT a native Autodarts API.
import {normalizeLabSession,labHistory,LAB_SCHEMA} from './performance-lab.mjs';
import {normalizeCapture,CAMERA_SCHEMA} from './camera-analysis.mjs';
export const BRIDGE_SCHEMA='darts-tracker.capture-journal.v1';
export const MAX_BRIDGE_EVENTS=5000;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const id=(s,n)=>{if(typeof s!=='string'||!s.trim()||s.length>100||/[\u0000-\u001f]/.test(s))throw Error('Ungültig: '+n);return s;};
const date=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s)||!Number.isFinite(Date.parse(s)))throw Error('ISO-Zeitpunkt erforderlich');const d=new Date(s.slice(0,10)+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==s.slice(0,10))throw Error('Ungültiges Datum');return new Date(s).toISOString();};
function metadata(b,allowDemo){
 if(b?.schema!==BRIDGE_SCHEMA||b.coordinates!=='board-mm-x-right-y-down'||!['measurement','autodarts',...(allowDemo?['demo']:[])].includes(b.source))throw Error('Unbekanntes Journalformat oder Quelle');
 return {schema:BRIDGE_SCHEMA,source:b.source,boardId:id(b.boardId,'Board'),calibrationId:id(b.calibrationId,'Kalibrierung'),equipmentId:id(b.equipmentId,'Setup'),sessionId:id(b.sessionId,'Sitzung'),coordinates:b.coordinates,startedAt:date(b.startedAt)};
}
const identity=m=>JSON.stringify([m.source,m.boardId,m.sessionId]);
function canonicalDart(m,d,playerId,allowDemo){
 if(!d||!Number.isInteger(d.dartNo)||d.dartNo<1||d.dartNo>3)throw Error('Dartnummer 1–3 erforderlich');
 const r=normalizeCapture({...m,schema:CAMERA_SCHEMA,darts:[{...d,capturedAt:date(d.capturedAt)}]},{playerId,allowDemo})[0];
 return {id:r.eventId,visitId:id(d.visitId,'Aufnahme'),dartNo:d.dartNo,capturedAt:r.date,hit:r.hit,target:r.target,position:r.position,targetPosition:r.targetPosition};
}
function event(m,e,playerId,allowDemo){
 if(!e||!Number.isInteger(e.seq)||e.seq<1||e.seq>MAX_BRIDGE_EVENTS)throw Error('Ungültige Sequenz');
 const base={seq:e.seq,eventId:id(e.eventId,'Meldungs-ID'),type:e.type,at:date(e.at)};
 if(e.type==='throw'||e.type==='correct')return {...base,dart:canonicalDart(m,e.dart,playerId,allowDemo)};
 if(e.type==='retract')return {...base,dartId:id(e.dartId,'Wurf-ID')};
 if(e.type==='checkpoint')return base;
 throw Error('Unbekannter Meldungstyp');
}
function replay(m,events,playerId,allowDemo){
 const darts=[],used=new Set(),ids=new Set(),byId=new Map(),visits=new Set(),snapshots=[];
 let lastAt=m.startedAt,dirty=false,corrections=0,retractions=0;
 for(const [i,e] of events.entries()){
  if(e.seq!==i+1||ids.has(e.eventId)||e.at<lastAt)throw Error('Journal nicht lückenlos, Zeitfolge oder Meldungs-ID ungültig');
  lastAt=e.at;ids.add(e.eventId);
  if(e.type==='throw'){
   const d=e.dart,tail=darts.at(-1);
   if(used.has(d.id)||d.capturedAt<m.startedAt||d.capturedAt>e.at||tail&&d.capturedAt<tail.capturedAt)throw Error('Wurf-ID oder Wurfzeit ungültig');
   if(tail?.visitId===d.visitId){if(d.dartNo!==tail.dartNo+1)throw Error('Aufnahme nicht lückenlos');}
   else{if(d.dartNo!==1||visits.has(d.visitId))throw Error('Neue Aufnahme muss bei Dart 1 beginnen');visits.add(d.visitId);}
   if(darts.length>=3000)throw Error('Maximal 3000 aktive Darts je Sitzung');
   used.add(d.id);byId.set(d.id,darts.length);darts.push(d);dirty=true;
  }else if(e.type==='correct'){
   const d=e.dart,index=byId.get(d.id),old=darts[index];
   if(!old||old.visitId!==d.visitId||old.dartNo!==d.dartNo||old.capturedAt!==d.capturedAt)throw Error('Korrektur darf Wurfidentität, Reihenfolge und Wurfzeit nicht verändern');
   if(equal(old,d))throw Error('Korrektur ohne Änderung');
   darts[index]=d;dirty=true;corrections++;
  }else if(e.type==='retract'){
   const index=byId.get(e.dartId),old=darts[index];
   if(!old||index!==darts.length-1)throw Error('Nur der letzte aktive Dart kann zurückgezogen werden');
   // Do not remove the last dart of an already published session; a zero-dart snapshot is undefined.
   if(darts.length===1&&snapshots.length)throw Error('Veröffentlichte Sitzung darf nicht vollständig geleert werden');
   darts.pop();byId.delete(e.dartId);
   if(darts.at(-1)?.visitId!==old.visitId)visits.delete(old.visitId);
   dirty=true;retractions++;
  }else if(e.type==='checkpoint'){
   if(!dirty||!darts.length)throw Error('Kein neuer Sitzungsstand');
   const revision=snapshots.length+1;
   if(revision>1000||snapshots.reduce((n,s)=>n+s.darts.length,0)+darts.length>10000)throw Error('Revisionslimit erreicht');
   snapshots.push(normalizeLabSession({...m,schema:LAB_SCHEMA,revision,endedAt:e.at,darts},{playerId,allowDemo}));dirty=false;
  }
 }
 return {snapshots,darts,dirty,corrections,retractions,lastAt};
}
// Incremental delta or full replay. Existing events cannot be overwritten.
// An exact retransmission is no-op; sequence gaps require resend from cursor+1.
export function mergeCaptureJournal(existing,batch,{playerId,allowDemo=false}={}){
 id(playerId,'Spieler');const m=metadata(batch,allowDemo);
 if(!Array.isArray(batch.events)||!batch.events.length||batch.events.length>MAX_BRIDGE_EVENTS)throw Error('1–5000 Meldungen erforderlich');
 let events=[];
 if(existing){
  if(existing.playerId!==playerId||!equal(metadata(existing,allowDemo),m)||!Array.isArray(existing.events)||existing.events.length>MAX_BRIDGE_EVENTS)throw Error('Journalidentität stimmt nicht überein');
  events=existing.events.map(e=>event(m,e,playerId,allowDemo));
  if(!equal(events,existing.events))throw Error('Gespeichertes Journal nicht kanonisch');
  replay(m,events,playerId,allowDemo);
 }
 let added=0,duplicates=0,lastInput=0;
 for(const raw of batch.events){
  const e=event(m,raw,playerId,allowDemo);
  if(e.seq<=lastInput)throw Error('Meldungen müssen aufsteigend sortiert sein');lastInput=e.seq;
  if(e.seq<=events.length){if(!equal(e,events[e.seq-1]))throw Error('Konflikt bei Sequenz '+e.seq);duplicates++;continue;}
  if(e.seq!==events.length+1)throw Error('Sequenzlücke: erwartet '+(events.length+1));
  events.push(e);added++;
 }
 const r=replay(m,events,playerId,allowDemo);
 return {journal:{...m,playerId,events},cursor:events.length,added,duplicates,...r};
}
export function previewBridgeImport(db,batch,{playerId}={}){
 if(db?.profile?.id!==playerId)throw Error('Spieler muss lokal ausgewählt sein');
 const m=metadata(batch,false),journals=db.captureJournals??[];
 if(!Array.isArray(journals)||journals.length>100)throw Error('Ungültiger Journalspeicher');
 const existing=journals.find(j=>identity(j)===identity(m));
 const r=mergeCaptureJournal(existing,batch,{playerId});
 let history=db.labHistory??[],addedSnapshots=0;
 for(const s of r.snapshots){const next=labHistory(history,s);history=next.history;addedSnapshots+=Number(next.added);}
 const nextJournals=[...journals.filter(j=>j!==existing),r.journal];
 if(nextJournals.length>100||nextJournals.reduce((n,j)=>n+j.events.length,0)>10000||JSON.stringify(nextJournals).length>2_000_000)throw Error('Journal-Speicherlimit erreicht');
 return {...r,addedSnapshots,db:{...db,captureJournals:nextJournals,labHistory:history}};
}
export function bridgeDemo(){
 const startedAt='2026-01-01T12:00:00Z',m={schema:BRIDGE_SCHEMA,source:'demo',sessionId:'demo-bridge',boardId:'demo',calibrationId:'demo',equipmentId:'demo',coordinates:'board-mm-x-right-y-down',startedAt};
 const d={id:'d1',visitId:'v1',dartNo:1,capturedAt:startedAt,hit:'S20',target:'T20',position:{x:0,y:-110},targetPosition:{x:0,y:-103}};
 return {...m,events:[{seq:1,eventId:'e1',type:'throw',at:startedAt,dart:d},{seq:2,eventId:'e2',type:'checkpoint',at:startedAt},{seq:3,eventId:'e3',type:'correct',at:startedAt,dart:{...d,hit:'T20',position:{x:0,y:-103}}},{seq:4,eventId:'e4',type:'checkpoint',at:startedAt}]};
}
