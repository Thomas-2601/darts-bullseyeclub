import * as S from './store.mjs';
import * as E from '../engine/src/engine/index.js';
import {field} from '../modules/src/darts.mjs';
export const eligible=a=>a?.kind==='match'&&!a.fixture&&a.inputMode!=='visit'&&!a.pendingVisit?.length;
async function digest(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');}
export async function context(db){
 const a=db.active;if(!eligible(a))throw Error('Live-Kamera nur im freien X01-Einzeldartmodus.');
 const m=S.replay(a),p=E.currentPlayer(m),i=E.currentIndex(m);
 if(m.finished||p.bot!=null)throw Error('Nur menschlicher aktiver Spieler.');
 return {matchId:a.id,playerId:a.playerIds[i],playerName:p.name,stateHash:await digest(JSON.stringify(a)),actionCount:a.actions.length,rest:p.remaining,dartNo:m.visitDarts+1};
}
export async function applyConfirmed(db,ticket){
 if(ticket?.state!=='ready'||!ticket.event)throw Error('Kein bestätigter Dart.');
 const actual=await context(db);if(Object.keys(actual).some(k=>actual[k]!==ticket.context?.[k]))throw Error('Spielstand hat sich geändert. Keine Kamerabuchung.');
 const {sessionId,eventId,hit}=ticket.event;field(hit);
 if(typeof eventId!=='string'||typeof sessionId!=='string'||!eventId||!sessionId)throw Error('Ungültige Wurf-ID.');
 const key=JSON.stringify([sessionId,eventId]),used=db.liveCameraConsumed??[];
 if(!Array.isArray(used)||used.length>=20000||used.includes(key))throw Error('Kameradart bereits verwendet oder Speicherlimit erreicht.');
 const active=S.matchAction(db.active,{type:'dart',hit,cameraEvent:key});
 return {...db,active,liveCameraConsumed:[...used,key]};
}
export async function request(action,data,fetcher=fetch){
 const response=await fetcher('/api/live-camera/'+action,data===undefined?{cache:'no-store',credentials:'same-origin'}:{method:'POST',headers:{'Content-Type':'application/json','X-Darts-Live':'confirmed-dart'},body:JSON.stringify(data),credentials:'same-origin',redirect:'error'});
 const r=await response.json();if(!response.ok)throw Error(r.error??'Live-Kamera nicht erreichbar.');return r.ticket;
}

// Autodarts-Quelle: Dart aus dem lokalen Board Manager, direkt gebucht (Autodarts hat die Erkennung bereits geprüft).
export async function applyAutodarts(db,ev){
 await context(db);
 if(!ev||typeof ev.id!=='string'||!ev.id)throw Error('Ungültige Wurf-ID.');
 field(ev.hit);
 const key=JSON.stringify(['autodarts',ev.id]),used=db.liveCameraConsumed??[];
 if(!Array.isArray(used)||used.length>=20000||used.includes(key))throw Error('Autodarts-Dart bereits verwendet oder Speicherlimit erreicht.');
 const active=S.matchAction(db.active,{type:'dart',hit:ev.hit,cameraEvent:key});
 return {...db,active,liveCameraConsumed:[...used,key]};
}
export async function autodartsFeed(after){
 const r=await fetch('/api/autodarts-feed/events?after='+encodeURIComponent(after),{cache:'no-store',credentials:'same-origin'});
 if(!r.ok)throw Error('Autodarts-Quelle nicht erreichbar.');
 return r.json();
}
