// Future RC14 integration boundary. No automatic import, no storage or score mutation.
import {fieldAtPoint} from './fusion.mjs';
function id(s,name){if(typeof s!=='string'||!s.trim()||s.length>100||/[\u0000-\u001f]/.test(s))throw Error('Ungültig: '+name);return s;}
function iso(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d\d:\d\d)$/.test(s)||!Number.isFinite(Date.parse(s)))throw Error('Zeit mit Zeitzone fehlt');return new Date(s).toISOString();}
export function prepareCaptureDraft({boardId,calibrationId,entries}){
 id(boardId,'Board-ID');id(calibrationId,'Kalibrier-ID');
 if(!Array.isArray(entries)||!entries.length||entries.length>1000)throw Error('1–1000 bestätigte Ereignisse erforderlich');
 const ids=new Set();
 const darts=entries.map(e=>{
  const eventId=id(e?.eventId,'Event-ID');if(ids.has(eventId))throw Error('Doppelte Event-ID');ids.add(eventId);
  const d=e.diagnostic,r=d?.report;
  if(d?.schema!=='darts-tracker.recognition-diagnostic.v1'||d.source!=='measurement'||d.operatorConfirmedField!==true||d.acceptedAsReference!==true||r?.status!=='proposal'||r.nearWire!==false||r.autoCommit!==false||!Number.isInteger(r.cameras)||r.cameras<2||!r.position||Math.hypot(r.position.x,r.position.y)>250||r.field!==fieldAtPoint(r.position))throw Error('Nur ausdrücklich bestätigte, eindeutige eigene Messvorschläge; keine Demo oder Drahtentscheidung');
  // No knowledge of player intent exists. Preserve unknown aim instead of using the hit.
  return {id:eventId,capturedAt:iso(d.at),hit:r.field,target:null,position:{x:r.position.x,y:r.position.y},targetPosition:null};
 });
 return {schema:'darts-tracker.camera.v1',source:'measurement',boardId,calibrationId,coordinates:'board-mm-x-right-y-down',darts};
}
