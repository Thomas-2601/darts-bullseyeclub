import {importLabCsv} from './lab-csv.mjs';
import {BRIDGE_SCHEMA,mergeCaptureJournal} from './capture-bridge.mjs';
const COORD='board-mm-x-right-y-down';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const dart=d=>({id:d.eventId,visitId:d.visitId,dartNo:d.dartNo,capturedAt:d.date,hit:d.hit,target:d.target,position:d.position,targetPosition:d.targetPosition});
// Convert explicit, canonical CSV snapshots to an append-only journal.
// No vendor format discovery, coordinate conversion, generated scores or aim inference.
export function csvToJournal(raw,prior=null,{playerId='local-camera-bridge'}={}){
 const s=importLabCsv(raw,{playerId});
 const metadata={schema:BRIDGE_SCHEMA,source:s.source,boardId:s.boardId,calibrationId:s.calibrationId,equipmentId:s.equipmentId,sessionId:s.sessionId,coordinates:COORD,startedAt:s.startedAt};
 let prev=null,events=[],oldDarts=[];
 if(prior){
  prev=mergeCaptureJournal(null,prior,{playerId});
  if(!equal(prev.journal,prior))throw Error('Vorhandenes Journal nicht kanonisch');
  for(const [k,v] of Object.entries(metadata))if(prior[k]!==v)throw Error('CSV gehört zu einem anderen Journal');
  if(prev.dirty||!prev.snapshots.length)throw Error('Vorhandenes Journal hat keinen abgeschlossenen Checkpoint');
  const last=prev.snapshots.at(-1);
  if(s.revision===last.revision){
   if(!equal(last,s))throw Error('Konflikt: identische Revision mit anderem Inhalt');
   return {journal:prior,added:0,duplicates:s.darts.length,revision:s.revision,darts:s.darts.length};
  }
  if(s.revision!==last.revision+1||s.endedAt<last.endedAt)throw Error('CSV-Revision oder Zeitpunkt nicht fortlaufend');
  oldDarts=prev.darts;
 }else if(s.revision!==1)throw Error('Erste CSV muss Revision 1 haben');
 const nextDarts=s.darts.map(dart);
 const common=Math.min(oldDarts.length,nextDarts.length);
 let prefix=0;
 while(prefix<common&&oldDarts[prefix].id===nextDarts[prefix].id)prefix++;
 const start=prior?.events.length??0;
 const push=(type,data={},at=s.endedAt)=>{const seq=start+events.length+1;events.push({seq,eventId:'csv-'+seq,type,at,...data});};
 // Corrections of shared prefix keep identity and capture time immutable.
 for(let i=0;i<prefix;i++){
  const a=oldDarts[i],b=nextDarts[i];
  if(a.visitId!==b.visitId||a.dartNo!==b.dartNo||a.capturedAt!==b.capturedAt)throw Error('Korrektur darf Aufnahme, Dartnummer oder Wurfzeit nicht ändern');
  if(!equal(a,b))push('correct',{dart:b});
 }
 // Tail-only removals; stable IDs in a removed suffix cannot be reused.
 for(let i=oldDarts.length-1;i>=prefix;i--)push('retract',{dartId:oldDarts[i].id});
 for(const d of nextDarts.slice(prefix))push('throw',{dart:d},prior?s.endedAt:d.capturedAt);
 if(!events.length)throw Error('Neue Revision ohne geänderte Darts');
 push('checkpoint');
 const result=mergeCaptureJournal(prior,{...metadata,events},{playerId});
 if(!equal(result.snapshots.at(-1),s))throw Error('Journal-Replay weicht von CSV ab');
 return {journal:result.journal,added:result.added,duplicates:0,revision:s.revision,darts:s.darts.length};
}
