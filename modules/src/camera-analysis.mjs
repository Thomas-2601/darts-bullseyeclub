// Canonical local interchange, NOT an Autodarts endpoint or native export schema.
import {field} from './darts.mjs';
export const CAMERA_SCHEMA='darts-tracker.camera.v1';
export const CAMERA_LIMIT=10000;
const order=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
const str=(v,k,max=100)=>{if(typeof v!=='string'||!v.trim()||v.length>max||/[\u0000-\u001f]/.test(v))throw Error('Ungültig: '+k);return v;};
const point=(p,k)=>{if(p==null)return null;if(typeof p!=='object'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>500||Math.abs(p.y)>500)throw Error('Ungültige Koordinaten: '+k);return {x:p.x,y:p.y};};
const iso=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT/.test(v)||!Number.isFinite(Date.parse(v)))throw Error('Ungültiger Zeitpunkt');return new Date(v).toISOString();};
const avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
const pct=(n,d)=>d?100*n/d:null;
export function fieldAtPoint(p){
 const {x,y}=point(p,'Treffer')??{};if(x==null)return null;
 const r=Math.hypot(x,y);if(r>170)return 'MISS';if(r<=6.35)return 'DB';if(r<=15.9)return 'SB';
 const a=(Math.atan2(x,-y)*180/Math.PI+360)%360;
 return (r>=162?'D':r>=99&&r<107?'T':'S')+order[Math.floor(((a+9)%360)/18)];
}
export function normalizeCapture(batch,{playerId,allowDemo=false}={}){
 if(!batch||batch.schema!==CAMERA_SCHEMA||batch.coordinates!=='board-mm-x-right-y-down')throw Error('Datei entspricht nicht dem Darts-Tracker-Kameraformat');
 if(!['autodarts','measurement','demo'].includes(batch.source)||batch.source==='demo'&&!allowDemo)throw Error('Quelle nicht zugelassen');
 const boardId=str(batch.boardId,'Board-ID'),calibrationId=str(batch.calibrationId,'Kalibrier-ID'),pid=str(playerId,'Spieler-ID');
 if(!Array.isArray(batch.darts)||batch.darts.length<1||batch.darts.length>CAMERA_LIMIT)throw Error('1–'+CAMERA_LIMIT+' Darts erwartet');
 const ids=new Set();
 return batch.darts.map(d=>{
  if(!d||typeof d!=='object')throw Error('Ungültiger Dart');
  const eventId=str(d.id,'Event-ID');if(ids.has(eventId))throw Error('Doppelte Event-ID in Datei');ids.add(eventId);
  const hit=field(d.hit).field,target=d.target==null?null:field(d.target).field;if(target==='MISS')throw Error('MISS ist kein Ziel');
  const position=point(d.position,'Treffer'),targetPosition=point(d.targetPosition,'Ziel');
  if(targetPosition&&(!target||fieldAtPoint(targetPosition)!==target))throw Error('Zielkoordinate passt nicht zum Zielfeld');
  const geometry=position?fieldAtPoint(position):null;
  return {id:JSON.stringify([batch.source,boardId,eventId]),eventId,source:batch.source,boardId,calibrationId,playerId:pid,date:iso(d.capturedAt),hit,target,position,targetPosition,geometry,geometryMatches:geometry==null?null:geometry===hit};
 });
}
export function mergeCapture(existing,incoming){
 if(!Array.isArray(existing)||!Array.isArray(incoming))throw Error('Ungültiger Datenbestand');
 const map=new Map();
 for(const x of existing){if(map.has(x.id))throw Error('Doppelte gespeicherte ID');map.set(x.id,x);}
 let added=0,duplicates=0;
 for(const x of incoming){
  if(x.source==='demo')throw Error('Demodaten dürfen nicht gespeichert werden');
  if(map.has(x.id)){if(JSON.stringify(map.get(x.id))!==JSON.stringify(x))throw Error('Konflikt bei Event-ID '+x.eventId);duplicates++;continue;}
  map.set(x.id,x);added++;
 }
 if(map.size>CAMERA_LIMIT)throw Error('Lokales Limit von '+CAMERA_LIMIT+' Darts erreicht');
 return {records:[...map.values()],added,duplicates};
}
export function captureGroups(records,playerId){
 const groups=new Map();
 for(const r of records){if(r.playerId!==playerId)continue;const key=JSON.stringify([r.source,r.boardId,r.calibrationId]);const g=groups.get(key)??{key,source:r.source,boardId:r.boardId,calibrationId:r.calibrationId,count:0};g.count++;groups.set(key,g);}
 return [...groups.values()];
}
export function cameraReport(records,{playerId,group,target,from,to}={}){
 const chosen=records.filter(r=>r.playerId===playerId&&(!group||JSON.stringify([r.source,r.boardId,r.calibrationId])===group)&&(!target||r.target===target)&&(!from||r.date>=from)&&(!to||r.date<to));
 const groups=captureGroups(chosen,playerId);
 if(groups.length>1)throw Error('Bitte eine Board-Kalibrierung auswählen');
 const known=chosen.filter(r=>r.target), valid=chosen.filter(r=>r.position&&r.geometryMatches===true);
 const errors=valid.filter(r=>r.targetPosition).map(r=>({dx:r.position.x-r.targetPosition.x,dy:r.position.y-r.targetPosition.y}));
 const dx=avg(errors.map(p=>p.dx)),dy=avg(errors.map(p=>p.dy));
 const errorDistance=errors.map(p=>Math.hypot(p.dx,p.dy));
 const rms=errors.length?Math.sqrt(avg(errors.map(p=>(p.dx-dx)**2+(p.dy-dy)**2))):null;
 const fields={};for(const r of chosen)fields[r.hit]=(fields[r.hit]??0)+1;
 const targets={};for(const r of known){const t=targets[r.target]??={attempts:0,hits:0};t.attempts++;t.hits+=Number(r.target===r.hit);}
 return {count:chosen.length,knownTargets:known.length,targetHitPct:pct(known.filter(r=>r.target===r.hit).length,known.length),
  positions:valid.length,positionCoveragePct:pct(valid.length,chosen.length),geometryConflicts:chosen.filter(r=>r.geometryMatches===false).length,
  missingPositions:chosen.filter(r=>!r.position).length,knownTargetPoints:errors.length,meanErrorMm:avg(errorDistance),biasXmm:dx,biasYmm:dy,dispersionRmsMm:rms,
  outsidePlot:valid.filter(r=>Math.abs(r.position.x)>195||Math.abs(r.position.y)>195).length,
  points:valid.map(r=>({x:r.position.x,y:r.position.y,hit:r.hit,target:r.target,targetPosition:r.targetPosition})),fields,targets};
}
// Deliberately artificial, nonpersistable example.
export function demoCapture(playerId){
 const xy=[[0,-103],[4,-105],[-7,-100],[12,-113],[-2,-98],[3,-102],[8,-90],[-12,-108],[2,-104],[0,-103]];
 return normalizeCapture({schema:CAMERA_SCHEMA,source:'demo',boardId:'demo-board',calibrationId:'demo-01',coordinates:'board-mm-x-right-y-down',darts:xy.map(([x,y],i)=>({id:'demo-'+i,capturedAt:'2026-01-01T12:00:00Z',hit:fieldAtPoint({x,y}),target:'T20',position:{x,y},targetPosition:{x:0,y:-103}}))},{playerId,allowDemo:true});
}
