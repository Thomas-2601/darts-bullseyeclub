import {inspectCalibration} from './calibration-assistant.mjs';
import {boardOverlay,inspectGeometry} from './board-geometry.mjs';
// Local browser profile. Device identity is used only for matching, never for a measurement export.
export const PROFILE_KEY='darts-camera-profiles-v1';
const MAX=24,MAX_BYTES=65536;
const boardRef=(r,a)=>({x:r*Math.sin(a*Math.PI/180),y:-r*Math.cos(a*Math.PI/180)});
export const PROFILE_REFS=Object.freeze([{x:0,y:0},{x:0,y:-170},{x:170,y:0},{x:0,y:170},{x:-170,y:0},boardRef(170,36),boardRef(170,234)].map(Object.freeze));
const validText=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u001f]/.test(x);
function points(input,w,h,count){
 if(!Array.isArray(input)||input.length!==count)throw Error('Kalibrierpunkte fehlen');
 return input.map(p=>{if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||p.x<0||p.y<0||p.x>=w||p.y>=h)throw Error('Kalibrierpunkt außerhalb Bild');return {x:p.x,y:p.y};});
}
export function normalizeProfile(p){
 if(p?.schema!=='darts-tracker.calibration-profile.v1'||!validText(p.deviceId,512)||!validText(p.boardId,60)||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<32||p.height<32||p.width>1920||p.height>1080||typeof p.savedAt!=='string'||!Number.isFinite(Date.parse(p.savedAt)))throw Error('Ungültiges Kalibrierprofil');
 return {schema:p.schema,deviceId:p.deviceId,boardId:p.boardId,width:p.width,height:p.height,savedAt:p.savedAt,pixels:points(p.pixels,p.width,p.height,7),verifiedPixels:points(p.verifiedPixels,p.width,p.height,4)};
}
function rebuild(p,cameraId){
 const rows=p.pixels.map((pixel,i)=>({pixel,board:{...PROFILE_REFS[i]}}));
 const report=inspectCalibration({cameraId,width:p.width,height:p.height,training:rows.slice(0,5),validation:rows.slice(5)});
 if(!report.model.passed)throw Error('Gespeichertes Modell ungültig');
 const overlay=boardOverlay(report.model);
 if(!overlay.fullyVisible)throw Error('Board außerhalb des Bildes');
 if(!inspectGeometry(report.model,p.verifiedPixels).passed)throw Error('Gespeicherte Prüfpunkte ungültig');
 return {report,overlay,rows};
}
export function createProfile({deviceId,boardId,width,height,pixels,verifiedPixels,savedAt}){
 const p=normalizeProfile({schema:'darts-tracker.calibration-profile.v1',deviceId,boardId,width,height,pixels,verifiedPixels,savedAt});
 rebuild(p,'profile-check');return p;
}
export function restoreProfile(input,{deviceId,boardId,width,height,cameraId}){
 const p=normalizeProfile(input);
 if(p.deviceId!==deviceId||p.boardId!==boardId)throw Error('Profil gehört zu anderer Kamera oder anderem Board');
 if(p.width!==width||p.height!==height)throw Error('Auflösung geändert · neu kalibrieren');
 const r=rebuild(p,cameraId);
 // Historical check does NOT give current permission to start.
 return {...r,verificationRequired:true};
}
export function readProfiles(storage){
 const raw=storage.getItem(PROFILE_KEY);if(raw===null)return [];
 if(raw.length>MAX_BYTES)throw Error('Kalibrierspeicher zu groß');
 const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>MAX)throw Error('Kalibrierspeicher ungültig');
 return list.map(normalizeProfile);
}
export function saveProfile(storage,input){
 const p=normalizeProfile(input);rebuild(p,'profile-check');
 const list=readProfiles(storage).filter(x=>x.deviceId!==p.deviceId||x.boardId!==p.boardId);
 if(list.length>=MAX)throw Error('Profilgrenze erreicht · alte Profile entfernen');
 const raw=JSON.stringify([...list,p]);if(raw.length>MAX_BYTES)throw Error('Kalibrierspeicher zu groß');
 storage.setItem(PROFILE_KEY,raw);return p;
}
export function findProfile(storage,{deviceId,boardId}){
 return readProfiles(storage).find(p=>p.deviceId===deviceId&&p.boardId===boardId)??null;
}
export function deleteProfile(storage,{deviceId,boardId}){
 const list=readProfiles(storage);storage.setItem(PROFILE_KEY,JSON.stringify(list.filter(p=>p.deviceId!==deviceId||p.boardId!==boardId))); 
}
