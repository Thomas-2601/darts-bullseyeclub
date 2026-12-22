// Confirmed-workbench checkpoint. No raw image, video, device identity or live ticket.
// Storage is same-origin and local. Not an authenticated external import.
import {createVisitSession,confirmEmpty,flagRemoval,confirmDart,correctDart,finishSession} from './visit-session.mjs';
import {fieldAtPoint} from './fusion.mjs';
export const CHECKPOINT_KEY='darts-camera-confirmed-session-v1';
const MAX=2_000_000;
const schema='darts-tracker.camera-checkpoint.v1';
const field=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const assert=(ok)=>{if(!ok)throw Error('Kamera-Sitzung beschädigt oder nicht unterstützt. Original bleibt erhalten.');};
const isField=f=>typeof f==='string'&&field.test(f);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.hypot(p.x,p.y)<=250;
const exactKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===keys.slice().sort().join('|');
export function validateSession(s){
 assert(exactKeys(s,['schema','sessionId','boardId','calibrationId','equipmentId','startedAt','target','phase','visitNo','dartNo','entries','audit','endedAt']));
 assert(s.schema==='darts-tracker.camera-workbench.v1'&&Array.isArray(s.entries)&&s.entries.length<=1000&&Array.isArray(s.audit)&&s.audit.length<=5000);
 let replay=createVisitSession(s);
 const finalById=new Map(),initialPositions=new Map();
 for(const e of s.entries){
  assert(exactKeys(e,['id','visitId','dartNo','capturedAt','hit','target','targetPosition','position','observation']));
  assert(typeof e.id==='string'&&!finalById.has(e.id)&&isField(e.hit)&&e.target===s.target&&e.targetPosition===null);
  const o=e.observation;
  assert(exactKeys(o,['proposed','status','reason','measured','corrected'])&&(o.proposed===null||isField(o.proposed))&&(o.status===null||['proposal','review'].includes(o.status))&&(o.reason===null||typeof o.reason==='string'&&o.reason.length<=200)&&typeof o.measured==='boolean'&&typeof o.corrected==='boolean');
  assert(e.position===null||point(e.position)&&fieldAtPoint(e.position)===e.hit);
  assert(o.measured===(e.position!==null));
  finalById.set(e.id,e);
 }
 for(const a of s.audit)if(a?.kind==='dart-corrected'&&!initialPositions.has(a.id))initialPositions.set(a.id,a.previousPosition);
 // Reapply lifecycle and all human decisions; no camera image can be replayed.
 for(const a of s.audit){
  assert(a&&typeof a==='object');
  if(a.kind==='empty-confirmed')replay=confirmEmpty(replay,{at:a.at,scene:{kind:'empty-board'},operatorConfirmed:true});
  else if(a.kind==='removal-review')replay=flagRemoval(replay,{at:a.at,scene:{kind:a.reason}});
  else if(a.kind==='dart-confirmed'){
   const e=finalById.get(a.id);assert(e&&isField(a.actual)&&a.proposed===e.observation.proposed&&typeof a.measured==='boolean');
   const pos=initialPositions.has(a.id)?initialPositions.get(a.id):e.position;
   assert(a.measured?point(pos)&&fieldAtPoint(pos)===a.actual&&a.proposed===a.actual&&e.observation.status==='proposal':pos===null);
   replay=confirmDart(replay,{at:a.at,actual:a.actual,operatorConfirmed:true,scene:{kind:a.proposed===null&&e.observation.status===null?'unchanged':'candidate',report:{field:a.proposed,status:e.observation.status,reason:e.observation.reason,nearWire:!a.measured,position:pos,autoCommit:false,cameras:2}}});
   // The original scene kind is not retained when a report had no reason; preserve its logged explanatory label.
   const last=replay.entries.at(-1);last.observation.reason=e.observation.reason;
  }else if(a.kind==='dart-corrected')replay=correctDart(replay,{at:a.at,eventId:a.id,actual:a.actual,operatorConfirmed:true});
  else if(a.kind==='finished')replay=finishSession(replay,{at:a.at,operatorConfirmed:true});
  else assert(false);
  assert(eq(replay.audit.at(-1),a));
 }
 assert(eq(replay,s));
 return s;
}
export function encodeCheckpoint(session,{experimental=false,strictThree=false}={}){
 validateSession(session);
 const raw=JSON.stringify({schema,session,experimental:experimental===true,strictThree:strictThree===true});
 if(raw.length>MAX)throw Error('Sitzungssicherung zu groß. Sitzung abschließen.');
 return raw;
}
export function decodeCheckpoint(raw){
 assert(typeof raw==='string'&&raw.length<=MAX);
 const r=JSON.parse(raw);
 assert(exactKeys(r,['schema','session','experimental','strictThree'])&&r.schema===schema&&typeof r.experimental==='boolean'&&typeof r.strictThree==='boolean');
 validateSession(r.session);
 return r;
}
// Same-tab compare-before-write; storage event in UI stops another tab on changes.
// Browser localStorage is not a transactional multi-tab database.
export function checkpointStore(storage){
 let expected;
 return {
  load(){expected=storage.getItem(CHECKPOINT_KEY);return expected===null?null:decodeCheckpoint(expected);},
  save(s,opts){if(expected===undefined||storage.getItem(CHECKPOINT_KEY)!==expected)throw Error('Kamera-Sicherung wurde in einem anderen Tab geändert. Seite neu öffnen.');
   const raw=encodeCheckpoint(s,opts);storage.setItem(CHECKPOINT_KEY,raw);expected=raw;},
  clear(){if(expected===undefined||storage.getItem(CHECKPOINT_KEY)!==expected)throw Error('Andere Kamera-Sicherung vorhanden. Seite neu öffnen.');
   storage.removeItem(CHECKPOINT_KEY);expected=null;},
  raw(){return storage.getItem(CHECKPOINT_KEY);}
 };
}
