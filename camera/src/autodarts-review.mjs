// Experimental mapping of observable snapshots, NOT an official Autodarts wire contract.
// No inferred coordinate, no automatic scoring, no raw messages exported.
const fields=['MISS','SB','DB',...Array.from({length:20},(_,i)=>['S','D','T'].map(m=>m+(i+1))).flat()];
export const FIELDS=Object.freeze(fields);
const fieldSet=new Set(fields);
const own=(o,k)=>o!==null&&typeof o==='object'&&Object.hasOwn(o,k)?o[k]:undefined;
const pathValue=(v,p)=>p.split('.').reduce(own,v);
export const PATHS=Object.freeze(['throws','darts','data.throws','data.darts','payload.throws','payload.darts','state.throws','state.darts','data.state.throws','data.state.darts','board.throws','board.darts','data.board.throws','data.board.darts']);
export const EXPRESSIONS=Object.freeze(['value','segment','field','segment.name']);
function token(v){return typeof v==='string'&&v.length<=4&&fieldSet.has(v.toUpperCase())?v.toUpperCase():null;}
export function inspectSnapshots(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>65536)return {present:false,candidates:[]};
 let obj;try{obj=JSON.parse(raw);}catch{return {present:false,candidates:[]};}
 const out=[];let present=false;
 for(const p of PATHS){
  const a=pathValue(obj,p);
  if(a!==undefined)present=true;
  if(!Array.isArray(a)||a.length>3)continue;
  for(const expr of EXPRESSIONS){
   const f=a.map(x=>token(expr==='value'?x:pathValue(x,expr)));
   if(f.every(x=>x!==null))out.push({mapping:p+'|'+expr,fields:f});
  }
 }
 return {present,candidates:out};
}
export function candidateSnapshots(raw){return inspectSnapshots(raw).candidates;}
const checkFields=a=>Array.isArray(a)&&a.length>=1&&a.length<=3&&a.every(x=>fieldSet.has(x));
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(s);
const time=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
const mappingValid=s=>PATHS.some(p=>EXPRESSIONS.some(e=>s===p+'|'+e));
const validSnapshot=(s,m)=>s?.mapping===m&&id(s.epoch)&&Number.isSafeInteger(s.seq)&&s.seq>0&&time(s.at)&&Array.isArray(s.fields)&&s.fields.length<=3&&s.fields.every(f=>fieldSet.has(f));
export function beginReview({snapshot,boardId,equipmentId,sessionId,target=null,at}){
 if(!mappingValid(snapshot?.mapping)||!validSnapshot(snapshot,snapshot.mapping)||snapshot.fields.length!==0)throw Error('Zuerst ein aktuelles leeres Board empfangen und bestätigen.');
 if(![boardId,equipmentId,sessionId].every(id)||target!==null&&(!fieldSet.has(target)||target==='MISS')||!time(at)||at<snapshot.at||Date.parse(at)-Date.parse(snapshot.at)>30000)throw Error('Ungültige Sitzungsdaten oder abgelaufener Board-Stand.');
 return {sessionId,boardId,equipmentId,target,startedAt:at,epoch:snapshot.epoch,mapping:snapshot.mapping,after:snapshot.seq,phase:'ready',visits:[]};
}
function fresh(state,snapshot,at){
 if(!validSnapshot(snapshot,state.mapping)||snapshot.epoch!==state.epoch||snapshot.seq<=state.after||!time(at)||at<snapshot.at||Date.parse(at)-Date.parse(snapshot.at)>30000||at<state.startedAt||at<(state.visits.at(-1)?.at??state.startedAt))throw Error('Kein frischer passender Board-Stand. Verbindung, Zeit oder Reihenfolge prüfen.');
}
export function acceptVisit(state,{snapshot,fields:reviewed,at}){
 if(state.phase!=='ready'||state.visits.length>=1000)throw Error('Erst Entnahme bestätigen oder Sitzung abschließen.');
 fresh(state,snapshot,at);
 if(!snapshot.fields.length||!checkFields(reviewed)||reviewed.length<snapshot.fields.length)throw Error('1–3 bestätigte Darts und mindestens ein erkannter Dart erforderlich.');
 return {...state,phase:'removal',after:snapshot.seq,visits:[...state.visits,{at,original:[...snapshot.fields],fields:[...reviewed]}]};
}
export function acceptEmpty(state,{snapshot,at}){
 if(state.phase!=='removal')throw Error('Keine Entnahme ausstehend.');
 fresh(state,snapshot,at);
 if(snapshot.fields.length!==0)throw Error('Board noch nicht leer gemeldet.');
 return {...state,after:snapshot.seq,phase:'ready'};
}
export function finishReview(state,at){
 if(!state.visits.length||!time(at)||at<state.visits.at(-1).at)throw Error('Noch keine bestätigte Aufnahme.');
 return {schema:'darts-tracker.capture-session.v2',source:'autodarts',boardId:state.boardId,calibrationId:'external-field-only',equipmentId:state.equipmentId,sessionId:state.sessionId,revision:1,coordinates:'board-mm-x-right-y-down',startedAt:state.startedAt,endedAt:at,
 darts:state.visits.flatMap((v,i)=>v.fields.map((hit,j)=>({id:state.sessionId+'-'+(i+1)+'-'+(j+1),visitId:'visit-'+(i+1),dartNo:j+1,capturedAt:v.at,hit,target:state.target,position:null,targetPosition:null})))};
}
