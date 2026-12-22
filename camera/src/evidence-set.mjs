// Explicit, local, bounded training evidence. Not a game event or a measured target.
import {boardOverlay} from './board-geometry.mjs';
import {assessScene} from './scene-state.mjs';
import {assessRobustScene} from './robust-recognition.mjs';
export const LIMITS=Object.freeze({examples:20,rawBytes:24*1024*1024});
const ROLES=['empty','before','after','settled'];
const FIELD=/^(?:[SDT](?:[1-9]|1\d|20)|SB|DB|MISS)$/;
const field=v=>typeof v==='string'&&FIELD.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const id=v=>typeof v==='string'&&v.length>0&&v.length<=128&&!/[\x00-\x1f]/.test(v);
function copyModel(c){
 if(!c?.passed||!id(c.cameraId)||!Number.isInteger(c.width)||!Number.isInteger(c.height)||c.width<32||c.height<32||c.width>1920||c.height>1080||!Array.isArray(c.h)||c.h.length!==9||!c.h.every(Number.isFinite))throw Error('Ungültige Kalibrierung');
 const norm=n=>{if(!n||![n.cx,n.cy,n.s].every(Number.isFinite)||n.s<=0)throw Error('Ungültige Normierung');return {cx:n.cx,cy:n.cy,s:n.s};};
 const stats=s=>{if(!s||![s.max,s.rms].every(Number.isFinite)||s.max<0||s.rms<0||s.max>10||s.rms>s.max+1e-8||!Number.isInteger(s.count)||s.count<2||s.count>32)throw Error('Ungültige Kalibrierungsfehler');return {max:s.max,rms:s.rms,count:s.count};};
 return {schema:'darts-tracker.camera-calibration.v1',cameraId:c.cameraId,width:c.width,height:c.height,h:c.h.slice(),pixelNorm:norm(c.pixelNorm),boardNorm:norm(c.boardNorm),train:stats(c.train),validation:stats(c.validation),passed:true};
}
export function evidenceCrop(cal){
 const o=boardOverlay(cal);if(!o.fullyVisible)throw Error('Board außerhalb Bild');
 const p=o.rings.at(-1).points,pad=16,x=Math.max(0,Math.floor(Math.min(...p.map(v=>v.x)))-pad),y=Math.max(0,Math.floor(Math.min(...p.map(v=>v.y)))-pad);
 const right=Math.min(cal.width,Math.ceil(Math.max(...p.map(v=>v.x)))+pad+1),bottom=Math.min(cal.height,Math.ceil(Math.max(...p.map(v=>v.y)))+pad+1);
 if(right-x<32||bottom-y<32)throw Error('Board-Ausschnitt zu klein');return {x,y,width:right-x,height:bottom-y};
}
function bytes(f,c,cal){
 if(f?.width!==cal.width||f?.height!==cal.height||!(f.data instanceof Uint8Array)||f.data.length!==cal.width*cal.height)throw Error('Ungültiges Evidenzbild');
 const out=new Uint8Array(c.width*c.height);
 for(let y=0;y<c.height;y++)out.set(f.data.subarray((c.y+y)*cal.width+c.x,(c.y+y)*cal.width+c.x+c.width),y*c.width);
 return out;
}
function encode(a){let s='';for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode(...a.subarray(i,i+0x8000));return btoa(s);}
function decode(s,len){
 const max=4*Math.ceil(len/3);
 if(typeof s!=='string'||s.length!==max||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Ungültige Bildkodierung');
 const b=atob(s);if(b.length!==len||btoa(b)!==s)throw Error('Bildlänge stimmt nicht');
 return Uint8Array.from(b,c=>c.charCodeAt(0));
}
export function createEvidenceSet(){return {schema:'darts-tracker.learning-evidence.v1',rawBytes:0,examples:[]};}
export function addEvidence(set,{sessionId,scanId,at,mode,disposition,actual=null,eventId=null,scene,views,source='operator-camera'}){
 if(!id(sessionId)||!Number.isInteger(scanId)||scanId<1||!iso(at)||!['baseline','experimental-v1'].includes(mode)||!['accepted','discarded','stale'].includes(disposition)||!['operator-camera','synthetic-fixture'].includes(source))throw Error('Ungültiger Evidenzdatensatz');
 if(disposition==='accepted'?(!field(actual)||!id(eventId)):(actual!==null||eventId!==null))throw Error('Evidenzlabel nicht bestätigt');
 if(set.examples.some(e=>e.sessionId===sessionId&&e.scanId===scanId))throw Error('Scan bereits gespeichert');
 if(set.examples.length>=LIMITS.examples)throw Error('Lerndatensatz voll (20 Beispiele); sichern und leeren');
 if(!Array.isArray(views)||views.length<2||views.length>3||new Set(views.map(v=>v.cameraId)).size!==views.length)throw Error('Zwei oder drei unterschiedliche Kameras nötig');
 const inputs=views.map((v,i)=>{const cal=copyModel(v.calibration);if(cal.cameraId!==v.cameraId)throw Error('Kamera stimmt nicht zur Kalibrierung');const crop=evidenceCrop(cal);
  // Replace arbitrary source camera identifier by an ordinal in the exported data.
  cal.cameraId='camera-'+(i+1);return {v,cal,crop};});
 const size=inputs.reduce((s,x)=>s+x.crop.width*x.crop.height*ROLES.length,0);
 if(set.rawBytes+size>LIMITS.rawBytes)throw Error('Lerndatensatz voll (24 MiB Bilddaten); sichern und leeren');
 const cameras=inputs.map(({v,cal,crop})=>({cameraId:cal.cameraId,calibration:cal,crop,frames:Object.fromEntries(ROLES.map(role=>[role,encode(bytes(v[role],crop,cal))]))}));
 const r=scene?.report;
 const example={sessionId,scanId,at,mode,disposition,actual,eventId,source,original:{kind:typeof scene?.kind==='string'?scene.kind.slice(0,40):null,status:['proposal','review'].includes(r?.status)?r.status:null,field:field(r?.field)?r.field:null,reason:typeof r?.reason==='string'?r.reason.slice(0,80):null},labelHistory:[],cameras};
 return {...set,rawBytes:set.rawBytes+size,examples:[...set.examples,example]};
}
export function relabelEvidence(set,{eventId,actual,at}){
 if(!id(eventId)||!field(actual)||!iso(at))throw Error('Ungültige Labelkorrektur');
 return {...set,examples:set.examples.map(e=>{
  if(e.eventId!==eventId||e.disposition!=='accepted'||e.actual===actual)return e;
  if(at<(e.labelHistory.at(-1)?.at??e.at))throw Error('Labelkorrektur nicht chronologisch');
  return {...e,actual,labelHistory:[...e.labelHistory,{at,previous:e.actual,actual}]};
 })};
}
// Replay the cropped frames with a shifted pixel coordinate system. This is not a full-image replay.
export function replayEvidence(set,{modeOverride=null}={}){
 if(modeOverride!==null&&!['baseline','experimental-v1'].includes(modeOverride))throw Error('Ungültiger Modellvergleich');
 if(set?.schema!=='darts-tracker.learning-evidence.v1'||!Array.isArray(set.examples)||set.examples.length>LIMITS.examples||!Number.isInteger(set.rawBytes)||set.rawBytes<0||set.rawBytes>LIMITS.rawBytes)throw Error('Ungültiges Evidenzformat');
 let total=0;const keys=new Set(),rows=[];
 for(const e of set.examples){
  if(!id(e.sessionId)||!Number.isInteger(e.scanId)||e.scanId<1||!iso(e.at)||!['baseline','experimental-v1'].includes(e.mode)||!['accepted','discarded','stale'].includes(e.disposition)||!['operator-camera','synthetic-fixture'].includes(e.source)||!Array.isArray(e.cameras)||e.cameras.length<2||e.cameras.length>3)throw Error('Ungültiges Beispiel');
  if(e.disposition==='accepted'?(!field(e.actual)||!id(e.eventId)):(e.actual!==null||e.eventId!==null))throw Error('Ungültiges Label');
  const key=JSON.stringify([e.sessionId,e.scanId]);if(keys.has(key))throw Error('Doppeltes Beispiel');keys.add(key);
  const views=e.cameras.map((c,i)=>{
   const model=copyModel(c.calibration),crop=c.crop,expected=evidenceCrop(model);
   if(c.cameraId!=='camera-'+(i+1)||model.cameraId!==c.cameraId||!crop||!['x','y','width','height'].every(k=>crop[k]===expected[k]))throw Error('Ungültiger Bildausschnitt');
   const n=crop.width*crop.height;total+=n*ROLES.length;if(total>LIMITS.rawBytes)throw Error('Bilddatenlimit überschritten');
   const frames=Object.fromEntries(ROLES.map(r=>[r,{width:crop.width,height:crop.height,data:decode(c.frames?.[r],n)}]));
   const calibration={...model,width:crop.width,height:crop.height,pixelNorm:{...model.pixelNorm,cx:model.pixelNorm.cx-crop.x,cy:model.pixelNorm.cy-crop.y}};
   return {cameraId:c.cameraId,calibration,...frames};
  });
  const replayMode=modeOverride??e.mode;const scene=(replayMode==='experimental-v1'?assessRobustScene:assessScene)(views),r=scene.report;
  rows.push({sessionId:e.sessionId,scanId:e.scanId,source:e.source,disposition:e.disposition,actual:e.actual,replayMode,originalStatus:e.original?.status??null,originalField:e.original?.field??null,replayedKind:scene.kind,replayedStatus:r?.status??null,replayedField:r?.field??null,agreement:e.actual!==null&&r?.status==='proposal'?r.field===e.actual:null});
 }
 if(total!==set.rawBytes)throw Error('Bildbytezahl stimmt nicht');
 const summarize=rs=>{const ls=rs.filter(r=>r.actual!==null),ps=ls.filter(r=>r.agreement!==null);return {count:rs.length,labeled:ls.length,unlabeled:rs.length-ls.length,proposals:ps.length,agrees:ps.filter(r=>r.agreement).length,disagrees:ps.filter(r=>!r.agreement).length,withoutProposal:ls.length-ps.length};};
 return {schema:'darts-tracker.evidence-reanalysis.v1',method:'cropped-reanalysis',modeOverride,...summarize(rows),bySource:Object.fromEntries(['operator-camera','synthetic-fixture'].map(source=>[source,summarize(rows.filter(r=>r.source===source))])),rows};
}
export function previewEvidenceFrame(set,exampleIndex,cameraIndex,role){
 if(!Number.isInteger(exampleIndex)||!Number.isInteger(cameraIndex)||!ROLES.includes(role))throw Error('Ungültige Bildauswahl');
 const e=set.examples[exampleIndex],c=e?.cameras[cameraIndex];if(!c)throw Error('Bildbeispiel oder Kamera nicht vorhanden');
 const {width,height}=c.crop;return {width,height,data:decode(c.frames[role],width*height),disposition:e.disposition,actual:e.actual};
}
