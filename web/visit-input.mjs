// Atomic exact-field visit entry, based on the unchanged X01 replay API.
import * as E from '../engine/src/engine/index.js';
import * as S from './store.mjs';
import {field} from '../modules/src/darts.mjs';
export function previewDraft(a){
 const m=S.replay(a),startVisit=m.visitNo,startPlayer=E.currentIndex(m);
 if(m.finished||E.currentPlayer(m).bot!=null)throw Error('Kein menschlicher Wurf möglich');
 const draft=a.pendingVisit??[];if(!Array.isArray(draft)||draft.length>3-m.visitDarts)throw Error('Zu viele Darts');
 let next={...a,pendingVisit:[]},state=m;
 for(const x of draft){
  if(state.finished||state.visitNo!==startVisit||E.currentIndex(state)!==startPlayer)throw Error('Aufnahme bereits beendet – keine weiteren Darts');
  next=S.matchAction(next,{type:'dart',hit:field(x.hit).field,aim:x.aim?field(x.aim).field:null});state=S.replay(next);
 }
 const terminal=state.finished||state.visitNo!==startVisit||E.currentIndex(state)!==startPlayer;
 return {next,state,terminal,remainingSlots:terminal?0:3-state.visitDarts,original:m};
}
export function addDraft(a,hit,aim=null){
 const next={...a,pendingVisit:[...(a.pendingVisit??[]),{hit:field(hit).field,aim:aim?field(aim).field:null}]};
 previewDraft(next);return next;
}
export function removeDraft(a){return {...a,pendingVisit:(a.pendingVisit??[]).slice(0,-1)};}
export function confirmDraft(a){
 if(!a.pendingVisit?.length)throw Error('Mindestens einen Dart eingeben');
 const p=previewDraft(a);return p.terminal?p.next:S.matchAction(p.next,{type:'end'});
}
